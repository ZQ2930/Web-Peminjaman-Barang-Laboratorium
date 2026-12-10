# SIM-LAB Matana University

Aplikasi web untuk peminjaman dan pengembalian barang laboratorium kampus.

## Instalasi

```bash
npm install
npm run dev
```

Salin `.env.example` menjadi `.env.local`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
Jangan gunakan service role atau secret key di aplikasi klien.

## Perintah

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

## Aplikasi PWA

Setelah aplikasi di-deploy melalui HTTPS, buka situs di browser yang mendukung PWA
dan pilih **Install app** atau **Add to Home Screen**. PWA menyimpan app shell
dan aset statis agar antarmuka dapat dibuka kembali saat offline. Permintaan,
autentikasi, dan data Supabase tetap memerlukan koneksi internet; data privat
tidak disimpan di cache service worker.
