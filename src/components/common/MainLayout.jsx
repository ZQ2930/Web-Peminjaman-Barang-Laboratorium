import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import Navbar from "./common/Navbar";
export default function MainLayout({ children }) {
    const navigate = useNavigate();
    async function handleLogout() {
        const { error } = await supabase.auth.signOut();
        if (error) {
            alert("Logout gagal: " + error.message);
            return;
        }
        navigate("/login");
    }
    return (
        <>
            <Navbar onLogout={handleLogout} />
            {children}
        </>
    );
}
