
import { useState } from "react";
import { NavLink } from "react-router-dom";

export default function Navbar({ onLogout }) {
    const [menuOpen, setMenuOpen] = useState(false);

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
                    <NavLink
                        to="/Home"
                        end
                        onClick={() => setMenuOpen(false)}
                    >
                        Home
                    </NavLink>
                </li>

                <li>
                    <NavLink
                        to="/FormPinjamKembali"
                        onClick={() => setMenuOpen(false)}
                    >
                        Form Peminjaman dan Pengembalian
                    </NavLink>
                </li>

                <li>
                    <NavLink
                        to="/Upload"
                        onClick={() => setMenuOpen(false)}
                    >
                        Upload Form
                    </NavLink>
                </li>

                <li>
                    <NavLink
                        to="/Contact"
                        onClick={() => setMenuOpen(false)}
                    >
                        Contact
                    </NavLink>
                </li>

                <button
                    className="auth-button"
                    onClick={onLogout}
                >
                    Log Out
                </button>
            </ul>
        </nav>
    );
}
