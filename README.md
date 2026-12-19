# Inventa — Sistem Informasi Manajemen Gudang & Distribusi Barang

Proyek UAS mata kuliah Desain UI/UX & Pemrograman Web (Kelompok 5). Aplikasi ini dibuat sebagai prototype berbasis web statis menggunakan HTML5, CSS3, dan JavaScript, dengan **Tailwind CSS** untuk halaman depan dan **AdminLTE (Bootstrap)** untuk halaman admin.

## Cara Menjalankan

1. Buka `index.html` melalui browser (atau akses lewat link GitHub Pages jika sudah aktif). Koneksi internet diperlukan karena beberapa library seperti Tailwind CSS, AdminLTE, Chart.js, dan Font Awesome dipanggil lewat CDN.
2. Untuk masuk ke halaman admin, klik **Masuk Admin** lalu gunakan akun demo:
   - **Admin:** `admin` / `admin123`
   - **Petugas Gudang:** `gudang` / `gudang123`
3. Secara bawaan data disimpan di `localStorage` browser (hanya terlihat di browser/perangkat yang sama). Agar data admin dan petugas tersinkron antar perangkat, aktifkan sinkronisasi (lihat bagian **Sinkronisasi Data Antar Perangkat**). Jika ingin mengembalikan data barang dan transaksi ke awal, gunakan tombol **Reset Data** di dashboard (khusus Admin). Data user tidak ikut direset.

## Sinkronisasi Data Antar Perangkat

`localStorage` terkunci per browser, sehingga data yang diubah Admin di satu perangkat tidak terlihat oleh Petugas di perangkat lain. Untuk berbagi data, aplikasi dapat memakai **Firebase Realtime Database** (gratis, tanpa kode server):

1. Buka [console.firebase.google.com](https://console.firebase.google.com), buat project baru (Google Analytics boleh dimatikan).
2. Menu **Build → Realtime Database → Create Database**, pilih lokasi (mis. Singapore), lalu pilih **Start in test mode**.
3. Buka tab **Rules**, ganti isinya dengan kode berikut lalu **Publish** (agar tidak kedaluwarsa dalam 30 hari):
   ```json
   { "rules": { ".read": true, ".write": true } }
   ```
4. Salin URL database dari tab **Data** (bentuknya `https://nama-project-default-rtdb.<wilayah>.firebasedatabase.app`).
5. Buka `assets/js/data.js`, tempel URL tersebut ke `const WMS_REMOTE_URL = '...';`, lalu deploy ulang (mis. push ke GitHub Pages).

Cara kerja: saat halaman dibuka, data diambil dari server; setiap perubahan dikirim ke server; halaman admin memeriksa server tiap 10 detik dan memuat ulang otomatis bila ada perubahan dari perangkat lain (tidak saat form sedang terbuka). Lencana **Tersinkron** / **Offline (data lokal)** tampil di topbar. Saat pertama kali dipakai, server diisi data awal (akun `admin` dan `gudang` ikut dibuat). Jika `WMS_REMOTE_URL` dikosongkan atau server tidak terjangkau, aplikasi tetap berjalan dengan data lokal.

Batasan: bila dua orang mengubah koleksi yang sama (mis. data barang) pada saat bersamaan, perubahan yang terakhir disimpan yang menang. Dengan aturan di atas, siapa pun yang mengetahui URL database dapat membaca dan menulis data (termasuk password user yang tidak di-hash), jadi gunakan hanya untuk demo dan jangan memakai password asli.

## Role dan Hak Akses

| Menu | Admin | Petugas Gudang |
| --- | :---: | :---: |
| Dashboard | ✔ | ✔ |
| Master Data (Data Barang, Data Supplier) | ✔ | ✘ |
| Transaksi (Barang Masuk, Barang Keluar, Distribusi) | ✔ | ✔ |
| Laporan (Riwayat Distribusi) | ✔ | ✘ |
| Kelola User (lihat, tambah, ubah, hapus user) | ✔ | ✘ |

- Menu yang tidak diizinkan tidak tampil di sidebar. Jika halamannya dibuka langsung lewat URL, Petugas dialihkan ke dashboard dengan pesan "Akses ditolak".
- Admin tidak dapat menghapus akunnya sendiri, tidak dapat mengubah role akunnya sendiri, dan tidak dapat menghapus Admin terakhir.
- User yang dihapus Admin otomatis keluar dari sistem saat halaman berikutnya dibuka.

## Struktur Folder

- `index.html` — Halaman landing page, info layanan, video, carousel testimoni, dan form kontak
- `login.html` — Halaman login user/admin
- `admin/` — Halaman dashboard dan fitur CRUD (barang, supplier, distribusi, barang masuk, barang keluar, riwayat, serta kelola user)
- `assets/` — File CSS, gambar/media, dan script JavaScript (`data.js` & `admin.js`)
- `wireframes/` — Rancangan awal wireframe UI/UX

## Catatan

- Aplikasi ini masih berupa prototype frontend/DHTML tanpa backend server maupun database sungguhan. Pembatasan role dan password user hanya berlaku/tersimpan di browser (password belum di-hash), sehingga hanya cukup untuk keperluan demo.
- Perubahan stok barang dilakukan melalui menu **Barang Masuk** dan **Barang Keluar**, sedangkan menu **Distribusi** mencatat proses pengiriman/distribusi.
- Data barang atau supplier yang sudah tercatat pada transaksi tidak bisa langsung dihapus agar riwayat data tetap aman.