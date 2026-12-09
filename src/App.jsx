import Navbar from './components/common/Navbar';
import Home from './pages/Home';
import FormPinjamKembali from "./pages/FormPinjamKembali";
import Contact from './pages/Contact';
import Upload from './pages/Upload';
import Login from './pages/Login';
import { useState } from 'react'
import { BrowserRouter, Routes, Route } from "react-router-dom";
// import heroImg from './assets/hero.png'
// import reactLogo from './assets/react.svg'
// import viteLogo from './assets/vite.svg'
import './App.css'

function App() {
  return (
    <>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/FormPinjamKembali" element={<FormPinjamKembali />} />
          <Route path="/Upload" element={<Upload />} />
          <Route path="/Contact" element={<Contact />} />
          <Route path="/Login" element={<Login />} />
        </Routes>
      </BrowserRouter>



    </>
  )
}

export default App
