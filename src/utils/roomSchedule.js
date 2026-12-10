export const ROOM_WEEKLY_SCHEDULE =
    "Senin, Selasa, Kamis, Jumat: 16:30 - 18:30; Rabu: 09:00 - 18:30; Sabtu dan Minggu: Tutup";

export const ROOM_STATUS_OPTIONS = [
    { value: "available", label: "Available" },
    { value: "closed", label: "Closed" },
    { value: "fully_booked", label: "Fully booked" },
    { value: "under_renovation", label: "Under Renovation" }
];

export function getRoomOperatingHours(date) {
    if (!date) return { isOpen: false, dayLabel: "" };

    const dateInJakarta = new Date(`${date}T12:00:00+07:00`);
    if (Number.isNaN(dateInJakarta.getTime())) return { isOpen: false, dayLabel: "" };

    const day = dateInJakarta.getUTCDay();
    if (day === 3) {
        return { isOpen: true, dayLabel: "Rabu", opensAt: "09:00", closesAt: "18:30" };
    }
    if ([1, 2, 4, 5].includes(day)) {
        const dayLabels = { 1: "Senin", 2: "Selasa", 4: "Kamis", 5: "Jumat" };
        return { isOpen: true, dayLabel: dayLabels[day], opensAt: "16:30", closesAt: "18:30" };
    }

    return { isOpen: false, dayLabel: day === 6 ? "Sabtu" : "Minggu" };
}

export function isRoomFullyBooked(roomId, date, bookings) {
    const schedule = getRoomOperatingHours(date);
    if (!schedule.isOpen) return false;

    const opensAt = getJakartaDateTime(date, schedule.opensAt).getTime();
    const closesAt = getJakartaDateTime(date, schedule.closesAt).getTime();
    const intervals = bookings
        .filter((booking) => (
            String(booking.room_id) === String(roomId)
            && ["waiting_assistant", "waiting_kakprodi", "approved"].includes(booking.status)
        ))
        .map((booking) => ({
            start: new Date(booking.starts_at).getTime(),
            end: new Date(booking.ends_at).getTime()
        }))
        .filter((booking) => (
            Number.isFinite(booking.start)
            && Number.isFinite(booking.end)
            && booking.end > opensAt
            && booking.start < closesAt
        ))
        .sort((left, right) => left.start - right.start);

    let bookedUntil = opensAt;
    for (const interval of intervals) {
        if (interval.start > bookedUntil) return false;
        bookedUntil = Math.max(bookedUntil, interval.end);
        if (bookedUntil >= closesAt) return true;
    }

    return false;
}

export function getJakartaDateTime(date, time) {
    return new Date(`${date}T${time}:00+07:00`);
}

export function getEffectiveRoomStatus(room, date, bookings) {
    if (room.status !== "available") return room.status;
    if (!getRoomOperatingHours(date).isOpen) return "closed";
    return isRoomFullyBooked(room.id, date, bookings) ? "fully_booked" : "available";
}

export function getJakartaToday() {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const part = (type) => parts.find((value) => value.type === type)?.value;
    return `${part("year")}-${part("month")}-${part("day")}`;
}

export function getRoomStatusLabel(status) {
    return ROOM_STATUS_OPTIONS.find((option) => option.value === status)?.label || status;
}
