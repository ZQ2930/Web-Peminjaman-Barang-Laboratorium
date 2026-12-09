
import { jsPDF } from "jspdf";

export default function FormPinjamKembali() {

    function generatePDF(type) {
        const doc = new jsPDF("p", "mm", "a4");

        const isBorrow = type === "peminjaman";

        const title = isBorrow
            ? "FORMULIR PEMINJAMAN PERALATAN LAB TEKNIK INFORMATIKA"
            : "FORMULIR PENGEMBALIAN PERALATAN LAB TEKNIK INFORMATIKA";

        const dateLabel = isBorrow
            ? "Tanggal Pemakaian"
            : "Tanggal Pengembalian";

        const tableTitle = isBorrow
            ? "Daftar Barang / Alat yang Dipinjam"
            : "Daftar Barang / Alat yang Dikembalikan";

        const leftSignature = isBorrow
            ? "Peminjam Barang"
            : "Pengembali Barang";

        // TITLE
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text(title, 105, 22, { align: "center" });

        // PERSONAL INFORMATION
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);

        const fields = [
            "Nama " + (isBorrow ? "Peminjam" : "Pengembali"),
            "NIM/NIDN/NIP",
            "No. HP",
            dateLabel
        ];

        let y = 38;

        fields.forEach((field) => {
            doc.text(field, 25, y);
            doc.text(":", 63, y);
            doc.line(67, y + 1, 180, y + 1);
            y += 7;
        });

        // TABLE TITLE
        doc.setFont("helvetica", "bold");
        doc.text(tableTitle, 105, 76, { align: "center" });

        // TABLE DIMENSIONS
        const startX = 25;
        const startY = 84;

        const colWidths = [14, 120, 32];
        const rowHeight = 10;

        const tableWidth = colWidths.reduce(
            (total, width) => total + width, 0
        );

        // TABLE HEADER
        const headers = ["No", "Nama Barang / Alat", "Jumlah"];

        let x = startX;

        headers.forEach((header, index) => {
            doc.rect(x, startY, colWidths[index], rowHeight);
            doc.text(
                header,
                x + colWidths[index] / 2,
                startY + 6.5,
                { align: "center" }
            );
            x += colWidths[index];
        });

        // 10 EMPTY ROWS
        doc.setFont("helvetica", "normal");

        for (let i = 1; i <= 10; i++) {
            const rowY = startY + rowHeight * i;

            x = startX;

            colWidths.forEach((width, index) => {
                doc.rect(x, rowY, width, rowHeight);

                if (index === 0) {
                    doc.text(
                        String(i),
                        x + width / 2,
                        rowY + 6.5,
                        { align: "center" }
                    );
                }

                x += width;
            });
        }

        // DATE AND APPROVAL
        doc.text(
            "Tangerang, ................................",
            185,
            202,
            { align: "right" }
        );

        doc.text("Menyetujui,", 185, 209, { align: "right" });

        doc.text(
            "Ketua Program Studi Teknik Informatika",
            185,
            216,
            { align: "right" }
        );

        // SIGNATURE AREAS
        const signaturePositions = [54, 105, 156];

        const signatureLabels = [
            leftSignature,
            "Asisten Laboratorium",
            ""
        ];

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);

        signaturePositions.forEach((position, index) => {

            doc.text(
                signatureLabels[index],
                position,
                231,
                { align: "center" }
            );

            // Empty signature line
            doc.line(
                position - 22,
                265,
                position + 22,
                265
            );

            doc.text(
                "(................................)",
                position,
                270,
                { align: "center" }
            );
        });

        // DOWNLOAD
        const filename = isBorrow
            ? "Form_Peminjaman.pdf"
            : "Form_Pengembalian.pdf";

        doc.save(filename);
    }

    return (
        <div className="form-container">

            <h1>Form Peminjaman dan Pengembalian</h1>

            <p className="form-description">
                Silakan unduh formulir yang diperlukan
                untuk proses peminjaman atau pengembalian
                barang laboratorium kampus.
            </p>

            <div className="download-container">

                {/* FORM PEMINJAMAN */}
                <div className="download-card">

                    <h2>Form Peminjaman Barang</h2>

                    <p>
                        Unduh formulir untuk mengajukan
                        peminjaman barang laboratorium.
                    </p>

                    <button
                        className="download-button"
                        onClick={() => generatePDF("peminjaman")}
                    >
                        Download PDF
                    </button>

                </div>

                {/* FORM PENGEMBALIAN */}
                <div className="download-card">

                    <h2>Form Pengembalian Barang</h2>

                    <p>
                        Unduh formulir untuk proses
                        pengembalian barang laboratorium.
                    </p>

                    <button
                        className="download-button"
                        onClick={() => generatePDF("pengembalian")}
                    >
                        Download PDF
                    </button>

                </div>

            </div>

        </div>
    );
}
