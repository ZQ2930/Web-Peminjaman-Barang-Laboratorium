
import { useState } from "react";
import imageCompression from "browser-image-compression";

function UploadSection({ title, description, type }) {
    const [formFile, setFormFile] = useState(null);
    const [photoFile, setPhotoFile] = useState(null);
    const [compressedPhoto, setCompressedPhoto] = useState(null);
    const [loading, setLoading] = useState(false);

    async function handlePhotoChange(event) {
        const file = event.target.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Silakan pilih file gambar.");
            event.target.value = "";
            return;
        }

        setPhotoFile(file);
        setCompressedPhoto(null);
        setLoading(true);

        try {
            const options = {
                maxSizeMB: 1,
                maxWidthOrHeight: 1600,
                useWebWorker: true
            };

            const compressed = await imageCompression(file, options);
            setCompressedPhoto(compressed);
        } catch (error) {
            console.error("Kompresi foto gagal:", error);
            alert("Kompresi foto gagal. Silakan coba gambar lain.");
            setPhotoFile(null);
        } finally {
            setLoading(false);
        }
    }

    function handleSubmit() {
        if (!formFile || !photoFile) {
            alert("Silakan unggah formulir PDF dan foto terlebih dahulu.");
            return;
        }

        if (loading || !compressedPhoto) {
            alert("Mohon tunggu hingga proses kompresi foto selesai.");
            return;
        }

        console.log("Formulir:", formFile);
        console.log("Foto asli:", photoFile);
        console.log("Foto terkompresi:", compressedPhoto);

        alert(
            `File ${title} sudah siap. Pengiriman sebenarnya memerlukan server yang terhubung.`
        );
    }

    return (
        <div className="upload-card">
            <h2>{title}</h2>
            <p>{description}</p>

            <label>1. Unggah Formulir PDF yang Sudah Diisi dan Ditandatangani</label>
            <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => {
                    const file = e.target.files[0];

                    if (file && file.type !== "application/pdf") {
                        alert("Silakan pilih file PDF.");
                        e.target.value = "";
                        setFormFile(null);
                        return;
                    }

                    setFormFile(file || null);
                }}
            />

            {formFile && (
                <div className="selected-file">
                    Formulir dipilih: <strong>{formFile.name}</strong>
                </div>
            )}

            <label>2. Unggah Foto Bukti</label>
            <div className="photo-instructions">
                <strong>Ketentuan foto:</strong>
                <ul>
                    <li>Ambil foto diri sendiri sambil memegang formulir yang sudah ditandatangani.</li>
                    <li>Pastikan barang yang dipinjam atau dikembalikan terlihat di dalam foto.</li>
                    <li>Pastikan formulir dan barang terlihat dengan jelas.</li>
                </ul>
            </div>

            <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoChange}
            />

            {photoFile && (
                <div className="selected-file">
                    <p>Foto asli: {photoFile.name}</p>
                    {loading ? (
                        <p>Sedang mengompresi foto...</p>
                    ) : compressedPhoto ? (
                        <p>
                            Berhasil dikompresi:
                            {" "}
                            {(compressedPhoto.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                    ) : null}
                </div>
            )}

            <button
                className="upload-button"
                onClick={handleSubmit}
                disabled={loading}
            >
                {loading ? "Memproses..." : `Kirim Dokumen ${type}`}
            </button>
        </div>
    );
}

export default function Upload() {
    return (
        <div className="upload-container">
            <h1>Unggah Dokumen</h1>

            <p className="upload-description">
                Silakan unggah formulir yang telah diisi beserta foto bukti
                untuk setiap transaksi peminjaman atau pengembalian barang
                laboratorium secara terpisah.
            </p>

            <div className="upload-sections">
                <UploadSection
                    title="Formulir Peminjaman"
                    type="Peminjaman"
                    description="Kirim formulir peminjaman yang telah ditandatangani beserta foto diri Anda saat memegang formulir dan barang yang dipinjam."
                />

                <UploadSection
                    title="Formulir Pengembalian"
                    type="Pengembalian"
                    description="Kirim formulir pengembalian yang telah ditandatangani beserta foto diri Anda saat memegang formulir dan barang yang dikembalikan."
                />
            </div>
        </div>
    );
}
