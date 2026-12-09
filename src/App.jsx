import Navbar from './components/common/Navbar';
import Home from './pages/Home';
import FormPinjamKembali from "./pages/FormPinjamKembali";
import Contact from './pages/Contact';
import Upload from './pages/Upload';
import Login from './pages/Login';
import { supabase } from "./lib/supabaseClient";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { useNavigate, BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
// import heroImg from './assets/hero.png'
// import reactLogo from './assets/react.svg'
// import viteLogo from './assets/vite.svg'
import './App.css'

function LoginRoute() {
    const { session, loading } = useAuth();

    if (loading) return <p>Memeriksa sesi...</p>;
    return session ? <Navigate to="/Home" replace /> : <Login />;
}

function ProtectedRoutes() {
    const { session, loading } = useAuth();
    const navigate = useNavigate();

    async function handleLogout() {
        const { error } = await supabase.auth.signOut();
        if (error) {
            alert("Logout gagal: " + error.message);
            return;
        }
        navigate("/");
    }

    if (loading) return <p>Memeriksa sesi...</p>;
    if (!session) return <Navigate to="/" replace />;

    return (
        <>
            <Navbar onLogout={handleLogout} />
            <Outlet />
        </>
    );
}

function AppContent() {
    return (
        <Routes>
            <Route path="/" element={<LoginRoute />} />
            <Route element={<ProtectedRoutes />}>
                <Route path="/Home" element={<Home />} />
                <Route path="/FormPinjamKembali" element={<FormPinjamKembali />} />
                <Route path="/Upload" element={<Upload />} />
                <Route path="/Contact" element={<Contact />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <AppContent />
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App

