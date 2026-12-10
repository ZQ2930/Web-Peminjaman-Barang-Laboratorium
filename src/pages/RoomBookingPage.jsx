import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const timeSlots = [
    ["08:00", "09:00"],
    ["09:00", "10:00"],
    ["10:00", "11:00"],
    ["11:00", "12:00"],
    ["12:00", "13:00"],
    ["13:00", "14:00"],
    ["14:00", "15:00"],
    ["15:00", "16:00"],
    ["16:00", "17:00"],
    ["17:00", "18:00"]
];

function statusLabel(status) {
    if (status === "waiting_assistant") return "Menunggu Asisten Lab";
    if (status === "waiting_kakprodi") return "Menunggu Kakprodi";
    if (status === "approved") return "Disetujui";
    return status;
}

function todayForInput() {
    const date = new Date();
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export default function RoomBookingPage() {
    const [rooms, setRooms] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [selectedRoomId, setSelectedRoomId] = useState("");
    const [selectedDate, setSelectedDate] = useState(todayForInput());
    const [selectedSlot, setSelectedSlot] = useState("");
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

        supabase
            .from("lab_rooms")
            .select("id, name, location, status, opens_at, closes_at")
            .in("name", ["P204 Network Lab", "Mobile Lab"])
            .order("name")
            .then(({ data, error }) => {
                if (!active) return;
                if (error) {
                    console.error("Gagal memuat ruangan:", error);
                } else {
                    setRooms(data || []);
                    if (data?.length) setSelectedRoomId(String(data[0].id));
                }
                setLoading(false);
            });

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

    function bookingForSlot(roomId, startTime, endTime) {
        const slotStart = new Date(`${selectedDate}T${startTime}:00`);
        const slotEnd = new Date(`${selectedDate}T${endTime}:00`);
        return bookings.find((booking) => {
            if (String(booking.room_id) !== String(roomId) || ["rejected", "completed"].includes(booking.status)) return false;
            const bookingStart = new Date(booking.starts_at);
            const bookingEnd = new Date(booking.ends_at);
            return bookingStart < slotEnd && bookingEnd > slotStart;
        });
    }

    function isPastSlot(startTime) {
        return new Date(`${selectedDate}T${startTime}:00`).getTime() <= currentTime;
    }

    function isOutsideOperatingHours(startTime, endTime) {
        if (!selectedRoom) return true;
        const opening = selectedRoom.opens_at?.slice(0, 5) || "08:00";
        const closing = selectedRoom.closes_at?.slice(0, 5) || "18:00";
        return startTime < opening || endTime > closing;
    }

    async function handleBooking(event) {
        event.preventDefault();
        if (!selectedRoomId || !selectedSlot || !purpose.trim()) {
            alert("Pilih ruangan, waktu, dan isi tujuan pemakaian.");
            return;
        }

        const [startTime, endTime] = selectedSlot.split("-");
        const startsAt = new Date(`${selectedDate}T${startTime}:00`).toISOString();
        const endsAt = new Date(`${selectedDate}T${endTime}:00`).toISOString();
        setSubmitting(true);

        try {
            const { error } = await supabase.rpc("create_lab_request", {
                p_request_type: "room_booking",
                p_room_id: Number(selectedRoomId),
                p_requested_for: selectedDate,
                p_starts_at: startsAt,
                p_ends_at: endsAt,
                p_purpose: purpose.trim(),
                p_items: [],
                p_photo_paths: []
            });
            if (error) throw error;
            setPurpose("");
            setSelectedSlot("");
            await loadBookings();
            alert("Permintaan booking dikirim dan menunggu review Asisten Lab.");
        } catch (error) {
            console.error("Booking ruangan gagal:", error);
            alert("Booking gagal: " + error.message);
            await loadBookings();
        } finally {
            setSubmitting(false);
        }
    }

    async function cancelBooking(bookingId) {
        if (!window.confirm("Batalkan booking ruangan ini?")) return;
        const { error } = await supabase.rpc("cancel_lab_request", { p_request_id: bookingId });
        if (error) {
            alert("Gagal membatalkan booking: " + error.message);
        } else {
            await loadBookings();
        }
    }

    const ownBookings = bookings.filter((booking) => booking.user_is_owner);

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
                                    min={todayForInput()}
                                    value={selectedDate}
                                    onChange={(event) => {
                                        selectedDateRef.current = event.target.value;
                                        setSelectedDate(event.target.value);
                                        setSelectedSlot("");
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
                                        {rooms.map((room) => (
                                            <label
                                                className={`room-choice ${String(room.id) === String(selectedRoomId) ? "selected" : ""}`}
                                                key={room.id}
                                            >
                                                <input
                                                    type="radio"
                                                    name="labRoom"
                                                    value={room.id}
                                                    checked={String(room.id) === String(selectedRoomId)}
                                                    onChange={() => {
                                                        setSelectedRoomId(String(room.id));
                                                        setSelectedSlot("");
                                                    }}
                                                    required
                                                />
                                                <span>
                                                    <strong>{room.name}</strong>
                                                    <small>{room.location || "Lokasi belum ditentukan"}</small>
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </fieldset>
                        </div>

                        <div className="items-section">
                            <h2>Pilih Jam</h2>
                            <div className="time-slot-grid">
                                {timeSlots.map(([startTime, endTime]) => {
                                    const booking = bookingForSlot(selectedRoomId, startTime, endTime);
                                    const past = isPastSlot(startTime);
                                    const outsideHours = isOutsideOperatingHours(startTime, endTime);
                                    const disabled = Boolean(booking) || past || outsideHours;
                                    const slotValue = `${startTime}-${endTime}`;
                                    return (
                                        <button
                                            type="button"
                                            className={`time-slot ${selectedSlot === slotValue ? "active" : ""}`}
                                            key={slotValue}
                                            disabled={disabled}
                                            onClick={() => setSelectedSlot(slotValue)}
                                        >
                                            <strong>{startTime} - {endTime}</strong>
                                            <span>{outsideHours ? "Di luar jam operasional" : past ? "Lewat" : booking ? statusLabel(booking.status) : "Tersedia"}</span>
                                        </button>
                                    );
                                })}
                            </div>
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

                        <button className="download-button mt-4" type="submit" disabled={submitting || !selectedSlot}>
                            {submitting ? "Menyimpan..." : "Booking Ruangan"}
                        </button>
                    </form>

                    <aside className="generated-form-card booking-summary">
                        <h2>{selectedRoom?.name || "Ruangan"}</h2>
                        <p>{selectedRoom?.location || "Lokasi belum ditentukan"}</p>
                        <p><strong>Jam operasional:</strong> {selectedRoom?.opens_at?.slice(0, 5) || "08:00"} - {selectedRoom?.closes_at?.slice(0, 5) || "18:00"}</p>
                        <hr />
                        <h3>Booking Anda</h3>
                        {ownBookings.length === 0 ? (
                            <p>Belum ada booking pada tanggal ini.</p>
                        ) : (
                            ownBookings.map((booking) => (
                                <div className="own-booking" key={booking.id}>
                                    <strong>
                                        {new Date(booking.starts_at).toLocaleTimeString("id-ID", {
                                            hour: "2-digit",
                                            minute: "2-digit"
                                        })}
                                        {" - "}
                                        {new Date(booking.ends_at).toLocaleTimeString("id-ID", {
                                            hour: "2-digit",
                                            minute: "2-digit"
                                        })}
                                    </strong>
                                    <p>{booking.purpose || "-"}</p>
                                    <button
                                        type="button"
                                        className="btn btn-outline-danger btn-sm"
                                        onClick={() => cancelBooking(booking.id)}
                                    >
                                        Batalkan
                                    </button>
                                </div>
                            ))
                        )}
                    </aside>
                </div>
            )}
        </div>
    );
}
