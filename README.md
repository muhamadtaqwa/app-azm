# Nae Saenghwal — Personal Growth Planner

Aplikasi web personal untuk mencatat ibadah dan mengelola uang sehari-hari. Beranda menampilkan ringkasan sesuai tanggal WIB. Pencatatan dilakukan di Ibadah dan Keuangan. Data tersimpan di SQLite milik Anda.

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

- Empat kegiatan per hari (Tahajud, Duha, Ratib, tilawah), kalender sesuai tahun yang dipilih, status harian, pengecualian Ratib, halaman dan catatan bebas.
- Status **Selesai dicatat** memasukkan kesempatan yang berlaku ke konsistensi. **Haid** mengecualikan salat, tilawah sesuai pengaturan, dan Ratib jika Jeda Ratib dipilih. **Jeda** mengecualikan semua kesempatan hari itu. **Belum dicatat** dan hari mendatang bukan kegagalan.
- Persentase konsistensi = target berhasil ÷ kesempatan yang sudah dicatat dan berlaku; belum ada kesempatan ditampilkan sebagai `—`.
- Progres bunga matahari = target berhasil ÷ target penuh bulan setelah pengecualian yang telah diketahui. Tahap Benih pada 0%, Tunas di atas 0% hingga kurang dari 25%, Tumbuh dari 25% hingga kurang dari 60%, Kuncup dari 60% hingga kurang dari 100%, dan Mekar pada 100%.
- Halaman nyata pada hari haid yang diselesaikan tetap masuk akumulasi khatam walaupun target hariannya dikecualikan. Halaman pada status Jeda, Belum dicatat, dan tanggal mendatang tidak dihitung.
- Default satu putaran berisi dua khatam (1.208 halaman). Progres berlanjut lintas tahun; halaman sisa setelah dua khatam masuk putaran berikutnya. Ukuran mushaf baru dipakai pada putaran berikutnya. Target harian baru berlaku mulai besok dan koreksi catatan memakai target yang berlaku pada tanggal catatan.
- Refleksi setiap bulan dan akhir tahun, ekspor CSV catatan.

### Keuangan

Empat menu: Ringkasan, Transaksi, Dana & Tabungan, dan Rekap. Tekan `+` untuk mencatat transaksi. Target emas default Rp2.600.000 dihitung dari saldo emas terkumpul dan dapat diubah di Pengaturan.

- Anggaran bukan transaksi aktual. Catat uang saku, pemasukan tambahan, pengeluaran, serta setoran hanya ketika terjadi. Saldo awal nol; tidak ada transaksi contoh.
- Dana pribadi, emas, dan cadangan adalah transfer dari kas bebas ke dana khusus. Pemakaian dana pribadi/cadangan adalah konsumsi. Setoran tidak dihitung sebagai pengeluaran konsumsi.
- `Kas bebas = pemasukan − pengeluaran umum − setoran pribadi − setoran emas − setoran cadangan`.
- `Saldo total = kas bebas + dana pribadi + dana emas + cadangan = pemasukan − total konsumsi`.
- Saldo kas dan semua dana diteruskan ke bulan dan tahun berikutnya. Rekap menghitung arus uang berdasarkan tanggal transaksi di periode yang dipilih.
- Minggu selalu Senin–Minggu, termasuk minggu lintas tahun. Anggaran baru berlaku Senin berikutnya. Untuk mengganti periode laporan, pilih tahun lalu Bulanan atau Tahunan di Rekap.
- Edit/hapus transaksi, rekap bulanan termasuk evaluasi, dan ekspor CSV. Nominal rupiah disimpan sebagai bilangan bulat.

## Pengujian

Untuk mencoba catatan contoh tanpa mengubah database pribadi, buka sesi PowerShell terpisah di folder proyek. Gunakan nama file SQLite di bawah ini dan pilih kata sandi demo lokal. `PLANNER_AS_OF=off` memakai tanggal WIB hari ini meskipun `.env` berisi tanggal simulasi.

```powershell
$env:DB_DATABASE = Join-Path (Get-Location) 'database/planner-demo.sqlite'
$env:DB_CONNECTION = 'sqlite'
$env:APP_URL = 'http://localhost:8018'
$env:PLANNER_AS_OF = 'off'
$env:PLANNER_DEMO_PASSWORD = 'ganti-dengan-password-demo'
$env:SESSION_COOKIE = 'nae_saenghwal_demo'
if (-not (Test-Path $env:DB_DATABASE)) { New-Item -ItemType File $env:DB_DATABASE }
php artisan migrate --force
php artisan db:seed --class=PlannerDemoSeeder --force
npm run build
php artisan serve --port=8018
```

Masuk ke `http://localhost:8018` dengan `demo@example.test` dan kata sandi demo tadi. Untuk instalasi yang sudah dipakai, buat cadangan SQLite dan jalankan `php artisan migrate --force` saat memperbarui aplikasi. Refleksi dari versi lama tetap ada di arsip 2027.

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
