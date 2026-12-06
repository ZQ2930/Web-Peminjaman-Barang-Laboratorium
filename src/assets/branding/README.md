# Aset Branding

Folder ini menyimpan aset institusional resmi Universitas Matana (*Matana University*) yang digunakan oleh generator PDF.

## Berkas yang diperlukan

| Berkas | Deskripsi |
|--------|-----------|
| `matana-logo.png` | Logo resmi Universitas Matana |
| `matana-kop-surat.png` | Kop surat resmi dalam format gambar |

Jika kop surat hanya tersedia dalam format PDF, letakkan di folder ini dengan nama `matana-kop-surat.pdf` dan beri tahu pengembang (*developer*). Berkas tersebut akan diproses menggunakan `pdf-lib`.

## Aturan

- Gunakan hanya berkas asli yang disediakan oleh Universitas Matana.
- Jangan menggambar ulang, mengubah warna, meregangkan, atau memotong logo. Proporsi asli harus tetap dipertahankan.
- Jangan mengarang alamat, nomor telepon, email, detail akreditasi, stempel, atau tanda tangan.
- Sebelum berkas resmi ditambahkan, generator PDF akan menampilkan penanda sementara (*placeholder*) pengembangan yang ditandai dengan jelas. Dokumen yang dihasilkan dalam kondisi tersebut **BUKAN** dokumen resmi.

## Spesifikasi gambar yang disarankan

- PNG dengan latar belakang transparan atau putih.
- Lebar kop surat minimal 1600 px agar tetap tajam pada ukuran kertas A4.
