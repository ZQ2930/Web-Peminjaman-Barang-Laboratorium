import { useState } from "react";
import imageCompression from "browser-image-compression";
import { supabase } from "../lib/supabaseClient";

function UploadSection({ title, description, type }) {
    const [formFile, setFormFile] = useState(null);
    const [photoFiles, setPhotoFiles] = useState([]);
    const [compressedPhotos, setCompressedPhotos] = useState([]);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    async function handlePhotoChange(event) {
        const files = Array.from(event.target.files || []);
        if (files.length > 4) {
        alert("Maksimal 4 foto dapat diunggah.");
        event.target.value = "";
        return;
        }
        if (files.some((file) => !file.type.startsWith("image/"))) {
        alert("Semua file harus berupa gambar.");
        event.target.value = "";
        return;
        }
        setPhotoFiles(files);
        setCompressedPhotos([]);
        if (files.length === 0) return;
        setLoading(true);
        try {
        const options = {
            maxSizeMB: 1,
            maxWidthOrHeight: 1600,
            useWebWorker: true,
            fileType: "image/jpeg"
        };
        const compressed = await Promise.all(
            files.map((file) => imageCompression(file, options))
        );
        setCompressedPhotos(compressed);
        } catch (error) {
        console.error("Kompresi foto gagal:", error);
        alert("Kompresi foto gagal. Silakan coba gambar lain.");
        setPhotoFiles([]);
        setCompressedPhotos([]);
        event.target.value = "";
        } finally {
        setLoading(false);
        }
    }
    async function handleSubmit() {
        if (!formFile || photoFiles.length === 0) {
        alert("Silakan unggah formulir PDF dan minimal satu foto.");
        return;
        }
        if (photoFiles.length > 4) {
        alert("Maksimal 4 foto dapat diunggah.");
        return;
        }
        if (loading || compressedPhotos.length !== photoFiles.length) {
        alert("Mohon tunggu hingga proses kompresi foto selesai.");
        return;
        }
        setUploading(true);
        try {
        const {
            data: { user },
            error: userError
        } = await supabase.auth.getUser();
        if (userError || !user) {
            throw new Error("Silakan login terlebih dahulu.");
        }
        const uniqueId = crypto.randomUUID();
        const folder = type.toLowerCase();
        const safePdfName = formFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const pdfPath = `${user.id}/${folder}/${uniqueId}_${safePdfName}`;
        const { error: pdfError } = await supabase.storage
            .from("lab-documents")
            .upload(pdfPath, formFile, {
            contentType: "application/pdf",
            upsert: false
            });
        if (pdfError) throw pdfError;
        const photoPaths = [];
        for (let i = 0; i < compressedPhotos.length; i++) {
            const photoPath = `${user.id}/${folder}/${uniqueId}_foto_${i + 1}.jpg`;
            const { error: photoError } = await supabase.storage
            .from("lab-documents")
            .upload(photoPath, compressedPhotos[i], {
                contentType: "image/jpeg",
                upsert: false
            });
            if (photoError) throw photoError;
            photoPaths.push(photoPath);
        }
        const tableName = type === "Peminjaman" ? "Peminjaman" : "Pengembalian";
        const { error: databaseError } = await supabase
            .from(tableName)
            .insert({
            user_id: user.id,
            pdf_path: pdfPath,
            photo_paths: photoPaths
            });
        if (databaseError) throw databaseError;
        alert(`Dokumen ${type} berhasil diunggah ke Supabase!`);
        setFormFile(null);
        setPhotoFiles([]);
        setCompressedPhotos([]);
        } catch (error) {
        console.error("Upload gagal:", error);
        alert("Upload gagal: " + error.message);
        } finally {
        setUploading(false);
        }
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
        <label>2. Unggah Foto Bukti (maksimal 4 foto)</label>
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
            multiple
            onChange={handlePhotoChange}
        />
        <p>Pilih satu atau beberapa foto sekaligus dari galeri/perangkat.</p>
        {photoFiles.length > 0 && (
            <div className="selected-file">
            <p>Jumlah foto: {photoFiles.length} / 4</p>
            {photoFiles.map((file, index) => (
                <p key={index}>
                Foto {index + 1}: {file.name}
                {" — "}
                {loading ? (
                    "Sedang mengompresi..."
                ) : compressedPhotos[index] ? (
                    `${(compressedPhotos[index].size / 1024 / 1024).toFixed(2)} MB`
                ) : null}
                </p>
            ))}
            </div>
        )}
        <button className="upload-button" onClick={handleSubmit} disabled={loading || uploading}>
            {uploading ? "Mengunggah ke Supabase..." : loading ? "Memproses..." : `Kirim Dokumen ${type}`}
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