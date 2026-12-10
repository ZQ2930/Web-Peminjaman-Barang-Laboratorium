import RoomDashboard from './pages/RoomDashboard';
import EquipmentPage from "./pages/EquipmentPage";
import GuidelinesPage from './pages/GuidelinesPage';
import ReportsPage from './pages/ReportsPage';
import LoginPage from './pages/LoginPage';
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

function LoginRoute() {
    const { session, loading } = useAuth();

    if (loading) return <p>Memeriksa sesi...</p>;
    return session ? <Navigate to="/Home" replace /> : <LoginPage />;
}

function AppContent() {
    return (
        <Routes>
            <Route path="/" element={<LoginRoute />} />
            <Route element={<ProtectedRoute />}>
                <Route path="/Home" element={<RoomDashboard />} />
                <Route path="/FormPinjamKembali" element={<EquipmentPage />} />
                <Route path="/Upload" element={<ReportsPage />} />
                <Route path="/Contact" element={<GuidelinesPage />} />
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

