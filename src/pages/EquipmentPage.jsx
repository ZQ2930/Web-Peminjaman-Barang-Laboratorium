import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { compressProofImages } from "../utils/imageCompressor";
import {
    downloadBorrowReturnReport,
    generateBorrowReturnReport
} from "../utils/pdfReportGenerator";

export default function EquipmentPage() {
    const [type, setType] = useState("peminjaman");
    const [form, setForm] = useState({
        name: "",
        identifier: "",
        phone: "",
        date: ""
    });
    const [items, setItems] = useState([{ name: "", quantity: 1 }]);
    const [photos, setPhotos] = useState([]);
    const [compressedPhotos, setCompressedPhotos] = useState([]);
    const [processing, setProcessing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [pdfUrl, setPdfUrl] = useState("");

    function updateField(event) {
        setForm((current) => ({
            ...current,
            [event.target.name]: event.target.value
        }));
    }

    function updateItem(index, field, value) {
        setItems((current) => current.map((item, itemIndex) =>
            itemIndex === index ? { ...item, [field]: value } : item
        ));
    }

    function addItem() {
        setItems((current) => [...current, { name: "", quantity: 1 }]);
    }

    function removeItem(index) {
        setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
    }

    async function handlePhotos(event) {
        const files = Array.from(event.target.files || []);
        if (files.length > 10) {
            alert("Maksimal 10 foto bukti dapat diunggah.");
            event.target.value = "";
            return;
        }

        setPhotos(files);
        setCompressedPhotos([]);
        setProcessing(true);

        try {
            setCompressedPhotos(await compressProofImages(files));
        } catch (error) {
            alert(error.message);
            setPhotos([]);
            event.target.value = "";
        } finally {
            setProcessing(false);
        }
    }

    function validateForm() {
        if (!form.name.trim() || !form.identifier.trim() || !form.phone.trim() || !form.date) {
            alert("Lengkapi nama, NIM/NIDN/NIP, nomor HP, dan tanggal.");
            return false;
        }

        if (items.length === 0 || items.some((item) =>
            !item.name.trim() || Number(item.quantity) < 1
        )) {
            alert("Lengkapi nama dan jumlah setiap barang.");
            return false;
        }

        if (photos.length === 0) {
            alert("Unggah minimal satu foto bukti.");
            return false;
        }

        if (processing || compressedPhotos.length !== photos.length) {
            alert("Mohon tunggu hingga foto selesai diproses.");
            return false;
        }

        return true;
    }

    async function buildPdf() {
        return generateBorrowReturnReport(type, { ...form, items }, compressedPhotos);
    }

    async function handleDownload() {
        if (!validateForm()) return;
        setProcessing(true);
        try {
            await downloadBorrowReturnReport(type, { ...form, items }, compressedPhotos);
        } finally {
            setProcessing(false);
        }
    }

    async function handlePreview() {
        if (!validateForm()) return;
        setProcessing(true);
        try {
            if (pdfUrl) URL.revokeObjectURL(pdfUrl);
            const result = await buildPdf();
            setPdfUrl(URL.createObjectURL(result.blob));
        } catch (error) {
            console.error(error);
            alert("PDF gagal dibuat: " + error.message);
        } finally {
            setProcessing(false);
        }
    }

    async function handleSubmit() {
        if (!validateForm()) return;
        setSubmitting(true);

        let pdfPath = null;
        const photoPaths = [];

        try {
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            if (userError || !user) throw new Error("Silakan login terlebih dahulu.");

            const uniqueId = crypto.randomUUID();
            const folder = type;
            const result = await buildPdf();
            pdfPath = `${user.id}/${folder}/${uniqueId}_form.pdf`;

            const { error: pdfError } = await supabase.storage
                .from("lab-documents")
                .upload(pdfPath, result.blob, {
                    contentType: "application/pdf",
                    upsert: false
                });
            if (pdfError) throw pdfError;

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

            const tableName = type === "peminjaman" ? "Peminjaman" : "Pengembalian";
            const { error: databaseError } = await supabase
                .from(tableName)
                .insert({
                    user_id: user.id,
                    pdf_path: pdfPath,
                    photo_paths: photoPaths,
                    borrower_name: form.name,
                    identifier: form.identifier,
                    phone: form.phone,
                    transaction_date: form.date,
                    items
                });
            if (databaseError) throw databaseError;

            alert("Formulir dan foto bukti berhasil dikirim.");
        } catch (error) {
            console.error("Submit formulir gagal:", error);
            await supabase.storage.from("lab-documents").remove([
                ...(pdfPath ? [pdfPath] : []),
                ...photoPaths
            ]);
            alert("Submit gagal: " + error.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="form-container">
            <h1>Form Peminjaman dan Pengembalian</h1>
            <p className="form-description">Isi data, tambah barang, unggah foto bukti, lalu kirim formulir.</p>

            <div className="generated-form-card">
                <div className="form-type-toggle">
                    <button
                        type="button"
                        className={type === "peminjaman" ? "active" : ""}
                        onClick={() => setType("peminjaman")}
                    >
                        Peminjaman
                    </button>
                    <button
                        type="button"
                        className={type === "pengembalian" ? "active" : ""}
                        onClick={() => setType("pengembalian")}
                    >
                        Pengembalian
                    </button>
                </div>

                <div className="form-grid">
                    <label>Nama {type === "peminjaman" ? "Peminjam" : "Pengembali"}
                        <input name="name" value={form.name} onChange={updateField} />
                    </label>
                    <label>NIM/NIDN/NIP
                        <input name="identifier" value={form.identifier} onChange={updateField} />
                    </label>
                    <label>No. HP
                        <input name="phone" value={form.phone} onChange={updateField} />
                    </label>
                    <label>Tanggal
                        <input type="date" name="date" value={form.date} onChange={updateField} />
                    </label>
                </div>

                <div className="items-section">
                    <h2>Daftar Barang / Alat</h2>
                    {items.map((item, index) => (
                        <div className="item-row" key={index}>
                            <label>Nama Barang / Alat
                                <input
                                    value={item.name}
                                    onChange={(event) => updateItem(index, "name", event.target.value)}
                                />
                            </label>
                            <label>Jumlah
                                <input
                                    type="number"
                                    min="1"
                                    value={item.quantity}
                                    onChange={(event) => updateItem(index, "quantity", event.target.value)}
                                />
                            </label>
                            {items.length > 1 && (
                                <button type="button" className="remove-item" onClick={() => removeItem(index)}>
                                    Hapus
                                </button>
                            )}
                        </div>
                    ))}
                    <button type="button" className="add-item" onClick={addItem}>+ Tambah Barang</button>
                </div>

                <div className="proof-section">
                    <label>Foto Bukti (maksimal 10 foto)
                        <input type="file" accept="image/*" multiple onChange={handlePhotos} />
                    </label>
                    {photos.length > 0 && (
                        <p>{photos.length} foto dipilih — {processing ? "sedang diproses..." : "siap"}</p>
                    )}
                </div>

                <div className="form-actions">
                    <button type="button" className="download-button" onClick={handlePreview} disabled={processing || submitting}>
                        Buat / Lihat PDF
                    </button>
                    <button type="button" className="download-button" onClick={handleDownload} disabled={processing || submitting}>
                        Download PDF
                    </button>
                    <button type="button" className="upload-button" onClick={handleSubmit} disabled={processing || submitting}>
                        {submitting ? "Mengirim..." : "Kirim ke Database"}
                    </button>
                </div>

                {pdfUrl && (
                    <iframe className="pdf-preview" src={pdfUrl} title="Pratinjau formulir PDF" />
                )}
            </div>
        </div>
    );
}
