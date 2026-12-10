/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";

const AuthContext = createContext({ session: null, loading: true });

export function AuthProvider({ children }) {
    const [session, setSession] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(isSupabaseConfigured);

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
                        const { data } = await supabase
                            .from("profiles")
                            .select("role, full_name")
                            .eq("id", user.id)
                            .maybeSingle();
                        setProfile(data);
                    }
                }

                setLoading(false);
            }
        );

        return () => subscription.unsubscribe();
    }, []);

    const value = useMemo(
        () => ({ session, profile, loading }),
        [session, profile, loading]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    return useContext(AuthContext);
}
