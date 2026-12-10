import { useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

export default function RegistrationPage() {
    const { session, profile, loading, refreshProfile } = useAuth();
    const [form, setForm] = useState({
        fullName: profile?.full_name || session?.user?.user_metadata?.full_name || "",
        identifier: profile?.identifier || "",
        phone: profile?.phone || "",
        department: profile?.department || ""
    });
    const [submitting, setSubmitting] = useState(false);

    if (loading) return <p>Memeriksa sesi...</p>;
    if (!session) return <Navigate to="/" replace />;
    if (profile?.status === "pending") return <Navigate to="/pending" replace />;
    if (profile?.status === "approved") return <Navigate to="/Home" replace />;

    function updateField(event) {
        setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (!form.fullName.trim() || !form.identifier.trim() || !form.phone.trim() || !form.department.trim()) {
            alert("Lengkapi seluruh data pendaftaran.");
            return;
        }

        setSubmitting(true);
        try {
            const { error } = await supabase.rpc("submit_registration", {
                p_full_name: form.fullName.trim(),
                p_identifier: form.identifier.trim(),
                p_phone: form.phone.trim(),
                p_department: form.department.trim()
            });
            if (error) throw error;
            await refreshProfile(session.user);
        } catch (error) {
            console.error("Pendaftaran gagal:", error);
            alert("Pendaftaran gagal: " + error.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="login-container">
            <form className="login-card card" onSubmit={handleSubmit}>
                <h1>Registrasi Pengguna</h1>
                <p>Lengkapi data Anda. Akun akan aktif setelah divalidasi oleh Admin.</p>
                <div className="form-grid">
                    <label>Nama Lengkap
                        <input name="fullName" value={form.fullName} onChange={updateField} required />
                    </label>
                    <label>NIM / NIDN / NIP
                        <input name="identifier" value={form.identifier} onChange={updateField} required />
                    </label>
                    <label>Nomor Telepon
                        <input name="phone" value={form.phone} onChange={updateField} required />
                    </label>
                    <label>Program Studi / Bagian
                        <input name="department" value={form.department} onChange={updateField} required />
                    </label>
                </div>
                <button className="google-login-button mt-4" type="submit" disabled={submitting}>
                    {submitting ? "Mengirim..." : "Kirim Pendaftaran"}
                </button>
            </form>
        </div>
    );
}
