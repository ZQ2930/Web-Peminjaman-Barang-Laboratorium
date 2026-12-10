import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { compressProofImages } from "../utils/imageCompressor";
import {
    downloadPdfBlob,
    downloadStoredPdf,
    generateRequestPdf
} from "../utils/requestPdfGenerator";

export default function DamageReportsPage() {
    const { profile } = useAuth();
    const [loans, setLoans] = useState([]);
    const [reports, setReports] = useState([]);
    const [equipment, setEquipment] = useState([]);
    const [loanId, setLoanId] = useState("");
    const [description, setDescription] = useState("");
    const [replacementDetails, setReplacementDetails] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [photos, setPhotos] = useState([]);
    const [compressedPhotos, setCompressedPhotos] = useState([]);
    const [processingPhotos, setProcessingPhotos] = useState(false);
    const photoInputRef = useRef(null);

    useEffect(() => {
        let active = true;
        Promise.all([
            supabase.from("equipment_loans").select("id, user_id, equipment_id, quantity, status").eq("status", "borrowed"),
            supabase.from("damage_reports").select("*").order("created_at", { ascending: false }),
            supabase.from("lab_equipment").select("id, name")
        ]).then((results) => {
            if (!active) return;
            for (const result of results) {
                if (result.error) console.error("Gagal memuat laporan kerusakan:", result.error);
            }
            setLoans(results[0].data || []);
            setReports(results[1].data || []);
            setEquipment(results[2].data || []);
            setLoading(false);
        });
        return () => { active = false; };
    }, []);

    async function handlePhotos(event) {
        const files = Array.from(event.target.files || []);
        if (files.length > 4) {
            alert("Maksimal 4 foto dapat diunggah.");
            event.target.value = "";
            return;
        }
        setPhotos(files);
        setCompressedPhotos([]);
        setProcessingPhotos(true);
        try {
            setCompressedPhotos(await compressProofImages(files));
        } catch (error) {
            console.error("Pemrosesan foto laporan gagal:", error);
            alert(error.message);
            setPhotos([]);
            event.target.value = "";
        } finally {
            setProcessingPhotos(false);
        }
    }

    function getReportPdfData(status = "Draf") {
        const loan = loans.find((entry) => String(entry.id) === String(loanId));
        return {
            full_name: profile?.full_name,
            email: profile?.email,
            identifier: profile?.identifier,
            phone: profile?.phone,
            department: profile?.department,
            requested_for: new Date().toLocaleDateString("id-ID"),
            status,
            equipment_name: equipmentById[loan?.equipment_id] || "Peralatan",
            loan_id: loan?.id,
            quantity: loan?.quantity,
            description,
            replacement_details: replacementDetails
        };
    }

    function validateReport() {
        if (!loanId || !description.trim()) {
            alert("Pilih barang yang rusak dan jelaskan kerusakannya.");
            return false;
        }
        if (photos.length === 0) {
            alert("Unggah minimal satu foto bukti kerusakan.");
            return false;
        }
        if (processingPhotos || compressedPhotos.length !== photos.length) {
            alert("Mohon tunggu hingga foto selesai diproses.");
            return false;
        }
        return true;
    }

    async function downloadDraftPdf() {
        if (!validateReport()) return;
        try {
            const pdf = await generateRequestPdf("damage_report", getReportPdfData(), compressedPhotos);
            downloadPdfBlob(pdf.blob, pdf.fileName);
        } catch (error) {
            console.error("PDF laporan kerusakan gagal dibuat:", error);
            alert("PDF gagal dibuat: " + error.message);
        }
    }

    async function submitReport(event) {
        event.preventDefault();
        if (!validateReport()) return;

        setSubmitting(true);
        const uploadedPaths = [];
        const photoPaths = [];
        try {
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            if (userError) throw userError;
            if (!user) throw new Error("Silakan login terlebih dahulu.");

            const uploadId = crypto.randomUUID();
            const pdf = await generateRequestPdf(
                "damage_report",
                getReportPdfData("Menunggu Asisten Lab"),
                compressedPhotos
            );
            const pdfPath = `${user.id}/damage-reports/${uploadId}.pdf`;
            const { error: pdfError } = await supabase.storage
                .from("lab-documents")
                .upload(pdfPath, pdf.blob, {
                    contentType: "application/pdf",
                    upsert: false
                });
            if (pdfError) throw pdfError;
            uploadedPaths.push(pdfPath);

            for (let index = 0; index < compressedPhotos.length; index += 1) {
                const photoPath = `${user.id}/damage-reports/${uploadId}_foto_${index + 1}.jpg`;
                const { error: photoError } = await supabase.storage
                    .from("lab-documents")
                    .upload(photoPath, compressedPhotos[index], {
                        contentType: "image/jpeg",
                        upsert: false
                    });
                if (photoError) throw photoError;
                uploadedPaths.push(photoPath);
                photoPaths.push(photoPath);
            }

            const { error } = await supabase.rpc("submit_damage_report", {
                p_loan_id: Number(loanId),
                p_description: description.trim(),
                p_replacement_details: replacementDetails.trim() || null,
                p_photo_paths: photoPaths,
                p_pdf_path: pdfPath
            });
            if (error) throw error;

            uploadedPaths.length = 0;
            setDescription("");
            setReplacementDetails("");
            setLoanId("");
            setPhotos([]);
            setCompressedPhotos([]);
            if (photoInputRef.current) photoInputRef.current.value = "";
            alert("Laporan, foto bukti, dan PDF berhasil dikirim.");
            const { data, error: reportsError } = await supabase
                .from("damage_reports")
                .select("*")
                .order("created_at", { ascending: false });
            if (reportsError) throw reportsError;
            setReports(data || []);
        } catch (error) {
            console.error("Gagal mengirim laporan kerusakan:", error);
            if (uploadedPaths.length) {
                const { error: cleanupError } = await supabase.storage
                    .from("lab-documents")
                    .remove(uploadedPaths);
                if (cleanupError) {
                    console.error("Gagal membersihkan file laporan yang belum tersimpan:", cleanupError);
                }
            }
            alert("Gagal mengirim laporan: " + error.message);
        } finally {
            setSubmitting(false);
        }
    }

    async function downloadReportPdf(report) {
        const fileName = `Laporan_Kerusakan_${report.id}.pdf`;
        try {
            if (report.pdf_path) {
                await downloadStoredPdf(supabase.storage, report.pdf_path, fileName);
                return;
            }
            const pdf = await generateRequestPdf("damage_report", {
                id: report.id,
                full_name: report.user_id === profile?.id ? profile?.full_name : "",
                equipment_name: equipmentById[report.equipment_id] || "Peralatan",
                loan_id: report.loan_id,
                description: report.description,
                replacement_details: report.replacement_details,
                status: report.status,
                requested_for: report.created_at
            });
            downloadPdfBlob(pdf.blob, fileName);
        } catch (error) {
            console.error("Unduh PDF laporan gagal:", error);
            alert("PDF gagal diunduh: " + error.message);
        }
    }

    async function updateReport(report, status) {
        const note = window.prompt("Catatan penanganan (opsional):", report.assistant_note || "");
        if (note === null) return;
        const { error } = await supabase
            .from("damage_reports")
            .update({ status, assistant_note: note, reviewed_by: (await supabase.auth.getUser()).data.user.id, reviewed_at: new Date().toISOString() })
            .eq("id", report.id);
        if (error) {
            alert("Gagal memperbarui laporan: " + error.message);
        } else {
            setReports((current) => current.map((entry) => entry.id === report.id
                ? { ...entry, status, assistant_note: note }
                : entry));
        }
    }

    const ownReports = reports.filter((report) => report.user_id === profile?.id);
    const staffView = ["Assistant Lab", "Kakprodi", "Dekan", "Admin"].includes(profile?.role);
    const visibleReports = staffView ? reports : ownReports;
    const equipmentById = Object.fromEntries(equipment.map((entry) => [entry.id, entry.name]));

    return (
        <div className="form-container">
            <h1>Form Laporan Kerusakan / Penggantian</h1>
            <p className="form-description">Laporkan kerusakan barang yang sedang Anda pinjam agar Asisten Lab dapat menindaklanjutinya.</p>

            <form className="generated-form-card request-form" onSubmit={submitReport}>
                {loading ? <p>Memuat peminjaman aktif...</p> : (
                    <>
                        <label>Barang yang dipinjam
                            <select className="form-select" value={loanId} onChange={(event) => setLoanId(event.target.value)} required>
                                <option value="">Pilih barang</option>
                                {loans.filter((loan) => loan.user_id === profile?.id).map((loan) => (
                                    <option key={loan.id} value={loan.id}>{equipmentById[loan.equipment_id] || "Peralatan"} — {loan.quantity} unit</option>
                                ))}
                            </select>
                        </label>
                        {!loans.some((loan) => loan.user_id === profile?.id) && (
                            <p className="form-description mt-2">Anda belum memiliki peminjaman aktif untuk dilaporkan.</p>
                        )}
                        <label className="mt-3">Deskripsi kerusakan
                            <textarea className="form-control" rows="4" value={description} onChange={(event) => setDescription(event.target.value)} required />
                        </label>
                        <label className="mt-3">Rencana penggantian / keterangan
                            <textarea className="form-control" rows="3" value={replacementDetails} onChange={(event) => setReplacementDetails(event.target.value)} />
                        </label>
                        <div className="proof-section mt-3">
                            <label>Foto Bukti Kerusakan (maksimal 4 foto)
                                <input
                                    ref={photoInputRef}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handlePhotos}
                                />
                            </label>
                            {photos.length > 0 && (
                                <p>{photos.length} foto dipilih — {processingPhotos ? "sedang diproses..." : "siap diunggah"}</p>
                            )}
                        </div>
                        <div className="form-actions">
                            <button
                                className="download-button"
                                type="button"
                                onClick={downloadDraftPdf}
                                disabled={submitting || processingPhotos}
                            >
                                Unduh PDF Draf
                            </button>
                            <button className="upload-button" type="submit" disabled={submitting || processingPhotos}>
                                {submitting ? "Mengirim..." : "Kirim ke Asisten Lab"}
                            </button>
                        </div>
                    </>
                )}
            </form>

            <section className="request-list">
                <h2>{staffView ? "Laporan Masuk" : "Status Laporan Saya"}</h2>
                {loading ? <p>Memuat laporan...</p> : visibleReports.length === 0 ? <p>Belum ada laporan.</p> : visibleReports.map((report) => (
                    <article className="generated-form-card request-card" key={report.id}>
                        <h3>{equipmentById[report.equipment_id] || "Peralatan"}</h3>
                        <p><strong>Status:</strong> {report.status}</p>
                        <p>{report.description}</p>
                        {report.replacement_details && <p><strong>Penggantian:</strong> {report.replacement_details}</p>}
                        {report.assistant_note && <p><strong>Catatan Asisten Lab:</strong> {report.assistant_note}</p>}
                        <button className="download-button mb-3" type="button" onClick={() => downloadReportPdf(report)}>
                            Unduh PDF
                        </button>
                        {["Assistant Lab", "Admin"].includes(profile?.role) && report.status === "waiting_assistant" && (
                            <div className="d-flex gap-2">
                                <button className="btn-matana-primary px-4 py-2" onClick={() => updateReport(report, "resolved")}>Tandai selesai</button>
                                <button className="btn btn-outline-secondary" onClick={() => updateReport(report, "in_progress")}>Sedang ditangani</button>
                                <button className="btn btn-outline-danger" onClick={() => updateReport(report, "rejected")}>Tolak</button>
                            </div>
                        )}
                    </article>
                ))}
            </section>
        </div>
    );
}
