/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";

const AuthContext = createContext({ session: null, loading: true });

export function AuthProvider({ children }) {
    const [session, setSession] = useState(null);
    // `loading` stays true until Supabase has finished restoring the session
    // (including exchanging the OAuth ?code= after the Google redirect).
    // Route guards must NOT redirect while this is true - that was the cause
    // of being bounced back to the login page.
    const [loading, setLoading] = useState(isSupabaseConfigured);

    useEffect(() => {
        if (!supabase) return;

        // Fires INITIAL_SESSION once the stored/URL session is resolved,
        // then SIGNED_IN / SIGNED_OUT / TOKEN_REFRESHED afterwards.
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (_event, newSession) => {
                setSession(newSession);
                setLoading(false);
            }
        );

        return () => subscription.unsubscribe();
    }, []);

    const value = useMemo(() => ({ session, loading }), [session, loading]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    return useContext(AuthContext);
}
