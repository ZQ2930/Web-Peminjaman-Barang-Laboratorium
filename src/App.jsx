import RoomDashboard from './pages/RoomDashboard';
import GuidelinesPage from './pages/GuidelinesPage';
import LoginPage from './pages/LoginPage';
import RegistrationPage from './pages/RegistrationPage';
import PendingApprovalPage from './pages/PendingApprovalPage';
import AdminUsersPage from './pages/AdminUsersPage';
import RoomBookingPage from './pages/RoomBookingPage';
import EquipmentRequestsPage from './pages/EquipmentRequestsPage';
import RequestsPage from './pages/RequestsPage';
import ResourceManagementPage from './pages/ResourceManagementPage';
import DamageReportsPage from './pages/DamageReportsPage';
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

function LoginRoute() {
    const { session, profile, loading } = useAuth();

    if (loading) return <p>Memeriksa sesi...</p>;
    if (!session) return <LoginPage />;
    if (!profile || profile.status === "unregistered") return <Navigate to="/register" replace />;
    if (profile.status === "pending" || profile.status === "rejected") return <Navigate to="/pending" replace />;
    if (profile.status === "approved") return <Navigate to="/Home" replace />;
    return <Navigate to="/register" replace />;
}

function AppContent() {
    return (
        <Routes>
            <Route path="/" element={<LoginRoute />} />
            <Route path="/register" element={<RegistrationPage />} />
            <Route path="/pending" element={<PendingApprovalPage />} />
            <Route element={<ProtectedRoute />}>
                <Route path="/Home" element={<RoomDashboard />} />
                <Route path="/RoomBooking" element={<RoomBookingPage />} />
                <Route path="/FormPinjamKembali" element={<EquipmentRequestsPage />} />
                <Route path="/Requests" element={<RequestsPage />} />
                <Route path="/MyRequests" element={<RequestsPage />} />
                <Route path="/DamageReport" element={<DamageReportsPage />} />
                <Route path="/Upload" element={<Navigate to="/FormPinjamKembali" replace />} />
                <Route path="/Contact" element={<GuidelinesPage />} />
                <Route element={<ProtectedRoute allowedRoles={["Assistant Lab", "Admin"]} showLayout={false} />}>
                    <Route path="/Lab/Resources" element={<ResourceManagementPage />} />
                </Route>
                <Route element={<ProtectedRoute allowedRoles={["Admin"]} showLayout={false} />}>
                    <Route path="/Admin/Users" element={<AdminUsersPage />} />
                </Route>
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

