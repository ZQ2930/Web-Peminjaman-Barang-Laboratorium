/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";

const AuthContext = createContext({ session: null, loading: true });

async function fetchProfile(user) {
    const { data, error } = await supabase
        .from("profiles")
        .select("id, email, full_name, identifier, phone, department, role, status")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Gagal memuat profil:", error);
        throw error;
    }

    return data;
}

export function AuthProvider({ children }) {
    const [session, setSession] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(isSupabaseConfigured);
    const sessionUserId = useRef(null);
    const profileLoadId = useRef(0);

    async function refreshProfile(user) {
        if (!user) {
            setProfile(null);
            return null;
        }

        const data = await fetchProfile(user);
        setProfile(data);
        return data;
    }

    useEffect(() => {
        if (!supabase) return;
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (event, newSession) => {
                const user = newSession?.user;
                const nextUserId = user?.id ?? null;
                const userChanged = sessionUserId.current !== nextUserId;
                sessionUserId.current = nextUserId;
                setSession(newSession);

                if (!user) {
                    profileLoadId.current += 1;
                    setProfile(null);
                    setLoading(false);
                    return;
                }

                if (event === "TOKEN_REFRESHED" && !userChanged) return;

                const shouldRefreshProfile = userChanged
                    || event === "INITIAL_SESSION"
                    || event === "SIGNED_IN"
                    || event === "USER_UPDATED";

                if (!shouldRefreshProfile) return;

                const loadId = ++profileLoadId.current;
                if (userChanged || event === "INITIAL_SESSION") setProfile(null);
                if (userChanged) setLoading(true);

                window.setTimeout(async () => {
                    try {
                        if (user.email_confirmed_at) {
                            const data = await fetchProfile(user);
                            if (loadId === profileLoadId.current) setProfile(data);
                        } else if (loadId === profileLoadId.current) {
                            setProfile(null);
                        }
                    } catch {
                        if (loadId === profileLoadId.current) setProfile(null);
                    } finally {
                        if (loadId === profileLoadId.current) setLoading(false);
                    }
                }, 0);
            }
        );

        return () => subscription.unsubscribe();
    }, []);

    const value = useMemo(
        () => ({ session, profile, loading, refreshProfile }),
        [session, profile, loading]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    return useContext(AuthContext);
}
