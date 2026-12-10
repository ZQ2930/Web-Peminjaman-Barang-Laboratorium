import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

export default function PendingApprovalPage() {
    const { session, profile, loading, refreshProfile } = useAuth();

    useEffect(() => {
        if (!session?.user || profile?.status === "approved") return undefined;
        const timer = window.setInterval(() => refreshProfile(session.user), 10000);
        return () => window.clearInterval(timer);
    }, [session, profile?.status, refreshProfile]);

    if (loading) return <p>Memeriksa sesi...</p>;
    if (!session) return <Navigate to="/" replace />;
    if (!profile || profile.status === "unregistered") return <Navigate to="/register" replace />;
    if (profile.status === "approved") return <Navigate to="/Home" replace />;

    async function handleLogout() {
        await supabase.auth.signOut();
    }

    return (
        <div className="login-container">
            <div className="login-card card">
                <h1>{profile.status === "rejected" ? "Pendaftaran Ditolak" : "Menunggu Validasi Admin"}</h1>
                <p>
                    {profile.status === "rejected"
                        ? "Pendaftaran Anda ditolak oleh Admin. Hubungi laboratorium untuk informasi lebih lanjut."
                        : "Pendaftaran Anda telah diterima dan sedang diperiksa. Anda dapat masuk kembali setelah Admin memberikan role."}
                </p>
                <button
                    className="btn-matana-secondary w-100 mb-3"
                    type="button"
                    onClick={() => refreshProfile(session.user)}
                >
                    Periksa Status Pendaftaran
                </button>
                <button className="google-login-button" type="button" onClick={handleLogout}>
                    Keluar
                </button>
            </div>
        </div>
    );
}
