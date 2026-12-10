import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import {
    getRoomStatusLabel,
    ROOM_STATUS_OPTIONS,
    ROOM_WEEKLY_SCHEDULE
} from "../utils/roomSchedule";

const emptyEquipment = { name: "", category: "", quantity: 1, status: "available", description: "" };
const emptyRoom = { name: "", location: "", status: "available" };
const emptyGuideline = { title: "", content: "" };

export default function ResourceManagementPage() {
    const [tab, setTab] = useState("equipment");
    const [equipment, setEquipment] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [guidelines, setGuidelines] = useState([]);
    const [equipmentForm, setEquipmentForm] = useState(emptyEquipment);
    const [roomForm, setRoomForm] = useState(emptyRoom);
    const [guidelineForm, setGuidelineForm] = useState(emptyGuideline);
    const [editing, setEditing] = useState(null);
    const [loading, setLoading] = useState(true);

    async function refresh() {
        const results = await Promise.all([
            supabase.from("lab_equipment").select("*").order("name"),
            supabase.from("lab_rooms").select("*").order("name"),
            supabase.from("lab_guidelines").select("*").order("created_at", { ascending: false })
        ]);
        const failed = results.find((result) => result.error);
        if (failed) {
            console.error("Gagal memuat data pengelolaan:", failed.error);
            alert("Gagal memuat data: " + failed.error.message);
        } else {
            setEquipment(results[0].data || []);
            setRooms(results[1].data || []);
            setGuidelines(results[2].data || []);
        }
        setLoading(false);
    }

    useEffect(() => {
        let active = true;
        Promise.all([
            supabase.from("lab_equipment").select("*").order("name"),
            supabase.from("lab_rooms").select("*").order("name"),
            supabase.from("lab_guidelines").select("*").order("created_at", { ascending: false })
        ]).then((results) => {
            if (!active) return;
            const failed = results.find((result) => result.error);
            if (failed) {
                console.error("Gagal memuat data pengelolaan:", failed.error);
                alert("Gagal memuat data: " + failed.error.message);
            } else {
                setEquipment(results[0].data || []);
                setRooms(results[1].data || []);
                setGuidelines(results[2].data || []);
            }
            setLoading(false);
        });
        return () => { active = false; };
    }, []);

    function startEdit(kind, record) {
        setEditing({ kind, id: record.id });
        if (kind === "equipment") setEquipmentForm(record);
        if (kind === "room") {
            setRoomForm({
                name: record.name,
                location: record.location || "",
                status: record.status
            });
        }
        if (kind === "guideline") setGuidelineForm(record);
    }

    function cancelEdit() {
        setEditing(null);
        setEquipmentForm(emptyEquipment);
        setRoomForm(emptyRoom);
        setGuidelineForm(emptyGuideline);
    }

    async function saveRecord(kind, event) {
        event.preventDefault();
        const form = kind === "equipment" ? equipmentForm : kind === "room" ? roomForm : guidelineForm;
        const table = kind === "equipment" ? "lab_equipment" : kind === "room" ? "lab_rooms" : "lab_guidelines";
        const values = { ...form };
        if (kind === "equipment") values.quantity = Number(values.quantity);
        const query = editing?.kind === kind
            ? supabase.from(table).update(values).eq("id", editing.id)
            : supabase.from(table).insert(values);
        const { error } = await query;
        if (error) {
            alert("Gagal menyimpan: " + error.message);
            return;
        }
        cancelEdit();
        await refresh();
    }

    async function deleteRecord(kind, record) {
        if (!window.confirm(`Hapus "${record.name || record.title}"?`)) return;
        const table = kind === "equipment" ? "lab_equipment" : kind === "room" ? "lab_rooms" : "lab_guidelines";
        const { error } = await supabase.from(table).delete().eq("id", record.id);
        if (error) {
            alert("Gagal menghapus: " + error.message);
        } else {
            await refresh();
        }
    }

    return (
        <div className="form-container">
            <h1>Kelola Laboratorium</h1>
            <p className="form-description">Admin dan Asisten Lab dapat mengelola inventaris, ruangan, dan panduan.</p>
            <div className="form-type-toggle justify-content-center">
                {["equipment", "rooms", "guidelines"].map((value) => (
                    <button className={tab === value ? "active" : ""} onClick={() => { setTab(value); cancelEdit(); }} key={value}>
                        {value === "equipment" ? "Peralatan" : value === "rooms" ? "Ruangan" : "Panduan"}
                    </button>
                ))}
            </div>

            {loading ? <p>Memuat data...</p> : (
                <div className="resource-management">
                    {tab === "equipment" && (
                        <>
                            <form className="generated-form-card resource-form" onSubmit={(event) => saveRecord("equipment", event)}>
                                <h2>{editing?.kind === "equipment" ? "Ubah Peralatan" : "Tambah Peralatan"}</h2>
                                <div className="form-grid">
                                    <label>Nama<input value={equipmentForm.name} onChange={(event) => setEquipmentForm({ ...equipmentForm, name: event.target.value })} required /></label>
                                    <label>Kategori<input value={equipmentForm.category || ""} onChange={(event) => setEquipmentForm({ ...equipmentForm, category: event.target.value })} /></label>
                                    <label>Jumlah Stok<input type="number" min="0" value={equipmentForm.quantity} onChange={(event) => setEquipmentForm({ ...equipmentForm, quantity: event.target.value })} required /></label>
                                    <label>Status<select className="form-select" value={equipmentForm.status} onChange={(event) => setEquipmentForm({ ...equipmentForm, status: event.target.value })}><option value="available">Tersedia</option><option value="unavailable">Tidak tersedia</option></select></label>
                                </div>
                                <label className="mt-3">Deskripsi<textarea className="form-control" value={equipmentForm.description || ""} onChange={(event) => setEquipmentForm({ ...equipmentForm, description: event.target.value })} /></label>
                                <div className="d-flex gap-2 mt-3"><button className="btn-matana-primary px-4 py-2">Simpan</button>{editing?.kind === "equipment" && <button type="button" className="btn btn-secondary" onClick={cancelEdit}>Batal</button>}</div>
                            </form>
                            <div className="generated-form-card table-responsive"><table className="table align-middle"><thead><tr><th>Peralatan</th><th>Kategori</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
                                {equipment.map((record) => <tr key={record.id}><td>{record.name}</td><td>{record.category || "-"}</td><td>{record.quantity}</td><td>{record.status}</td><td><button className="btn btn-sm btn-outline-primary me-2" onClick={() => startEdit("equipment", record)}>Ubah</button><button className="btn btn-sm btn-outline-danger" onClick={() => deleteRecord("equipment", record)}>Hapus</button></td></tr>)}
                            </tbody></table></div>
                        </>
                    )}
                    {tab === "rooms" && (
                        <>
                            <form className="generated-form-card resource-form" onSubmit={(event) => saveRecord("room", event)}>
                                <h2>{editing?.kind === "room" ? "Ubah Ruangan" : "Tambah Ruangan"}</h2>
                                <div className="form-grid">
                                    <label>Nama<input value={roomForm.name} onChange={(event) => setRoomForm({ ...roomForm, name: event.target.value })} required /></label>
                                    <label>Lokasi<input value={roomForm.location || ""} onChange={(event) => setRoomForm({ ...roomForm, location: event.target.value })} /></label>
                                    <label>Status
                                        <select
                                            className="form-select"
                                            value={roomForm.status}
                                            onChange={(event) => setRoomForm({ ...roomForm, status: event.target.value })}
                                        >
                                            {ROOM_STATUS_OPTIONS.map((option) => (
                                                <option value={option.value} key={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                    </label>
                                </div>
                                <div className="d-flex gap-2 mt-3"><button className="btn-matana-primary px-4 py-2">Simpan</button>{editing?.kind === "room" && <button type="button" className="btn btn-secondary" onClick={cancelEdit}>Batal</button>}</div>
                            </form>
                            <p className="form-description"><strong>Jam operasional setiap ruangan:</strong> {ROOM_WEEKLY_SCHEDULE}</p>
                            <div className="generated-form-card table-responsive"><table className="table align-middle"><thead><tr><th>Ruangan</th><th>Lokasi</th><th>Jam Operasional</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
                                {rooms.map((record) => <tr key={record.id}><td>{record.name}</td><td>{record.location || "-"}</td><td>{ROOM_WEEKLY_SCHEDULE}</td><td>{getRoomStatusLabel(record.status)}</td><td><button className="btn btn-sm btn-outline-primary me-2" onClick={() => startEdit("room", record)}>Ubah</button><button className="btn btn-sm btn-outline-danger" onClick={() => deleteRecord("room", record)}>Hapus</button></td></tr>)}
                            </tbody></table></div>
                        </>
                    )}
                    {tab === "guidelines" && (
                        <>
                            <form className="generated-form-card resource-form" onSubmit={(event) => saveRecord("guideline", event)}>
                                <h2>{editing?.kind === "guideline" ? "Ubah Panduan" : "Tambah Panduan"}</h2>
                                <label>Judul<input value={guidelineForm.title} onChange={(event) => setGuidelineForm({ ...guidelineForm, title: event.target.value })} required /></label>
                                <label className="mt-3">Isi Panduan<textarea className="form-control" rows="5" value={guidelineForm.content} onChange={(event) => setGuidelineForm({ ...guidelineForm, content: event.target.value })} required /></label>
                                <div className="d-flex gap-2 mt-3"><button className="btn-matana-primary px-4 py-2">Simpan</button>{editing?.kind === "guideline" && <button type="button" className="btn btn-secondary" onClick={cancelEdit}>Batal</button>}</div>
                            </form>
                            <div className="generated-form-card"><table className="table align-middle"><thead><tr><th>Panduan</th><th>Aksi</th></tr></thead><tbody>
                                {guidelines.map((record) => <tr key={record.id}><td><strong>{record.title}</strong><p>{record.content}</p></td><td><button className="btn btn-sm btn-outline-primary me-2" onClick={() => startEdit("guideline", record)}>Ubah</button><button className="btn btn-sm btn-outline-danger" onClick={() => deleteRecord("guideline", record)}>Hapus</button></td></tr>)}
                            </tbody></table></div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
