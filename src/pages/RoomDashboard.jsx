import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import {
    getEffectiveRoomStatus,
    getJakartaToday,
    getRoomStatusLabel,
    ROOM_WEEKLY_SCHEDULE
} from "../utils/roomSchedule";

export default function RoomDashboard() {
    const [rooms, setRooms] = useState([]);
    const [roomBookings, setRoomBookings] = useState([]);
    const [equipment, setEquipment] = useState([]);
    const [loadingResources, setLoadingResources] = useState(true);

    useEffect(() => {
        let active = true;
        async function loadResources() {
            const [roomsResult, equipmentResult, bookingsResult] = await Promise.all([
                supabase.from("lab_rooms").select("id, name, location, status").order("name"),
                supabase.rpc("get_available_equipment"),
                supabase.rpc("get_room_availability", { p_date: getJakartaToday() })
            ]);
            if (!active) return;
            if (roomsResult.error) console.error("Gagal memuat ruangan:", roomsResult.error);
            else setRooms(roomsResult.data || []);
            if (equipmentResult.error) console.error("Gagal memuat peralatan:", equipmentResult.error);
            else setEquipment(equipmentResult.data || []);
            if (bookingsResult.error) console.error("Gagal memuat jadwal ruangan:", bookingsResult.error);
            else setRoomBookings(bookingsResult.data || []);
            setLoadingResources(false);
        }

        loadResources();
        const channel = supabase
            .channel("dashboard-inventory-live")
            .on("postgres_changes", { event: "*", schema: "public", table: "lab_rooms" }, loadResources)
            .on("postgres_changes", { event: "*", schema: "public", table: "lab_equipment" }, loadResources)
            .on("postgres_changes", { event: "*", schema: "public", table: "equipment_loans" }, loadResources)
            .on("postgres_changes", { event: "*", schema: "public", table: "room_reservations" }, loadResources)
            .subscribe();
        const refreshTimer = window.setInterval(loadResources, 30000);

        return () => {
            active = false;
            window.clearInterval(refreshTimer);
            supabase.removeChannel(channel);
        };
    }, []);

    const borrowingGuidelines = [
        {
            title: "1. Ajukan Peminjaman",
            text: "Isi formulir peminjaman dengan nama, identitas, nomor telepon, tanggal pemakaian, serta daftar barang dan jumlahnya."
        },
        {
            title: "2. Periksa Stok dan Jadwal",
            text: "Pastikan barang tersedia atau pilih jam ruangan yang masih kosong sebelum mengirim permintaan."
        },
        {
            title: "3. Kirim Formulir",
            text: "Jelaskan tujuan penggunaan dan kirim permintaan. Pantau statusnya pada menu Permintaan Saya."
        },
        {
            title: "4. Jaga dan Gunakan Barang",
            text: "Gunakan barang sesuai petunjuk laboratorium, hindari kerusakan atau kehilangan, dan jangan meminjamkan barang kepada pihak lain."
        },
        {
            title: "5. Lakukan Pengembalian",
            text: "Kembalikan seluruh barang sesuai jadwal dan isi formulir pengembalian beserta foto bukti kondisi barang."
        },
        {
            title: "6. Lapor Kerusakan",
            text: "Laporkan kerusakan atau kehilangan secepatnya kepada laboran beserta keterangan yang diperlukan."
        }
    ];

    return (
        <div className="home-container">
            <section className="hero">
                <h1>
                    Sistem Peminjaman Barang Laboratorium
                </h1>
                <p>
                    Ikuti panduan peminjaman dan pengembalian agar proses penggunaan
                    peralatan laboratorium tetap aman, tercatat, dan tepat waktu.
                </p>
            </section>

            <section className="intro">
                <h2>Panduan Peminjaman Barang</h2>
                <p>
                    Panduan berikut wajib diikuti oleh mahasiswa, dosen, dan pengguna
                    laboratorium sebelum, selama, dan sesudah peminjaman barang.
                </p>
            </section>

            <section className="features">
                <h2>Ketersediaan Ruangan</h2>
                {loadingResources ? <p>Memuat ruangan...</p> : (
                    <div className="feature-container">
                        {rooms.map((room) => (
                            <article className="feature-card" key={room.id}>
                                <h3>{room.name}</h3>
                                <p>{room.location}</p>
                                <p><strong>Jam operasional:</strong> {ROOM_WEEKLY_SCHEDULE}</p>
                                <p><strong>Status:</strong> {getRoomStatusLabel(getEffectiveRoomStatus(room, getJakartaToday(), roomBookings))}</p>
                            </article>
                        ))}
                    </div>
                )}
                <Link to="/RoomBooking" className="btn-matana-primary px-4 py-3 text-decoration-none d-inline-block mt-4">
                    Lihat Jadwal & Booking Ruangan
                </Link>
            </section>

            <section className="features">
                <h2>Stok Peralatan Laboratorium</h2>
                {loadingResources ? <p>Memuat stok peralatan...</p> : (
                    <div className="feature-container">
                        {equipment.map((item) => (
                            <article className="feature-card" key={item.id}>
                                <h3>{item.name}</h3>
                                <p>{item.category || "Peralatan Laboratorium"}</p>
                                <p><strong>Stok:</strong> {item.total_stock}</p>
                                <p><strong>Tersedia:</strong> {item.available_stock}</p>
                            </article>
                        ))}
                    </div>
                )}
                <Link to="/FormPinjamKembali" className="btn-matana-primary px-4 py-3 text-decoration-none d-inline-block mt-4">
                    Ajukan Peminjaman Peralatan
                </Link>
            </section>

            <section className="features">
                <h2>Langkah-Langkah Peminjaman</h2>
                <div className="feature-container">
                    {borrowingGuidelines.map((guideline) => (
                        <article className="feature-card" key={guideline.title}>
                            <h3>{guideline.title}</h3>
                            <p>{guideline.text}</p>
                        </article>
                    ))}
                </div>
                <Link to="/FormPinjamKembali" className="btn-matana-primary px-4 py-3 text-decoration-none d-inline-block mt-4">
                    Isi Formulir Sekarang
                </Link>
            </section>

            <section className="intro">
                <h2>Aturan Penting</h2>
                <p>
                    Peminjaman hanya dapat dilakukan untuk keperluan akademik atau
                    kegiatan laboratorium yang telah disetujui. Pengembalian harus
                    dilakukan pada tanggal yang telah ditentukan dengan kondisi barang
                    yang utuh dan dapat digunakan kembali.
                </p>
            </section>
        </div>
    );
}
