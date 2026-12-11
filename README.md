# Mobile Legends Broadcast Overlay

Aplikasi web **Mobile Legends: Bang Bang (MLBB) Broadcast Overlay & Operator Control Panel** berbasis **Laravel 13**, **Inertia.js (React 19)**, **Tailwind CSS v4**, dan **Three.js**. Dirancang untuk kebutuhan live streaming / turnamen esports menggunakan **OBS Studio Browser Source** dengan kontrol real-time dari panel operator.

---

## Fitur Utama

- **Master Overlay Otomatis (`/overlay`)**: Satu URL Browser Source yang otomatis berpindah scene (`Draft` → `Analysis` → `In-Game` → `Victory`) sesuai kontrol dari Operator Panel.
- **Scene Overlay Terpisah**: Mendukung URL terpisah untuk masing-masing fase (`draft`, `analysis`, `ingame`, `victory`).
- **Studio & Match Management**: Kelola Event/Turnamen, Tim, Logo, dan Match aktif langsung dari dashboard.
- **Live Draft Pick & Ban**: Kontrol urutan ban/pick tim Blue & Red, status aksi draft, serta integrasi artwork & voice line hero.
- **Post-Draft Analysis & In-Game HUD**: Pengaturan rating lineup, battle spell, lane, metrik analisis tim, serta HUD in-game & layar Victory.
- **Sinkronisasi Data Hero MLBB**: Perintah Artisan untuk mengunduh data hero, artwork `500x500`, meta stats, dan voice line pick/ban hero.

---

## Persyaratan Sistem

- **PHP** >= 8.3
- **Composer**
- **Node.js** & **NPM**
- **SQLite** (default) atau database lain yang didukung Laravel
- **OBS Studio** (untuk menampilkan overlay saat live streaming)

---

## Tutorial Instalasi

### 1. Clone & Install Dependensi

```bash
git clone <url-repository-anda>
cd mobilelegendoverlay

composer install
npm install
```

### 2. Konfigurasi Environment & Database

Salin file `.env.example` menjadi `.env`, buat key aplikasi, lalu jalankan migrasi dan seeder:

```bash
cp .env.example .env
php artisan key:generate
```

Pastikan file database SQLite tersedia (jika memakai konfigurasi default `.env.example`):

```bash
# Linux / macOS
touch database/database.sqlite

# Windows PowerShell
New-Item -ItemType File -Path database/database.sqlite -Force
```

Jalankan migrasi dan seeder akun operator default:

```bash
php artisan migrate --seed
```

> **Catatan:** Aturan cepat setup juga tersedia lewat script composer: `composer run setup`.

### 3. Sinkronisasi Data Hero MLBB

Pilih salah satu cara berikut untuk mengisi database hero:

- **Sinkronisasi penuh dari API (disarankan, butuh koneksi internet):**
  ```bash
  php artisan mlbb:sync-heroes --artworks --stats
  ```
- **Unduh voice line pick/ban hero (opsional, butuh koneksi internet):**
  ```bash
  php artisan mlbb:sync-voices
  ```
  Opsi tambahan yang tersedia: `--hero=<slug>`, `--limit=<jumlah>`, `--force`.
- **Tanpa koneksi internet (starter hero / cache lokal `mlbb/heroes.json`):**
  ```bash
  php artisan db:seed --class=HeroSeeder
  ```

### 4. Menjalankan Aplikasi

- **Mode Development:**
  ```bash
  composer run dev
  ```
  *(Atau jalankan `php artisan serve` dan `npm run dev` di dua terminal terpisah.)*

- **Mode Production / Siap Pakai:**
  ```bash
  npm run build
  php artisan serve
  ```

Secara default aplikasi berjalan di `http://localhost:8000`.

---

## Tutorial Penggunaan

### 1. Login ke Operator Panel

1. Buka browser dan akses `http://localhost:8000` (akan diarahkan ke `/login`).
2. Masuk menggunakan akun default hasil seeder (`DatabaseSeeder`):
   - **Email:** `operator@studio.local`
   - **Password:** `studio1234`

> Segera ubah kredensial akun atau buat user baru jika aplikasi digunakan di jaringan publik.

### 2. Mengatur Studio (Event, Tim, dan Match)

Di dalam **Operator Panel** (`/` atau `/panel/{match}`):
1. **Buat Event/Turnamen**: Tambahkan nama event dan aktifkan event tersebut.
2. **Tambahkan Tim**: Masukkan nama tim dan unggah logo masing-masing tim.
3. **Buat & Aktifkan Match**: Buat match baru dengan memilih Tim Blue dan Tim Red, lalu klik **Activate** agar match tersebut menjadi match aktif pada URL overlay utama.

### 3. Mengontrol Siaran Secara Live

Dari panel operator yang sama, Anda dapat mengontrol seluruh fase pertandingan secara real-time:
- **Scene Switcher**: Pindahkan scene overlay aktif antara `Draft`, `Analysis`, `In-Game`, dan `Victory`.
- **Draft Control**: Pilih slot ban/pick dan tetapkan hero sesuai giliran draft, atau sesuaikan skor/informasi match.
- **Analysis**: Isi parameter analisis seperti *Counter Index*, *Lineup Rating*, *Draft Identity*, *Battle Spells*, *Lanes*, dan metrik grafik (*Early/Mid*, *Late Game*, *Damage*, *Survivability*, *Control*, *Push*).
- **In-Game & Victory**: Perbarui statistik in-game serta tampilkan layar kemenangan saat match berakhir.
- **Asset & Sync Hero**: Perbarui data hero, artwork, atau voice langsung dari menu panel jika diperlukan.

---

## Tutorial Setup di OBS Studio

### 1. Menambahkan Browser Source (Master Overlay — Direkomendasikan)

1. Buka **OBS Studio**, pada panel **Sources** klik `+` → pilih **Browser**.
2. Beri nama source (misalnya `MLBB Master Overlay`).
3. Masukkan **URL**:
   - Untuk mengikuti match yang sedang aktif:
     ```text
     http://localhost:8000/overlay
     ```
   - Untuk mengunci ke match/room tertentu:
     ```text
     http://localhost:8000/overlay/{slug-match}
     ```
4. Atur konfigurasi Browser Source:
   - **Width:** `1920`
   - **Height:** `1080`
   - **FPS:** `60`
   - Centang **Control audio via OBS** jika ingin mengatur volume SFX dan hero voice langsung dari Audio Mixer OBS.

### 2. Daftar URL Overlay Scene Terpisah (Opsional)

Jika Anda ingin membagi scene OBS secara manual per fase pertandingan, gunakan URL berikut:

| Scene | URL Match Aktif | URL Match Spesifik |
| :--- | :--- | :--- |
| **Master (Otomatis)** | `/overlay` | `/overlay/{match}` |
| **Draft Pick & Ban** | `/overlay/draft` | `/overlay/draft/{match}` |
| **Post-Draft Analysis** | `/overlay/analysis` | `/overlay/analysis/{match}` |
| **In-Game HUD** | `/overlay/ingame` | `/overlay/ingame/{match}` |
| **Victory Screen** | `/overlay/victory` | `/overlay/victory/{match}` |

### 3. Parameter URL Tambahan

Anda dapat menambahkan query parameter pada URL **Master Overlay** sesuai kebutuhan produksi:
- `?preview=transparent` — Mode transparan (default untuk OBS Browser Source).
- `?preview=chroma` — Latar belakang chroma key.
- `?preview=arena` / `?preview=studio` — Latar belakang arena/studio untuk preview di browser biasa.
- `?mute=1` — Membisukan seluruh audio SFX dan voice line pada browser source tersebut (contoh: `http://localhost:8000/overlay?mute=1`).

---

## Lisensi

Aplikasi ini menggunakan lisensi [MIT](https://opensource.org/licenses/MIT).
