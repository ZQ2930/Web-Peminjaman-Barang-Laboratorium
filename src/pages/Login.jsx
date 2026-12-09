import { supabase } from "../lib/supabaseClient";

export default function Login() {
    async function handleGoogleLogin() {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: `${window.location.origin}/Home`
            }
        });

        if (error) {
            alert("Login gagal: " + error.message);
        }
    }

    return (
        <div className="login-container">
            <div className="login-card">
                <h1>Login</h1>
                <p> Selamat datang di Sistem Peminjaman Barang Laboratorium. </p>
                <button className="google-login-button" onClick={handleGoogleLogin}>
                    Masuk dengan Google
                </button>
            </div>
        </div>
    );
}
