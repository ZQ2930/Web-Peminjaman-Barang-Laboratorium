
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";

export default function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();

    async function handleLogout() {
        const { error } = await supabase.auth.signOut();

        if (error) {
            alert("Logout gagal: " + error.message);
            return;
        }

        navigate("/");
    }

    return (
        <nav className="navbar">

            <div className="logo">
                Web Peminjaman Barang Laboratorium Kampus
            </div>

            <div className="navbar-actions">

                <button
                    className="hamburger"
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-label="Toggle navigation menu"
                    aria-expanded={menuOpen}
                >
                    ☰
                </button>

                <button
                    className="auth-button"
                    onClick={handleLogout}
                >
                    Log Out
                </button>

            </div>

            <ul className={`nav-links ${menuOpen ? "active" : ""}`}>
                <li><a href="/Home" onClick={() => setMenuOpen(false)}>Home</a></li>
                <li><a href="/FormPinjamKembali" onClick={() => setMenuOpen(false)}>Form Peminjaman dan Pengembalian</a></li>
                <li><a href="/Upload" onClick={() => setMenuOpen(false)}>Upload Form</a></li>
                <li><a href="/Contact" onClick={() => setMenuOpen(false)}>Contact</a></li>
            </ul>

        </nav>
    );
}
