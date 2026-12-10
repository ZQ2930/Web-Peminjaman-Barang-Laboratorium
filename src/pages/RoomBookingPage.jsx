import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { downloadPdfBlob, generateRequestPdf } from "../utils/requestPdfGenerator";
import {
    getEffectiveRoomStatus,
    getJakartaDateTime,
    getJakartaToday,
    getRoomOperatingHours,
    getRoomStatusLabel,
    ROOM_WEEKLY_SCHEDULE
} from "../utils/roomSchedule";

function statusLabel(status) {
    if (status === "waiting_assistant") return "Menunggu Asisten Lab";
    if (status === "waiting_kakprodi") return "Menunggu Kakprodi";
    if (status === "approved") return "Disetujui";
    return status;
}

export default function RoomBookingPage() {
    const { profile } = useAuth();
    const [rooms, setRooms] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [selectedRoomId, setSelectedRoomId] = useState("");
    const [selectedDate, setSelectedDate] = useState(getJakartaToday());
    const [selectedStartTime, setSelectedStartTime] = useState("");
    const [selectedEndTime, setSelectedEndTime] = useState("");
    const [purpose, setPurpose] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [currentTime, setCurrentTime] = useState(() => Date.now());
    const selectedDateRef = useRef(selectedDate);

    useEffect(() => {
        const timer = window.setInterval(() => setCurrentTime(Date.now()), 30000);
        return () => window.clearInterval(timer);
    }, []);

    async function loadBookings(date = selectedDateRef.current) {
        const { data, error } = await supabase.rpc("get_room_availability", { p_date: date });

        if (error) {
            console.error("Gagal memuat jadwal:", error);
        } else {
            setBookings(data || []);
        }
    }

    useEffect(() => {
        let active = true;

        async function loadRooms() {
            const { data, error } = await supabase
                .from("lab_rooms")
                .select("id, name, location, status")
                .order("name");
            if (!active) return;
            if (error) {
                console.error("Gagal memuat ruangan:", error);
            } else {
                const loadedRooms = data || [];
                setRooms(loadedRooms);
                setSelectedRoomId((currentRoomId) => {
                    const currentRoom = loadedRooms.find((room) => String(room.id) === currentRoomId);
                    if (currentRoom?.status === "available") return currentRoomId;
                    const firstAvailableRoom = loadedRooms.find((room) => room.status === "available");
                    return firstAvailableRoom ? String(firstAvailableRoom.id) : "";
                });
            }
            setLoading(false);
        }

        loadRooms();

        supabase
            .rpc("get_room_availability", { p_date: selectedDate })
            .then(({ data, error }) => {
                if (!active) return;
                if (error) {
                    console.error("Gagal memuat jadwal:", error);
                } else {
                    setBookings(data || []);
                }
            });

        const channel = supabase
            .channel("room-booking-live")
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "room_reservations" },
                () => loadBookings()
            )
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "lab_rooms" },
                loadRooms
            )
            .subscribe();

        return () => {
            active = false;
            supabase.removeChannel(channel);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const selectedRoom = useMemo(
        () => rooms.find((room) => String(room.id) === String(selectedRoomId)),
        [rooms, selectedRoomId]
    );

    function bookingForRange(roomId, startTime, endTime) {
        if (!roomId || !startTime || !endTime) return null;
        const slotStart = getJakartaDateTime(selectedDate, startTime);
        const slotEnd = getJakartaDateTime(selectedDate, endTime);
        return bookings.find((booking) => {
            if (
                String(booking.room_id) !== String(roomId)
                || !["waiting_assistant", "waiting_kakprodi", "approved"].includes(booking.status)
            ) return false;
            const bookingStart = new Date(booking.starts_at);
            const bookingEnd = new Date(booking.ends_at);
            return bookingStart < slotEnd && bookingEnd > slotStart;
        });
    }

    function getBookingTimeError() {
        if (!selectedRoom) {
            return "Ruangan tidak tersedia untuk booking saat ini.";
        }

        const schedule = getRoomOperatingHours(selectedDate);
        if (!schedule.isOpen) {
            return `Ruangan tutup pada ${schedule.dayLabel || "hari ini"}.`;
        }
        if (getEffectiveRoomStatus(selectedRoom, selectedDate, bookings) !== "available") {
            return "Ruangan tidak tersedia untuk booking pada tanggal ini.";
        }
        if (!selectedStartTime || !selectedEndTime) {
            return "Masukkan waktu mulai dan waktu selesai.";
        }
        if (selectedStartTime < schedule.opensAt || selectedEndTime > schedule.closesAt) {
            return `Jam operasional ${schedule.dayLabel}: ${schedule.opensAt} - ${schedule.closesAt}.`;
        }
        if (selectedEndTime <= selectedStartTime) {
            return "Waktu selesai harus setelah waktu mulai.";
        }
        if (getJakartaDateTime(selectedDate, selectedStartTime).getTime() <= currentTime) {
            return "Waktu mulai harus berada di masa depan.";
        }
        if (bookingForRange(selectedRoom.id, selectedStartTime, selectedEndTime)) {
            return "Ruangan sudah dipesan pada rentang waktu tersebut.";
        }
        return "";
    }

    function getBookingPdfData(status = "Draf") {
        return {
            full_name: profile?.full_name,
            email: profile?.email,
            identifier: profile?.identifier,
            phone: profile?.phone,
            department: profile?.department,
            requested_for: selectedDate,
            purpose,
            room_name: selectedRoom?.name,
            room_location: selectedRoom?.location,
            time: `${selectedStartTime || "--:--"} - ${selectedEndTime || "--:--"}`,
            status
        };
    }

    function validateBooking() {
        if (!selectedRoomId || !purpose.trim()) {
            alert("Pilih ruangan dan isi tujuan pemakaian.");
            return false;
        }
        const timeError = getBookingTimeError();
        if (timeError) {
            alert(timeError);
            return false;
        }
        return true;
    }

    async function downloadDraftPdf() {
        if (!validateBooking()) return;
        try {
            const pdf = await generateRequestPdf("room_booking", getBookingPdfData());
            downloadPdfBlob(pdf.blob, pdf.fileName);
        } catch (error) {
            console.error("PDF booking gagal dibuat:", error);
            alert("PDF gagal dibuat: " + error.message);
        }
    }

    async function handleBooking(event) {
        event.preventDefault();
        if (!validateBooking()) return;

        const startsAt = getJakartaDateTime(selectedDate, selectedStartTime).toISOString();
        const endsAt = getJakartaDateTime(selectedDate, selectedEndTime).toISOString();
        setSubmitting(true);
        const uploadedPaths = [];

        try {
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            if (userError) throw userError;
            if (!user) throw new Error("Silakan login terlebih dahulu.");

            const pdf = await generateRequestPdf(
                "room_booking",
                getBookingPdfData("Menunggu Asisten Lab")
            );
            const pdfPath = `${user.id}/requests/${crypto.randomUUID()}.pdf`;
            const { error: uploadError } = await supabase.storage
                .from("lab-documents")
                .upload(pdfPath, pdf.blob, {
                    contentType: "application/pdf",
                    upsert: false
                });
            if (uploadError) throw uploadError;
            uploadedPaths.push(pdfPath);

            const { error } = await supabase.rpc("create_lab_request", {
                p_request_type: "room_booking",
                p_room_id: Number(selectedRoomId),
                p_requested_for: selectedDate,
                p_starts_at: startsAt,
                p_ends_at: endsAt,
                p_purpose: purpose.trim(),
                p_items: [],
                p_photo_paths: [],
                p_pdf_path: pdfPath
            });
            if (error) throw error;
            uploadedPaths.length = 0;
            setPurpose("");
            setSelectedStartTime("");
            setSelectedEndTime("");
            await loadBookings();
            alert("Permintaan booking dan PDF berhasil dikirim. PDF dapat diunduh kembali dari halaman Permintaan Saya.");
        } catch (error) {
            console.error("Booking ruangan gagal:", error);
            if (uploadedPaths.length) {
                const { error: cleanupError } = await supabase.storage
                    .from("lab-documents")
                    .remove(uploadedPaths);
                if (cleanupError) {
                    console.error("Gagal membersihkan PDF booking yang belum tersimpan:", cleanupError);
                }
            }
            alert("Booking gagal: " + error.message);
            await loadBookings();
        } finally {
            setSubmitting(false);
        }
    }

    const selectedSchedule = getRoomOperatingHours(selectedDate);
    const bookingTimeError = getBookingTimeError();
    const activeBookings = bookings
        .filter((booking) => ["waiting_assistant", "waiting_kakprodi", "approved"].includes(booking.status))
        .sort((left, right) => new Date(left.starts_at) - new Date(right.starts_at));
    const roomSchedules = rooms.map((room) => ({
        ...room,
        reservations: activeBookings.filter((booking) => String(booking.room_id) === String(room.id))
    }));

    return (
        <div className="form-container">
            <h1>Booking Ruangan Laboratorium</h1>
            <p className="form-description">
                Pilih ruangan dan jam yang tersedia. Jadwal diperbarui langsung saat ada perubahan.
            </p>

            {loading ? (
                <p>Memuat jadwal ruangan...</p>
            ) : (
                <div className="booking-layout">
                    <form className="generated-form-card booking-form" onSubmit={handleBooking}>
                        <div className="form-grid">
                            <label>Tanggal
                                <input
                                    type="date"
                                    min={getJakartaToday()}
                                    value={selectedDate}
                                    onChange={(event) => {
                                        selectedDateRef.current = event.target.value;
                                        setSelectedDate(event.target.value);
                                        setBookings([]);
                                        setSelectedStartTime("");
                                        setSelectedEndTime("");
                                        loadBookings(event.target.value);
                                    }}
                                    required
                                />
                            </label>
                            <fieldset className="room-choice-group">
                                <legend>Ruangan</legend>
                                {rooms.length === 0 ? (
                                    <p>Tidak ada ruangan yang tersedia.</p>
                                ) : (
                                    <div className="room-choice-list">
                                        {rooms.map((room) => {
                                            const status = getEffectiveRoomStatus(room, selectedDate, bookings);
                                            const available = status === "available";
                                            return (
                                            <label
                                                className={`room-choice ${String(room.id) === String(selectedRoomId) ? "selected" : ""} ${!available ? "unavailable" : ""}`}
                                                key={room.id}
                                            >
                                                <input
                                                    type="radio"
                                                    name="labRoom"
                                                    value={room.id}
                                                    checked={String(room.id) === String(selectedRoomId)}
                                                    disabled={!available}
                                                    onChange={() => {
                                                        setSelectedRoomId(String(room.id));
                                                        setSelectedStartTime("");
                                                        setSelectedEndTime("");
                                                    }}
                                                    required
                                                />
                                                <span>
                                                    <strong>{room.name}</strong>
                                                    <small>{room.location || "Lokasi belum ditentukan"}</small>
                                                    <small><strong>{getRoomStatusLabel(status)}</strong></small>
                                                </span>
                                            </label>
                                            );
                                        })}
                                    </div>
                                )}
                                {rooms.length > 0 && !rooms.some((room) => getEffectiveRoomStatus(room, selectedDate, bookings) === "available") && (
                                    <p className="text-danger mt-2">Tidak ada ruangan yang tersedia untuk booking.</p>
                                )}
                            </fieldset>
                        </div>

                        <div className="items-section">
                            <h2>Waktu Pemakaian</h2>
                            <div className="form-grid">
                                <label>Mulai
                                    <input
                                        type="time"
                                        min={selectedSchedule.opensAt}
                                        max={selectedSchedule.closesAt}
                                        value={selectedStartTime}
                                        disabled={!selectedSchedule.isOpen || !selectedRoom || getEffectiveRoomStatus(selectedRoom, selectedDate, bookings) !== "available"}
                                        onChange={(event) => setSelectedStartTime(event.target.value)}
                                        required
                                    />
                                </label>
                                <label>Selesai
                                    <input
                                        type="time"
                                        min={selectedSchedule.opensAt}
                                        max={selectedSchedule.closesAt}
                                        value={selectedEndTime}
                                        disabled={!selectedSchedule.isOpen || !selectedRoom || getEffectiveRoomStatus(selectedRoom, selectedDate, bookings) !== "available"}
                                        onChange={(event) => setSelectedEndTime(event.target.value)}
                                        required
                                    />
                                </label>
                            </div>
                            <p className="mt-2"><strong>Jam operasional:</strong> {ROOM_WEEKLY_SCHEDULE}</p>
                            {selectedRoom && (
                                <p className={bookingTimeError ? "text-danger" : "text-success"} role="status">
                                    {bookingTimeError || "Rentang waktu tersedia."}
                                </p>
                            )}
                        </div>

                        <label className="mt-4">
                            Tujuan Pemakaian
                            <textarea
                                className="form-control"
                                rows="3"
                                value={purpose}
                                onChange={(event) => setPurpose(event.target.value)}
                                placeholder="Contoh: Praktikum jaringan"
                                required
                            />
                        </label>

                        <div className="form-actions">
                            <button
                                className="download-button"
                                type="button"
                                onClick={downloadDraftPdf}
                                disabled={submitting}
                            >
                                Unduh PDF Draf
                            </button>
                            <button
                                className="upload-button"
                                type="submit"
                                disabled={submitting || Boolean(bookingTimeError) || !purpose.trim()}
                            >
                                {submitting ? "Menyimpan..." : "Booking Ruangan"}
                            </button>
                        </div>
                    </form>

                    <aside className="generated-form-card booking-summary">
                        <h2>{selectedRoom?.name || "Ruangan"}</h2>
                        <p>{selectedRoom?.location || "Lokasi belum ditentukan"}</p>
                        <p><strong>Status:</strong> {selectedRoom ? getRoomStatusLabel(getEffectiveRoomStatus(selectedRoom, selectedDate, bookings)) : "Pilih ruangan"}</p>
                        <p><strong>Jam operasional:</strong> {ROOM_WEEKLY_SCHEDULE}</p>
                        <hr />
                        <h3>Jadwal Booking — {selectedDate}</h3>
                        {activeBookings.length === 0 ? (
                            <p>Belum ada booking pada tanggal ini.</p>
                        ) : (
                            <div className="room-schedule-list">
                                {roomSchedules.map((room) => (
                                    <section className="room-schedule-room" key={room.id}>
                                        <h4>{room.name}</h4>
                                        {room.reservations.length === 0 ? (
                                            <p className="room-schedule-empty">Belum ada booking.</p>
                                        ) : (
                                            room.reservations.map((booking) => (
                                                <div
                                                    className={`room-schedule-entry ${booking.user_is_owner ? "own" : ""}`}
                                                    key={booking.id}
                                                >
                                                    <time>
                                                        {new Date(booking.starts_at).toLocaleTimeString("id-ID", {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                            timeZone: "Asia/Jakarta"
                                                        })}
                                                        {" - "}
                                                        {new Date(booking.ends_at).toLocaleTimeString("id-ID", {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                            timeZone: "Asia/Jakarta"
                                                        })}
                                                    </time>
                                                    <span>
                                                        <strong>{booking.user_is_owner ? "Booking Anda" : "Dipesan"}</strong>
                                                        <small>{statusLabel(booking.status)}</small>
                                                    </span>
                                                </div>
                                            ))
                                        )}
                                    </section>
                                ))}
                            </div>
                        )}
                    </aside>
                </div>
            )}
        </div>
    );
}
