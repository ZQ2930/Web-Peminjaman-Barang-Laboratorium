# Sistem Manajemen Peminjaman Peralatan Laboratorium Kampus

Aplikasi web untuk mengelola inventaris peralatan laboratorium, pengajuan peminjaman, persetujuan, serah terima, pengembalian, pemeriksaan (inspeksi), dan dokumentasi resmi peminjaman (Universitas Matana).

## Tumpukan teknologi (Tech stack)

- React 19 + Vite (JavaScript / JSX)
- React Router DOM
- Supabase (Auth, PostgreSQL, Storage, Row Level Security)
- jsPDF + jspdf-autotable + pdf-lib (formulir PDF)
- browser-image-compression (kompresi foto sebelum diunggah)
- lucide-react (ikon)
- CSS murni hanya di `src/index.css` dan `src/App.css`

## Peran pengguna (Roles)

| Peran | Tujuan |
|-------|--------|
| Pengguna (Peminjam) | Menjelajahi peralatan, mengajukan permohonan, mengunggah formulir bertanda tangan dan foto |
| Kepala Program Studi (Kaprodi) | Menyetujui atau menolak pengajuan peminjaman |
| Asisten Laboratorium (Aslab) | Mengelola inventaris, serah terima, pengembalian, pemeriksaan, serta verifikasi dokumen |

Peran sistem (hak akses) disimpan secara terpisah dari jenis afiliasi (mahasiswa, dosen, peneliti eksternal, dan sebagainya).

## Prasyarat

- Node.js 20 LTS atau yang lebih baru
- npm 10 atau yang lebih baru
- Git
- Proyek Supabase

## Memulai

```bash
npm install
copy .env.example .env.local     # Windows
# cp .env.example .env.local     # macOS / Linux
```

Edit `.env.local` dan atur:

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Jangan pernah menggunakan kunci `service_role` Supabase di bagian *frontend*.

Jalankan aplikasi:

```bash
npm run dev
```

## Skrip

| Perintah | Deskripsi |
|----------|-----------|
| `npm run dev` | Memulai server pengembangan (*development server*) |
| `npm run lint` | Menjalankan ESLint |
| `npm run build` | Membuat *build* produksi |
| `npm run preview` | Pratinjau *build* produksi |

## Pengaturan basis data (Database setup)

Berkas SQL berada di dalam folder `supabase/`:

1. `schema.sql`
2. `policies.sql`
3. `storage.sql`

Jalankan berkas tersebut secara berurutan di Supabase SQL Editor (petunjuk tersedia pada Fase 2).

## Kop surat resmi

Formulir PDF memerlukan aset resmi Universitas Matana di dalam folder `src/assets/branding/`. Lihat berkas README di folder tersebut. Berkas-berkas ini harus disediakan langsung oleh pihak universitas dan tidak boleh dibuat-buat (*fabricated*).

## Status proyek

Sedang dalam pengerjaan, dibangun secara bertahap per fase.