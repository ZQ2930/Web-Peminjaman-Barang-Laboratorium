import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
export default function Navbar({ onLogout }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const closeMenu = () => setMenuOpen(false);
    return (
        <nav className="navbar">
        <Link className="logo" to="/Home" onClick={closeMenu}>
            Web Peminjaman Barang Laboratorium Kampus
        </Link>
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
            <li><NavLink to="/Home" end onClick={closeMenu}>Home</NavLink></li>
            <li><NavLink to="/FormPinjamKembali" onClick={closeMenu}>Form Peminjaman dan Pengembalian</NavLink></li>
            <li><NavLink to="/Upload" onClick={closeMenu}>Upload Form</NavLink></li>
            <li><NavLink to="/Contact" onClick={closeMenu}>Contact</NavLink></li>
            <button className="auth-button" onClick={onLogout}>Log Out</button>
        </ul>
        </nav>
    );
}