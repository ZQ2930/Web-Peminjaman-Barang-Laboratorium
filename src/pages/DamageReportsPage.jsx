import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

export default function DamageReportsPage() {
    const { profile } = useAuth();
    const [loans, setLoans] = useState([]);
    const [reports, setReports] = useState([]);
    const [equipment, setEquipment] = useState([]);
    const [loanId, setLoanId] = useState("");
    const [description, setDescription] = useState("");
    const [replacementDetails, setReplacementDetails] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        Promise.all([
            supabase.from("equipment_loans").select("id, equipment_id, quantity, status").eq("status", "borrowed"),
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

    async function submitReport(event) {
        event.preventDefault();
        if (!loanId || !description.trim()) {
            alert("Pilih barang yang rusak dan jelaskan kerusakannya.");
            return;
        }
        const { error } = await supabase.rpc("submit_damage_report", {
            p_loan_id: Number(loanId),
            p_description: description.trim(),
            p_replacement_details: replacementDetails.trim() || null,
            p_photo_paths: []
        });
        if (error) {
            alert("Gagal mengirim laporan: " + error.message);
            return;
        }
        setDescription("");
        setReplacementDetails("");
        setLoanId("");
        alert("Laporan kerusakan berhasil dikirim ke Asisten Lab.");
        const { data } = await supabase.from("damage_reports").select("*").order("created_at", { ascending: false });
        if (data) setReports(data);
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

            {!staffView && (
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
                            <label className="mt-3">Deskripsi kerusakan
                                <textarea className="form-control" rows="4" value={description} onChange={(event) => setDescription(event.target.value)} required />
                            </label>
                            <label className="mt-3">Rencana penggantian / keterangan
                                <textarea className="form-control" rows="3" value={replacementDetails} onChange={(event) => setReplacementDetails(event.target.value)} />
                            </label>
                            <button className="download-button mt-4">Kirim ke Asisten Lab</button>
                        </>
                    )}
                </form>
            )}

            <section className="request-list">
                <h2>{staffView ? "Laporan Masuk" : "Status Laporan Saya"}</h2>
                {loading ? <p>Memuat laporan...</p> : visibleReports.length === 0 ? <p>Belum ada laporan.</p> : visibleReports.map((report) => (
                    <article className="generated-form-card request-card" key={report.id}>
                        <h3>{equipmentById[report.equipment_id] || "Peralatan"}</h3>
                        <p><strong>Status:</strong> {report.status}</p>
                        <p>{report.description}</p>
                        {report.replacement_details && <p><strong>Penggantian:</strong> {report.replacement_details}</p>}
                        {report.assistant_note && <p><strong>Catatan Asisten Lab:</strong> {report.assistant_note}</p>}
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
