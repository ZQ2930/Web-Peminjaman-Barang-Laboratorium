import { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, } from "react-router-dom";
import { supabase } from "./lib/supabaseClient";
import Login from "./pages/Login";
import Home from "./pages/Home";
import FormPinjamKembali from "./pages/FormPinjamKembali";
import Upload from "./pages/Upload";
import Contact from "./pages/Contact";
import MainLayout from "./components/common/MainLayout";
import ProtectedRoute from "./components/common/ProtectedRoute";
// import heroImg from './assets/hero.png'
// import reactLogo from './assets/react.svg'
// import viteLogo from './assets/vite.svg'
import "./App.css";

export default function App() {
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setLoading(false);
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });

        return () => subscription.unsubscribe();
    }, []);

    if (loading) {
        return <div>Memuat...</div>;
    }

    return (
      <Router>
        <Routes>
          <Route path="/login" element={!session? <Login />: <Navigate to="/Home" replace />}/>
          <Route path="/Home" element={<ProtectedRoute session={session}><MainLayout><Home /></MainLayout></ProtectedRoute>}/>
          <Route path="/FormPinjamKembali" element={<ProtectedRoute session={session}><MainLayout><FormPinjamKembali /></MainLayout></ProtectedRoute>}/>
          <Route path="/Upload" element={<ProtectedRoute session={session}><MainLayout><Upload /></MainLayout></ProtectedRoute>}/>
          <Route path="/Contact" element={<ProtectedRoute session={session}><MainLayout><Contact /></MainLayout></ProtectedRoute>}/>
          <Route path="/" element={<Navigate to="/Home" replace />} />
          <Route path="*" element={<Navigate to="/Home" replace />} />
        </Routes>
      </Router>
    );
}
