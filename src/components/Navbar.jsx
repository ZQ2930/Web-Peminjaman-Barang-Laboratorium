import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import matanaLogo from "../assets/branding/matana-logo.png";
import { useAuth } from "../context/AuthContext";
export default function Navbar({ onLogout }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const { profile } = useAuth();
    const closeMenu = () => setMenuOpen(false);
    return (
        <nav className="navbar navbar-expand-lg" aria-label="Navigasi utama">
            <div className="container-fluid">
                <Link className="navbar-brand d-flex align-items-center gap-2" to="/Home" onClick={closeMenu}>
                    <img src={matanaLogo} alt="Matana University" />
                    <span>SIM-LAB Matana</span>
                </Link>
                <button
                    className="navbar-toggler"
                    type="button"
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-label="Toggle navigation menu"
                    aria-expanded={menuOpen}
                >
                    <span className="navbar-toggler-icon"></span>
                </button>
                <div className={`collapse navbar-collapse ${menuOpen ? "show" : ""}`}>
                    <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
                        <li className="nav-item"><NavLink className="nav-link" to="/Home" end onClick={closeMenu}>Home</NavLink></li>
                        <li className="nav-item"><NavLink className="nav-link" to="/RoomBooking" onClick={closeMenu}>Booking Ruangan</NavLink></li>
                        <li className="nav-item"><NavLink className="nav-link" to="/FormPinjamKembali" onClick={closeMenu}>Peminjaman</NavLink></li>
                        {!["Assistant Lab", "Kakprodi", "Dekan", "Admin"].includes(profile?.role) && (
                            <li className="nav-item"><NavLink className="nav-link" to="/Requests" onClick={closeMenu}>Permintaan Saya</NavLink></li>
                        )}
                        <li className="nav-item"><NavLink className="nav-link" to="/DamageReport" onClick={closeMenu}>Lapor Kerusakan</NavLink></li>
                        <li className="nav-item"><NavLink className="nav-link" to="/Contact" onClick={closeMenu}>Kontak</NavLink></li>
                        {["Assistant Lab", "Admin"].includes(profile?.role) && (
                            <li className="nav-item"><NavLink className="nav-link" to="/Lab/Resources" onClick={closeMenu}>Kelola Lab</NavLink></li>
                        )}
                        {["Assistant Lab", "Kakprodi", "Dekan", "Admin"].includes(profile?.role) && (
                            <li className="nav-item"><NavLink className="nav-link" to="/Requests" onClick={closeMenu}>Review / Log</NavLink></li>
                        )}
                        {profile?.role === "Admin" && (
                            <li className="nav-item"><NavLink className="nav-link" to="/Admin/Users" onClick={closeMenu}>Validasi Pengguna</NavLink></li>
                        )}
                        <li className="nav-item ms-lg-2">
                            <button className="auth-button" type="button" onClick={onLogout}>Keluar</button>
                        </li>
                    </ul>
                </div>
            </div>
        </nav>
    );
}