import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function EquipmentRequestsPage() {
    const [mode, setMode] = useState("borrow_equipment");
    const [inventory, setInventory] = useState([]);
    const [loans, setLoans] = useState([]);
    const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [purpose, setPurpose] = useState("");
    const [items, setItems] = useState([{ equipment_id: "", quantity: 1 }]);
    const [selectedLoans, setSelectedLoans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let active = true;
        Promise.all([
            supabase.rpc("get_available_equipment"),
            supabase.from("equipment_loans").select("id, user_id, equipment_id, quantity, borrowed_at").eq("status", "borrowed")
        ]).then(([inventoryResult, loansResult]) => {
            if (!active) return;
            if (inventoryResult.error) {
                console.error("Gagal memuat stok:", inventoryResult.error);
                alert("Gagal memuat stok: " + inventoryResult.error.message);
            } else {
                setInventory(inventoryResult.data || []);
            }
            if (loansResult.error) {
                console.error("Gagal memuat peminjaman aktif:", loansResult.error);
            } else {
                setLoans(loansResult.data || []);
            }
            setLoading(false);
        });
        return () => { active = false; };
    }, []);

    function updateItem(index, field, value) {
        setItems((current) => current.map((item, itemIndex) =>
            itemIndex === index ? { ...item, [field]: value } : item
        ));
    }

    async function submitRequest(event) {
        event.preventDefault();
        const requestItems = mode === "borrow_equipment"
            ? items.map((item) => ({
                equipment_id: Number(item.equipment_id),
                name: inventory.find((equipment) => String(equipment.id) === String(item.equipment_id))?.name,
                quantity: Number(item.quantity)
            }))
            : selectedLoans.map((loanId) => {
                const loan = loans.find((entry) => String(entry.id) === String(loanId));
                const equipment = inventory.find((entry) => entry.id === loan?.equipment_id);
                return {
                    loan_id: Number(loanId),
                    equipment_id: loan?.equipment_id,
                    name: equipment?.name,
                    quantity: loan?.quantity
                };
            });

        if (!purpose.trim() || !requestItems.length || requestItems.some((item) => !item.equipment_id || item.quantity < 1)) {
            alert("Lengkapi tujuan dan pilih peralatan yang valid.");
            return;
        }

        setSubmitting(true);
        try {
            const { error } = await supabase.rpc("create_lab_request", {
                p_request_type: mode,
                p_room_id: null,
                p_requested_for: date,
                p_starts_at: null,
                p_ends_at: null,
                p_purpose: purpose.trim(),
                p_items: requestItems
            });
            if (error) throw error;
            setPurpose("");
            setSelectedLoans([]);
            setItems([{ equipment_id: "", quantity: 1 }]);
            alert("Permintaan dikirim. Status awal: Menunggu Asisten Lab.");
            const { data } = await supabase.rpc("get_available_equipment");
            if (data) setInventory(data);
        } catch (error) {
            console.error("Gagal mengirim permintaan:", error);
            alert("Permintaan gagal: " + error.message);
        } finally {
            setSubmitting(false);
        }
    }

    const equipmentById = Object.fromEntries(inventory.map((entry) => [entry.id, entry]));

    return (
        <div className="form-container">
            <h1>Permintaan Peminjaman / Pengembalian</h1>
            <p className="form-description">Permintaan diperiksa Asisten Lab terlebih dahulu, lalu diteruskan ke Kakprodi.</p>
            <div className="form-type-toggle justify-content-center">
                <button className={mode === "borrow_equipment" ? "active" : ""} type="button" onClick={() => setMode("borrow_equipment")}>Pinjam Peralatan</button>
                <button className={mode === "return_equipment" ? "active" : ""} type="button" onClick={() => setMode("return_equipment")}>Kembalikan Peralatan</button>
            </div>
            {loading ? <p>Memuat stok peralatan...</p> : (
                <form className="generated-form-card request-form" onSubmit={submitRequest}>
                    <label>Tanggal
                        <input type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} required />
                    </label>

                    {mode === "borrow_equipment" ? (
                        <div className="items-section">
                            <h2>Pilih Peralatan</h2>
                            {items.map((item, index) => {
                                const selectedEquipment = equipmentById[item.equipment_id];
                                return (
                                    <div className="item-row equipment-request-row" key={index}>
                                        <label>Peralatan
                                            <select className="form-select" value={item.equipment_id} onChange={(event) => updateItem(index, "equipment_id", event.target.value)} required>
                                                <option value="">Pilih peralatan</option>
                                                {inventory.filter((equipment) => equipment.status === "available" && equipment.available_stock > 0).map((equipment) => (
                                                    <option value={equipment.id} key={equipment.id}>{equipment.name} — tersedia {equipment.available_stock}</option>
                                                ))}
                                            </select>
                                        </label>
                                        <label>Jumlah
                                            <input type="number" min="1" max={selectedEquipment?.available_stock || 1} value={item.quantity} onChange={(event) => updateItem(index, "quantity", event.target.value)} required />
                                        </label>
                                        {items.length > 1 && <button className="remove-item" type="button" onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Hapus</button>}
                                    </div>
                                );
                            })}
                            <button className="add-item" type="button" onClick={() => setItems((current) => [...current, { equipment_id: "", quantity: 1 }])}>+ Tambah Barang</button>
                            <div className="inventory-stock-list">
                                {inventory.map((equipment) => (
                                    <div className="inventory-stock" key={equipment.id}>
                                        <strong>{equipment.name}</strong>
                                        <span>Stok {equipment.total_stock} · dipinjam {equipment.borrowed_stock} · tersedia {equipment.available_stock}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="items-section">
                            <h2>Pilih Peminjaman Aktif</h2>
                            {loans.length === 0 ? <p>Tidak ada peralatan aktif untuk dikembalikan.</p> : loans.map((loan) => (
                                <label className="loan-select-row" key={loan.id}>
                                    <input
                                        type="checkbox"
                                        checked={selectedLoans.includes(String(loan.id))}
                                        onChange={(event) => setSelectedLoans((current) => event.target.checked
                                            ? [...current, String(loan.id)]
                                            : current.filter((id) => id !== String(loan.id)))}
                                    />
                                    {equipmentById[loan.equipment_id]?.name || "Peralatan"} — {loan.quantity} unit
                                </label>
                            ))}
                        </div>
                    )}

                    <label className="mt-4">Tujuan / Catatan
                        <textarea className="form-control" rows="3" value={purpose} onChange={(event) => setPurpose(event.target.value)} required />
                    </label>
                    <button className="download-button mt-4" disabled={submitting}>
                        {submitting ? "Mengirim..." : "Kirim Permintaan"}
                    </button>
                </form>
            )}
        </div>
    );
}
