# Nae Saenghwal — Personal Growth Planner

Aplikasi web personal untuk Taman Ibadah 2027 (*My Spiritual Growth Journey*) dan Personal Finance Planner 2027. Desain botani minimalis menggunakan sage, krem, dusty pink, dan lavender, dengan tampilan HP dan desktop. Data tersimpan di SQLite milik Anda, bukan browser atau layanan pihak ketiga.

## Stack

- Laravel **12.x** (lockfile menggunakan Laravel 12.78.0 dan ditargetkan untuk PHP 8.2)
- Inertia.js 2, React 19, TypeScript, Vite 6
- Tailwind CSS 4, komponen lokal shadcn/ui berbasis Radix UI dan CVA
- Lucide React, Motion for React (`motion/react`, menghormati reduced-motion)
- Recharts untuk grafik dinamis, SQLite untuk penyimpanan

## Instalasi pertama kali

Prasyarat: PHP 8.2 atau lebih baru dengan ekstensi `pdo_sqlite`, `sqlite3`, `mbstring`, `openssl`, `fileinfo`, `curl`, `dom`, `xml`, `ctype`, Composer 2, Node.js 22 LTS dan npm. Pastikan `php`, `composer`, `node`, dan `npm` bisa dipanggil di terminal. Tidak memerlukan MySQL, Redis, atau akun Google.

Ekstrak ZIP, buka terminal di folder proyek.

### Windows (PowerShell)

```powershell
Copy-Item .env.example .env
if (-not (Test-Path database/database.sqlite)) { New-Item -ItemType File database/database.sqlite }
composer install
php artisan key:generate
php artisan migrate
php artisan planner:create-user
npm ci
npm run build
php artisan serve
```

### Linux / macOS

```bash
cp .env.example .env
touch database/database.sqlite
composer install
php artisan key:generate
php artisan migrate
php artisan planner:create-user
npm ci
npm run build
php artisan serve
```

Buka **http://127.0.0.1:8000** dan masuk menggunakan email serta kata sandi yang Anda buat pada terminal. Tidak ada akun atau kata sandi bawaan. Registrasi publik sengaja tidak disediakan; buat akun tambahan hanya melalui `php artisan planner:create-user` di terminal server.

`public/build` sudah disertakan dari build produksi; untuk memakai build tersebut Anda dapat melewati `npm ci` dan `npm run build`. Jalankan keduanya bila ingin mengubah frontend. Untuk pengembangan interaktif gunakan `composer dev` (atau terminal terpisah: `php artisan serve` dan `npm run dev`). Jangan menjalankan pembentukan APP_KEY lagi pada instalasi yang sudah digunakan.

## Penggunaan sehari-hari

### Taman Ibadah

- Empat kegiatan per hari (Tahajud, Duha, Ratib, tilawah), kalender 365 hari, status harian, pengecualian Ratib, halaman dan catatan bebas.
- Status **Selesai dicatat** memasukkan kesempatan yang berlaku ke konsistensi. **Haid** mengecualikan salat, tilawah sesuai pengaturan, dan Ratib jika Jeda Ratib dipilih. **Jeda** mengecualikan semua kesempatan hari itu. **Belum dicatat** dan hari mendatang bukan kegagalan.
- Persentase konsistensi = target berhasil ÷ kesempatan yang sudah dicatat dan berlaku; belum ada kesempatan ditampilkan sebagai `—`.
- Progres bunga matahari = target berhasil ÷ target penuh bulan setelah pengecualian yang telah diketahui. Tahap Benih pada 0%, Tunas di atas 0% hingga kurang dari 25%, Tumbuh dari 25% hingga kurang dari 60%, Kuncup dari 60% hingga kurang dari 100%, dan Mekar pada 100%.
- Halaman nyata pada hari haid yang diselesaikan tetap masuk akumulasi khatam walaupun target hariannya dikecualikan. Halaman pada status Jeda, Belum dicatat, dan tanggal mendatang tidak dihitung.
- Default 604 halaman/mushaf × 2 = 1.208 halaman; 5 per hari, perkiraan 7 hari haid/bulan, 281 hari efektif, 242 hari diperlukan, 39 hari cadangan. Ubah di Pengaturan. Perubahan target dan koreksi catatan menghitung ulang rekap historis.
- Refleksi setiap bulan dan akhir tahun, ekspor CSV catatan.

### Keuangan

Enam tampilan: Dashboard, Pemasukan, Pengeluaran Mingguan, Dana Kebutuhan Pribadi, Emas & Cadangan, Rekap Bulanan & Tahunan. Default uang saku Rp200.000/minggu: bensin 30.000, makan siang 60.000, jajan 30.000, kebutuhan pribadi 25.000, emas 50.000, cadangan 5.000. Target emas Rp2.600.000 (nominal dapat diedit sesuai target atau harga satu gram pilihan Anda; tidak ada pengambilan harga emas real-time).

- Anggaran bukan transaksi aktual. Catat uang saku, pemasukan tambahan, pengeluaran, serta setoran hanya ketika terjadi. Saldo awal nol; tidak ada transaksi contoh.
- Dana pribadi, emas, dan cadangan adalah transfer dari kas bebas ke dana khusus. Pemakaian dana pribadi/cadangan adalah konsumsi. Setoran tidak dihitung sebagai pengeluaran konsumsi.
- `Kas bebas = pemasukan − pengeluaran umum − setoran pribadi − setoran emas − setoran cadangan`.
- `Saldo total = kas bebas + dana pribadi + dana emas + cadangan = pemasukan − total konsumsi`.
- Saldo akhir dana pribadi dan dana khusus otomatis diteruskan ke bulan berikutnya. Kelebihan anggaran ditandai soft pink; saldo negatif akan terlihat apa adanya tanpa mengubah transaksi.
- Minggu ke-1 dimulai 1 Januari; minggu terakhir (52) adalah 24–31 Desember agar semua 365 hari terakomodasi. Pengeluaran personal dipecah menjadi skincare, makeup, pakaian, dan lainnya; pengeluaran lain tanpa anggaran tetap dicatat.
- Edit/hapus transaksi, rekap bulanan termasuk evaluasi, dan ekspor CSV. Nominal rupiah disimpan sebagai bilangan bulat.

## Pengujian

```bash
php artisan test
npm run typecheck
npm run build
```

Unit test menguji pengecualian haid/jeda, hari mendatang, konsistensi vs pertumbuhan, dua khatam, seluruh batas tahap tanaman, 52 minggu, rollover saldo, dan bebas penghitungan ganda. Feature test menguji login, otorisasi akun, CRUD, validasi kategori dan nominal, refleksi, pengaturan, serta ekspor. PHP menggunakan timezone Asia/Jakarta.

## Akses dari HP / deployment

Untuk tes melalui Wi-Fi pribadi, lakukan build frontend dan jalankan `php artisan serve --host=0.0.0.0 --port=8000`; buka alamat IP LAN komputer pada HP (firewall mungkin perlu mengizinkan port tersebut). Jangan membuka dev server langsung ke internet. Untuk VPS gunakan Nginx/Apache/PHP-FPM dengan document root ke `public/`, HTTPS, APP_ENV=production, APP_DEBUG=false dan SESSION_SECURE_COOKIE=true. Simpan `.env` dan SQLite di luar document root; beri izin tulis hanya pada database, `storage`, dan `bootstrap/cache`. Backup file SQLite **setelah aplikasi dihentikan** atau melalui backup SQLite yang konsisten. Tidak ada sinkronisasi cloud maupun PWA offline pada versi ini.

## Struktur

- `app/Services/Planner.php`: perhitungan spiritual dan keuangan yang terpusat.
- `app/Http/Controllers/PlannerController.php`: validasi, penyimpanan, auth dan ekspor.
- `database/migrations/`: tabel pengguna, ibadah, refleksi, dan ledger.
- `resources/js/pages/`: Beranda, Taman Ibadah, Keuangan, Pengaturan, Login.
- `resources/js/components/ui/`: komponen shadcn/Radix yang dapat disesuaikan.
- `tests/`: pengujian otomatis. `composer.lock` dan `package-lock.json` disertakan.

Source ZIP sengaja tidak memuat `vendor`, `node_modules`, `.env`, database aktual, log, akun demo, ataupun rahasia. Instal dependensi melalui lockfile. Dibangun dengan skeleton Laravel 12 berlisensi MIT.
