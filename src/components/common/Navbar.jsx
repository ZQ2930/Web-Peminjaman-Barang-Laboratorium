import { useState } from "react";


export default function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <nav className="navbar">

            <div className="logo">
                Web Peminjaman Barang Laboratorium Kampus
            </div>
            <button
                className="hamburger"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label="Toggle navigation menu"
                aria-expanded={menuOpen}
            >
                ☰
            </button>
            <ul className={`nav-links ${menuOpen ? "active" : ""}`}>
                <li><a href="/" onClick={() => setMenuOpen(false)}>Home</a></li>
                <li><a href="/FormPinjamKembali" onClick={() => setMenuOpen(false)}>Form Peminjaman dan Pengembalian</a></li>
                <li><a href="/Upload" onClick={() => setMenuOpen(false)}>Upload Form</a></li>
                <li><a href="/Contact" onClick={() => setMenuOpen(false)}>Contact</a></li>
            </ul>
            <button className="login-btn">
                Login
            </button>

        </nav>
    );
}
