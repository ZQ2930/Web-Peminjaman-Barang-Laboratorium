import { useNavigate } from "react-router-dom";
import { logOut } from "../services/authService";
import Navbar from "./common/Navbar";
export default function MainLayout({ children }) {
    const navigate = useNavigate();
    const handleLogout = async () => {
        try {
            await logOut();
            navigate("/login");
        } catch (error) {
            console.error(error);
            alert("Gagal keluar aplikasi.");
        }
    };
    return (
        <>
            <Navbar onLogout={handleLogout} />
            {children}
        </>
    );
}
