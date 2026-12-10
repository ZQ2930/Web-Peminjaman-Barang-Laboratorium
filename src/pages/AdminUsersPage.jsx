import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const roles = [
    "Admin",
    "Kakprodi",
    "Standard User",
    "Dekan",
    "Dosen",
    "Assistant Lab"
];

export default function AdminUsersPage() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState(null);

    async function loadUsers() {
        setLoading(true);
        const { data, error } = await supabase
            .from("profiles")
            .select("id, email, full_name, identifier, phone, department, role, status, created_at")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Gagal memuat pengguna:", error);
            alert("Gagal memuat pengguna: " + error.message);
        } else {
            setUsers(data || []);
        }
        setLoading(false);
    }

    useEffect(() => {
        let active = true;

        supabase
            .from("profiles")
            .select("id, email, full_name, identifier, phone, department, role, status, created_at")
            .order("created_at", { ascending: false })
            .then(({ data, error }) => {
                if (!active) return;
                if (error) {
                    console.error("Gagal memuat pengguna:", error);
                    alert("Gagal memuat pengguna: " + error.message);
                } else {
                    setUsers(data || []);
                }
                setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    async function approveUser(user, role) {
        setSavingId(user.id);
        try {
            const { error } = await supabase.rpc("admin_update_user", {
                p_user_id: user.id,
                p_role: role,
                p_status: "approved"
            });
            if (error) throw error;
            await loadUsers();
        } catch (error) {
            console.error("Validasi pengguna gagal:", error);
            alert("Validasi pengguna gagal: " + error.message);
        } finally {
            setSavingId(null);
        }
    }

    async function rejectUser(user) {
        if (!window.confirm(`Tolak pendaftaran ${user.full_name || user.email}?`)) return;
        setSavingId(user.id);
        try {
            const { error } = await supabase.rpc("admin_update_user", {
                p_user_id: user.id,
                p_role: null,
                p_status: "rejected"
            });
            if (error) throw error;
            await loadUsers();
        } catch (error) {
            console.error("Penolakan pengguna gagal:", error);
            alert("Penolakan pengguna gagal: " + error.message);
        } finally {
            setSavingId(null);
        }
    }

    return (
        <div className="form-container">
            <h1>Validasi Pengguna</h1>
            <p className="form-description">
                Hanya Admin yang dapat menyetujui pendaftaran atau mengubah role pengguna.
            </p>

            {loading ? (
                <p>Memuat pengguna...</p>
            ) : (
                <div className="table-responsive generated-form-card">
                    <table className="table align-middle">
                        <thead>
                            <tr>
                                <th>Nama</th>
                                <th>Identitas</th>
                                <th>Kontak</th>
                                <th>Status</th>
                                <th>Role</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => (
                                <tr key={user.id}>
                                    <td>
                                        <strong>{user.full_name || "-"}</strong>
                                        <div>{user.email}</div>
                                        <small>{user.department || "-"}</small>
                                    </td>
                                    <td>{user.identifier || "-"}</td>
                                    <td>{user.phone || "-"}</td>
                                    <td><span className={`badge text-bg-${user.status === "approved" ? "success" : user.status === "rejected" ? "danger" : "warning"}`}>{user.status}</span></td>
                                    <td>{user.role || "-"}</td>
                                    <td>
                                        {user.status !== "unregistered" && (
                                            <div className="d-flex flex-wrap gap-2">
                                                <select
                                                    className="form-select form-select-sm"
                                                    defaultValue={roles.includes(user.role) ? user.role : ""}
                                                    id={`role-${user.id}`}
                                                >
                                                    <option value="" disabled>Pilih role</option>
                                                    {roles.map((role) => (
                                                        <option value={role} key={role}>{role}</option>
                                                    ))}
                                                </select>
                                                <button
                                                    className="btn-matana-primary px-3 py-2"
                                                    type="button"
                                                    disabled={savingId === user.id}
                                                    onClick={() => {
                                                        const role = document.getElementById(`role-${user.id}`).value;
                                                        if (!role) {
                                                            alert("Pilih role terlebih dahulu.");
                                                            return;
                                                        }
                                                        approveUser(user, role);
                                                    }}
                                                >
                                                    {savingId === user.id
                                                        ? "Menyimpan..."
                                                        : user.status === "approved"
                                                            ? "Simpan role"
                                                            : user.status === "rejected"
                                                                ? "Validasi kembali"
                                                                : "Validasi"}
                                                </button>
                                                {user.status === "pending" && (
                                                    <button
                                                        className="btn btn-outline-danger btn-sm"
                                                        type="button"
                                                        disabled={savingId === user.id}
                                                        onClick={() => rejectUser(user)}
                                                    >
                                                        Tolak
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
