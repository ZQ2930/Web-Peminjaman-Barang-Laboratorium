import Navbar from './components/common/Navbar';
import Home from './pages/Home';
import FormPinjamKembali from "./pages/FormPinjamKembali";
import Contact from './pages/Contact';
import Upload from './pages/Upload';
import Login from './pages/Login';
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
// import heroImg from './assets/hero.png'
// import reactLogo from './assets/react.svg'
// import viteLogo from './assets/vite.svg'
import './App.css'

function AppLayout() {
    const location = useLocation();

    const hideNavbar = location.pathname === "/";

    return (
        <>
            {!hideNavbar && <Navbar />}

            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/Home" element={<Home />} />
                <Route path="/FormPinjamKembali" element={<FormPinjamKembali />} />
                <Route path="/Upload" element={<Upload />} />
                <Route path="/Contact" element={<Contact />} />
            </Routes>
        </>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AppLayout />
        </BrowserRouter>
    );
}
export default App;
