import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import {
    downloadPdfBlob,
    downloadStoredPdf,
    generateRequestPdf
} from "../utils/requestPdfGenerator";

const requestLabels = {
    borrow_equipment: "Peminjaman alat",
    return_equipment: "Pengembalian alat",
    room_booking: "Booking ruangan"
};

const statusLabels = {
    waiting_assistant: "Menunggu Asisten Lab",
    waiting_kakprodi: "Menunggu Kakprodi",
    approved: "Disetujui",
    rejected: "Ditolak",
    completed: "Selesai",
    cancelled: "Dibatalkan"
};

export default function RequestsPage() {
    const { session, profile } = useAuth();
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [notes, setNotes] = useState({});
    const role = profile?.role;

    const addPhotoUrls = useCallback(async (requestRows) => {
        return Promise.all(requestRows.map(async (request) => {
            const paths = request.photo_paths || [];
            if (!paths.length) return { ...request, photoUrls: [] };

            const { data, error } = await supabase.storage
                .from("lab-documents")
                .createSignedUrls(paths, 3600);
            if (error) {
                console.error(`Gagal memuat foto permintaan ${request.id}:`, error);
                return { ...request, photoUrls: [], photoError: error.message };
            }

            const photoUrls = (data || []).flatMap((file, index) => {
                if (file.error || !file.signedUrl) {
                    console.error(`Gagal membuat tautan foto permintaan ${request.id}:`, file.error);
                    return [];
                }
                return [{ path: file.path || paths[index], url: file.signedUrl }];
            });

            return { ...request, photoUrls };
        }));
    }, []);

    const loadRequests = useCallback(async (isActive = () => true) => {
        const { data, error } = await supabase
            .from("lab_requests")
            .select("id, user_id, request_type, room_id, requested_for, starts_at, ends_at, purpose, items, photo_paths, pdf_path, status, assistant_note, kakprodi_note, created_at")
            .order("created_at", { ascending: false });

        if (!isActive()) return;
        if (error) {
            console.error("Gagal memuat permintaan:", error);
            alert("Gagal memuat permintaan: " + error.message);
            setLoading(false);
            return;
        }
        const requestsWithPhotos = await addPhotoUrls(data || []);
        if (!isActive()) return;
        const userIds = [...new Set(requestsWithPhotos.map((request) => request.user_id))];
        let profilesById = {};
        if (userIds.length) {
            const { data: profiles, error: profileError } = await supabase
                .from("profiles")
                .select("id, full_name, email, role, identifier, phone, department")
                .in("id", userIds);
            if (profileError) {
                console.error("Gagal memuat pemohon:", profileError);
            } else {
                profilesById = Object.fromEntries((profiles || []).map((item) => [item.id, item]));
            }
        }
        if (!isActive()) return;
        setRequests(requestsWithPhotos.map((request) => ({
            ...request,
            requester: profilesById[request.user_id]
        })));
        setLoading(false);
    }, [addPhotoUrls]);

    useEffect(() => {
        let active = true;
        Promise.resolve()
            .then(() => loadRequests(() => active))
            .catch((error) => console.error("Gagal memuat permintaan:", error));

        const channel = supabase
            .channel("lab-requests-live")
            .on("postgres_changes", { event: "*", schema: "public", table: "lab_requests" }, () => loadRequests())
            .subscribe();

        return () => {
            active = false;
            supabase.removeChannel(channel);
        };
    }, [loadRequests]);

    async function reviewRequest(request, decision) {
        setBusyId(request.id);
        try {
            const { error } = await supabase.rpc("review_lab_request", {
                p_request_id: request.id,
                p_decision: decision,
                p_note: notes[request.id] || null
            });
            if (error) throw error;
            await loadRequests();
        } catch (error) {
            console.error("Review permintaan gagal:", error);
            alert("Review gagal: " + error.message);
        } finally {
            setBusyId(null);
        }
    }

    async function cancelRequest(request) {
        if (!window.confirm("Batalkan permintaan ini?")) return;
        const { error } = await supabase.rpc("cancel_lab_request", { p_request_id: request.id });
        if (error) {
            alert("Gagal membatalkan: " + error.message);
        } else {
            await loadRequests();
        }
    }

    async function downloadRequestPdf(request) {
        const fileName = `Permintaan_${request.id}.pdf`;
        try {
            if (request.pdf_path) {
                await downloadStoredPdf(supabase.storage, request.pdf_path, fileName);
                return;
            }
            const pdf = await generateRequestPdf(request.request_type, {
                ...request,
                full_name: request.requester?.full_name,
                email: request.requester?.email,
                identifier: request.requester?.identifier,
                phone: request.requester?.phone,
                department: request.requester?.department,
                room_name: request.items?.[0]?.name,
                status: statusLabels[request.status] || request.status
            });
            downloadPdfBlob(pdf.blob, fileName);
        } catch (error) {
            console.error("Unduh PDF permintaan gagal:", error);
            alert("PDF gagal diunduh: " + error.message);
        }
    }

    const visibleRequests = requests.filter((request) => {
        if (role === "Assistant Lab") return request.status === "waiting_assistant" || request.user_id === session?.user?.id;
        if (role === "Kakprodi") return request.status === "waiting_kakprodi" || request.user_id === session?.user?.id;
        if (role === "Admin" || role === "Dekan") return true;
        return request.user_id === session?.user?.id;
    });

    return (
        <div className="form-container">
            <h1>{role === "Assistant Lab" || role === "Kakprodi" ? "Review Permintaan" : role === "Dekan" || role === "Admin" ? "Log Permintaan" : "Permintaan Saya"}</h1>
            <p className="form-description">
                Status permintaan diperbarui langsung saat ada proses review.
            </p>
            {loading ? <p>Memuat permintaan...</p> : visibleRequests.length === 0 ? (
                <div className="generated-form-card"><p>Tidak ada permintaan untuk ditampilkan.</p></div>
            ) : (
                <div className="request-list">
                    {visibleRequests.map((request) => {
                        const canAssistantReview = (role === "Assistant Lab" || role === "Admin") && request.status === "waiting_assistant";
                        const canKakprodiReview = (role === "Kakprodi" || role === "Admin") && request.status === "waiting_kakprodi";
                        const canReview = canAssistantReview || canKakprodiReview;
                        const isMine = request.user_id === session?.user?.id;
                        return (
                            <article className="generated-form-card request-card" key={request.id}>
                                <div className="request-card-heading">
                                    <div>
                                        <h2>{requestLabels[request.request_type] || request.request_type}</h2>
                                        <p>
                                            {request.requester?.full_name || request.requester?.email || "Pengguna"}
                                            {request.requester?.role ? ` (${request.requester.role})` : ""}
                                        </p>
                                    </div>
                                    <span className={`badge ${request.status === "approved" ? "text-bg-success" : request.status === "rejected" ? "text-bg-danger" : "text-bg-warning"}`}>
                                        {statusLabels[request.status] || request.status}
                                    </span>
                                </div>
                                <p><strong>Tanggal:</strong> {request.requested_for}</p>
                                {request.starts_at && (
                                    <p><strong>Waktu:</strong> {new Date(request.starts_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} - {new Date(request.ends_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p>
                                )}
                                <p><strong>Tujuan:</strong> {request.purpose}</p>
                                {request.items?.length > 0 && (
                                    <ul>
                                        {request.items.map((item, index) => (
                                            <li key={`${item.equipment_id || item.loan_id}-${index}`}>
                                                {item.name || `Item ${item.equipment_id || item.loan_id}`} — {item.quantity || 1}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {request.photo_paths?.length > 0 && (
                                    <div className="request-photos">
                                        <strong>Foto bukti</strong>
                                        {request.photoUrls?.length ? (
                                            <div className="request-photo-list">
                                                {request.photoUrls.map((photo) => (
                                                    <a href={photo.url} target="_blank" rel="noreferrer" key={photo.path}>
                                                        <img src={photo.url} alt="Foto bukti permintaan" loading="lazy" />
                                                    </a>
                                                ))}
                                            </div>
                                        ) : (
                                            <p>{request.photoError ? `Foto tidak dapat dimuat: ${request.photoError}` : "Foto bukti tidak tersedia."}</p>
                                        )}
                                    </div>
                                )}
                                <button
                                    className="download-button mb-3"
                                    type="button"
                                    onClick={() => downloadRequestPdf(request)}
                                >
                                    Unduh PDF
                                </button>
                                {request.assistant_note && <p><strong>Catatan Asisten Lab:</strong> {request.assistant_note}</p>}
                                {request.kakprodi_note && <p><strong>Catatan Kakprodi:</strong> {request.kakprodi_note}</p>}
                                {canReview && (
                                    <div className="request-actions">
                                        <textarea
                                            className="form-control"
                                            rows="2"
                                            value={notes[request.id] || ""}
                                            onChange={(event) => setNotes((current) => ({ ...current, [request.id]: event.target.value }))}
                                            placeholder="Catatan review (opsional)"
                                        />
                                        <button className="btn-matana-primary px-4 py-2" disabled={busyId === request.id} onClick={() => reviewRequest(request, "approve")}>
                                            {canAssistantReview ? "Teruskan ke Kakprodi" : "Setujui"}
                                        </button>
                                        <button className="btn btn-outline-danger" disabled={busyId === request.id} onClick={() => reviewRequest(request, "reject")}>
                                            Tolak
                                        </button>
                                    </div>
                                )}
                                {isMine && ["waiting_assistant", "waiting_kakprodi"].includes(request.status) && (
                                    <button className="btn btn-outline-danger btn-sm mt-2" onClick={() => cancelRequest(request)}>Batalkan Permintaan</button>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
