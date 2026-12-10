import { jsPDF } from "jspdf";

const requestTitles = {
    borrow_equipment: "FORMULIR PEMINJAMAN PERALATAN",
    return_equipment: "FORMULIR PENGEMBALIAN PERALATAN",
    room_booking: "FORMULIR PEMINJAMAN RUANGAN",
    damage_report: "FORMULIR LAPORAN KERUSAKAN / PENGGANTIAN"
};

const requestFileNames = {
    borrow_equipment: "Peminjaman_Peralatan",
    return_equipment: "Pengembalian_Peralatan",
    room_booking: "Booking_Ruangan",
    damage_report: "Laporan_Kerusakan"
};

function readAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
}

export async function generateRequestPdf(type, data, photos = []) {
    const title = requestTitles[type];
    if (!title) throw new Error("Jenis permintaan PDF tidak dikenal.");

    const doc = new jsPDF("p", "mm", "a4");
    const items = Array.isArray(data.items) ? data.items : [];
    let y = 22;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(doc.splitTextToSize(title, 170), 105, y, { align: "center" });
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    const fields = [
        ["Status", data.status || "Draf"],
        ["Nama", data.full_name || data.name || "-"],
        ["Email", data.email || "-"],
        ["NIM / NIDN / NIP", data.identifier || "-"],
        ["No. HP", data.phone || "-"],
        ["Program Studi / Bagian", data.department || "-"],
        ["Tanggal pengajuan", data.requested_for || data.date || new Date().toLocaleDateString("id-ID")]
    ];

    if (type === "room_booking") {
        fields.push(
            ["Ruangan", data.room_name || "-"],
            ["Lokasi", data.room_location || "-"],
            ["Waktu", data.time || "-"]
        );
    }

    if (type === "damage_report") {
        fields.push(
            ["Barang", data.equipment_name || "-"],
            ["ID Peminjaman", data.loan_id || "-"],
            ["Jumlah", data.quantity || "-"]
        );
    }

    function addField(label, value) {
        const labelLines = doc.splitTextToSize(`${label}:`, 48);
        const valueLines = doc.splitTextToSize(String(value || "-"), 112);
        const lineCount = Math.max(labelLines.length, valueLines.length);
        const height = lineCount * 5 + 3;
        if (y + height > 275) {
            doc.addPage();
            y = 20;
        }
        doc.setFont("helvetica", "bold");
        doc.text(labelLines, 20, y);
        doc.setFont("helvetica", "normal");
        doc.text(valueLines, 72, y);
        y += height;
    }

    for (const [label, value] of fields) addField(label, value);

    if (type === "damage_report") {
        addField("Deskripsi kerusakan", data.description);
        addField("Rencana penggantian / keterangan", data.replacement_details);
    } else {
        addField("Tujuan / catatan", data.purpose);
    }

    if (items.length) {
        y += 3;
        addField("Daftar barang", "");
        items.forEach((item, index) => {
            addField(`${index + 1}. ${item.name || `Barang ${index + 1}`}`, `${item.quantity || 1} unit`);
        });
    }

    if (photos.length) {
        doc.addPage();
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("FOTO BUKTI / PENDUKUNG", 105, 18, { align: "center" });

        for (let index = 0; index < photos.length; index += 1) {
            if (index > 0 && index % 4 === 0) {
                doc.addPage();
                doc.setFont("helvetica", "bold");
                doc.setFontSize(12);
                doc.text("FOTO BUKTI / PENDUKUNG", 105, 18, { align: "center" });
            }
            const slot = index % 4;
            const x = slot % 2 === 0 ? 20 : 108;
            const imageY = 28 + Math.floor(slot / 2) * 125;
            const dataUrl = await readAsDataUrl(photos[index]);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.text(`Foto ${index + 1}`, x, imageY);
            doc.addImage(dataUrl, "JPEG", x, imageY + 4, 78, 105, undefined, "FAST");
        }
    }

    doc.setProperties({
        title,
        subject: "Permintaan SIM-LAB Matana",
        author: data.full_name || data.name || "Pengguna SIM-LAB"
    });

    const filename = requestFileNames[type];
    return {
        blob: doc.output("blob"),
        fileName: `${filename}${data.id ? `_${data.id}` : ""}.pdf`
    };
}

export function downloadPdfBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadStoredPdf(storage, path, fileName) {
    const { data, error } = await storage.from("lab-documents").download(path);
    if (error) throw error;
    downloadPdfBlob(data, fileName);
}
