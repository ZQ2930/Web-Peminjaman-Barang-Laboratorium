
export default function Home() {
    return (
        <div className="home-container">

            {/* Welcome Section */}
            <section className="hero">
                <h1>
                    Selamat Datang di Sistem
                    Peminjaman Barang Laboratorium
                </h1>

                <p>
                    Platform digital untuk mempermudah proses
                    peminjaman dan pengembalian barang laboratorium kampus.
                </p>

                <a href="/FormPinjamKembali" className="hero-button">
                    Mulai Peminjaman
                </a>
            </section>

            {/* Introduction */}
            <section className="intro">
                <h2>Tentang Sistem</h2>
                <p>
                    Website ini dirancang untuk membantu mahasiswa dan
                    pengguna laboratorium dalam mengelola proses
                    peminjaman serta pengembalian peralatan laboratorium
                    secara lebih terstruktur dan efisien.
                </p>
            </section>

            
            {/* Daftar Barang */}
            <section className="features">
                <h2>Daftar Barang Laboratorium</h2>
                <div className="feature-container">
                    <div className="feature-card">
                        <h3>RouterBoard</h3>
                    </div>
                    <div className="feature-card">
                        <h3>3D-Printer</h3>
                    </div>
                    <div className="feature-card">
                        <h3>Raspberry PI</h3>
                    </div>
                    <div className="feature-card">
                        <h3>Server</h3>
                    </div>
                    <div className="feature-card">
                        <h3>Keyboard</h3>
                    </div>
                    <div className="feature-card">
                        <h3>Mouse</h3>
                    </div>
                </div>
            </section>
        </div>
    );
}
