import { Navigate, Outlet, useNavigate } from "react-router-dom";
import Navbar from "./Navbar";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ allowedRoles, approvedOnly = true, showLayout = true }) {
    const { session, profile, loading } = useAuth();
    const navigate = useNavigate();

    async function handleLogout() {
        const { error } = await supabase.auth.signOut();
        if (error) {
            alert(`Logout gagal: ${error.message}`);
            return;
        }
        navigate("/", { replace: true });
    }

    if (loading) return <p>Memeriksa sesi...</p>;
    if (!session) return <Navigate to="/" replace />;
    if (approvedOnly && !profile) return <Navigate to="/register" replace />;
    if (approvedOnly && profile?.status === "unregistered") {
        return <Navigate to="/register" replace />;
    }
    if (approvedOnly && profile?.status !== "approved") {
        return <Navigate to="/pending" replace />;
    }
    if (allowedRoles?.length && !allowedRoles.includes(profile?.role)) {
        return <Navigate to="/Home" replace />;
    }

    if (!showLayout) return <Outlet />;

    return (
        <>
            <Navbar onLogout={handleLogout} />
            <Outlet />
        </>
    );
}
