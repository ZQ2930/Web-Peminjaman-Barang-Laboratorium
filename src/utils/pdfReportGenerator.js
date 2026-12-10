import { jsPDF } from "jspdf";

function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

export async function generateBorrowReturnReport(type, data = {}, photos = []) {
    const doc = new jsPDF("p", "mm", "a4");
    const isBorrow = type === "peminjaman";
    const items = Array.isArray(data.items) ? data.items : [];
    const title = isBorrow
        ? "FORMULIR PEMINJAMAN PERALATAN LAB TEKNIK INFORMATIKA"
        : "FORMULIR PENGEMBALIAN PERALATAN LAB TEKNIK INFORMATIKA";

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(title, 105, 22, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    const fields = [
        [`Nama ${isBorrow ? "Peminjam" : "Pengembali"}`, data.name || ""],
        ["NIM/NIDN/NIP", data.identifier || ""],
        ["No. HP", data.phone || ""],
        [isBorrow ? "Tanggal Pemakaian" : "Tanggal Pengembalian", data.date || ""]
    ];

    let y = 38;
    fields.forEach(([field, value]) => {
        doc.text(field, 25, y);
        doc.text(":", 63, y);
        doc.line(67, y + 1, 180, y + 1);
        if (value) doc.text(String(value), 69, y);
        y += 7;
    });

    doc.setFont("helvetica", "bold");
    doc.text(
        isBorrow
            ? "Daftar Barang / Alat yang Dipinjam"
            : "Daftar Barang / Alat yang Dikembalikan",
        105,
        76,
        { align: "center" }
    );

    const startX = 25;
    const startY = 84;
    const colWidths = [14, 120, 32];
    const rowHeight = 10;
    const headers = ["No", "Nama Barang / Alat", "Jumlah"];

    let x = startX;
    headers.forEach((header, index) => {
        doc.rect(x, startY, colWidths[index], rowHeight);
        doc.text(header, x + colWidths[index] / 2, startY + 6.5, { align: "center" });
        x += colWidths[index];
    });

    doc.setFont("helvetica", "normal");
    const visibleItems = [...items];
    while (visibleItems.length < 10) visibleItems.push({ name: "", quantity: "" });

    for (let i = 0; i < visibleItems.length; i++) {
        const rowY = startY + rowHeight * (i + 1);
        if (rowY + rowHeight > 198) break;
        x = startX;
        colWidths.forEach((width, index) => {
            doc.rect(x, rowY, width, rowHeight);
            if (index === 0) {
                doc.text(String(i + 1), x + width / 2, rowY + 6.5, { align: "center" });
            }
            if (index === 1 && visibleItems[i].name) {
                doc.text(String(visibleItems[i].name).slice(0, 70), x + 3, rowY + 6.5);
            }
            if (index === 2 && visibleItems[i].quantity) {
                doc.text(String(visibleItems[i].quantity), x + width / 2, rowY + 6.5, { align: "center" });
            }
            x += width;
        });
    }

    doc.text("Tangerang, ................................", 185, 202, { align: "right" });
    doc.text("Menyetujui,", 185, 209, { align: "right" });
    doc.text("Ketua Program Studi Teknik Informatika", 185, 216, { align: "right" });

    const signaturePositions = [54, 105, 156];
    const signatureLabels = [
        isBorrow ? "Peminjam Barang" : "Pengembali Barang",
        "Asisten Laboratorium",
        ""
    ];

    doc.setFontSize(9);
    signaturePositions.forEach((position, index) => {
        doc.text(signatureLabels[index], position, 231, { align: "center" });
        doc.line(position - 22, 265, position + 22, 265);
        doc.text("(................................)", position, 270, { align: "center" });
    });

    if (photos.length > 0) {
        doc.addPage();
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("FOTO BUKTI", 105, 18, { align: "center" });

        const imageWidth = 78;
        const imageHeight = 58;
        const positions = [
            [25, 30],
            [107, 30],
            [25, 98],
            [107, 98],
            [25, 166],
            [107, 166]
        ];

        for (let i = 0; i < photos.length; i++) {
            if (i > 0 && i % positions.length === 0) {
                doc.addPage();
                doc.setFont("helvetica", "bold");
                doc.setFontSize(12);
                doc.text("FOTO BUKTI", 105, 18, { align: "center" });
            }

            const position = positions[i % positions.length];
            const dataUrl = await readAsDataUrl(photos[i]);
            doc.setDrawColor(200);
            doc.rect(position[0] - 2, position[1] - 2, imageWidth + 4, imageHeight + 4);
            doc.addImage(dataUrl, "JPEG", position[0], position[1], imageWidth, imageHeight);
        }
    }

    doc.setProperties({
        title: title,
        subject: "Dokumen resmi laboratorium",
        author: data.name || "Pengguna SIM-LAB"
    });

    return {
        blob: doc.output("blob"),
        fileName: isBorrow ? "Form_Peminjaman.pdf" : "Form_Pengembalian.pdf"
    };
}

export async function downloadBorrowReturnReport(type, data, photos) {
    const result = await generateBorrowReturnReport(type, data, photos);
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = result.fileName;
    link.click();
    URL.revokeObjectURL(url);
}
