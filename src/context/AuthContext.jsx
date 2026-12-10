/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";

const AuthContext = createContext({ session: null, loading: true });

export function AuthProvider({ children }) {
    const [session, setSession] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(isSupabaseConfigured);

    async function refreshProfile(user) {
        if (!user) {
            setProfile(null);
            return null;
        }

        const { data, error } = await supabase
            .from("profiles")
            .select("id, email, full_name, identifier, phone, department, role, status")
            .eq("id", user.id)
            .maybeSingle();

        if (error) {
            console.error("Gagal memuat profil:", error);
            throw error;
        }

        setProfile(data);
        return data;
    }

    useEffect(() => {
        if (!supabase) return;
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, newSession) => {
                setSession(newSession);
                setProfile(null);

                if (newSession?.user) {
                    const user = newSession.user;
                    const emailConfirmed = Boolean(user.email_confirmed_at);

                    if (emailConfirmed) {
                        try {
                            await refreshProfile(user);
                        } catch {
                            setProfile(null);
                        }
                    }
                }

                setLoading(false);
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
