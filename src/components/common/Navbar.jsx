import { NavLink, useNavigate } from "react-router-dom";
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

            </div>

            
            <ul className={`nav-links ${menuOpen ? "active" : ""}`}>
                <li>
                    <NavLink to="/" end onClick={() => setMenuOpen(false)}>Home</NavLink>
                </li>
                <li>
                    <NavLink to="/login" onClick={() => setMenuOpen(false)}>Login</NavLink>
                </li>
                <li>
                    <NavLink to="/FormPinjamKembali" onClick={() => setMenuOpen(false)}>Form Peminjaman dan Pengembalian</NavLink>
                </li>
                <li>
                    <NavLink to="/Upload" onClick={() => setMenuOpen(false)}>Upload Form</NavLink>
                </li>
                <li>
                    <NavLink to="/Contact" onClick={() => setMenuOpen(false)}>Contact</NavLink>
                </li>
                <button className="auth-button" onClick={handleLogout}>
                    Log Out
                </button>
            </ul>


        </nav>
    );
}
