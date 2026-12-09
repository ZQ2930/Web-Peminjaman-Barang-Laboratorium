
export default function Contact() {
    return (
        <div className="contact-container">
            <h1>Hubungi Kami</h1>

            <p className="contact-description">
                Jika Anda memiliki pertanyaan atau membutuhkan bantuan
                terkait peminjaman dan pengembalian barang laboratorium,
                silakan hubungi kami melalui informasi berikut.
            </p>

            <div className="contact-card">
                <h2>Informasi Kontak</h2>

                <div className="contact-item">
                    <h3>Alamat</h3>
                    <p>Universitas Matana, Tangerang</p>
                </div>

                <div className="contact-item">
                    <h3>Email</h3>
                    <p>example@gmail.com</p>
                </div>

                <div className="contact-item">
                    <h3>Jam Operasional</h3>
                    <p>Senin - Jumat</p>
                    <p>10.00 - 17.00 WIB</p>
                </div>
            </div>
        </div>
    );
}
