import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

export default function PendingApprovalPage() {
    const { session, profile, loading, refreshProfile } = useAuth();
    const [checking, setChecking] = useState(false);
    const [statusMessage, setStatusMessage] = useState("");

    useEffect(() => {
        if (!session?.user || profile?.status === "approved") return undefined;
        const timer = window.setInterval(() => {
            refreshProfile(session.user).catch((error) => {
                console.error("Gagal memeriksa status pendaftaran:", error);
            });
        }, 10000);
        return () => window.clearInterval(timer);
    }, [session, profile?.status, refreshProfile]);

    if (loading) return <p>Memeriksa sesi...</p>;
    if (!session) return <Navigate to="/" replace />;
    if (!profile || profile.status === "unregistered") return <Navigate to="/register" replace />;
    if (profile.status === "approved") return <Navigate to="/Home" replace />;

    async function handleLogout() {
        await supabase.auth.signOut();
    }

    async function handleCheckStatus() {
        setChecking(true);
        setStatusMessage("");

        try {
            const latestProfile = await refreshProfile(session.user);
            if (latestProfile?.status === "pending") {
                setStatusMessage("Status masih menunggu validasi admin.");
            } else if (latestProfile?.status === "rejected") {
                setStatusMessage("Pendaftaran Anda ditolak. Hubungi laboratorium untuk informasi lebih lanjut.");
            } else if (latestProfile?.status === "approved") {
                setStatusMessage("Pendaftaran disetujui. Mengalihkan...");
            } else {
                setStatusMessage("Profil pendaftaran tidak ditemukan. Silakan kirim pendaftaran kembali.");
            }
        } catch (error) {
            console.error("Gagal memeriksa status pendaftaran:", error);
            setStatusMessage(`Gagal memeriksa status: ${error.message}`);
        } finally {
            setChecking(false);
        }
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
                    onClick={handleCheckStatus}
                    disabled={checking}
                >
                    {checking ? "Memeriksa..." : "Periksa Status Pendaftaran"}
                </button>
                {statusMessage && <p className="alert alert-info py-2" role="status">{statusMessage}</p>}
                <button className="google-login-button" type="button" onClick={handleLogout}>
                    Keluar
                </button>
            </div>
        </div>
    );
}
