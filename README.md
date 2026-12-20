# Belajar Nihongo

Aplikasi web pembelajaran bahasa Jepang (JLPT N5–N4) berbahasa Indonesia berbasis Next.js App Router dan Supabase. Kurikulum disusun mengikuti urutan tata bahasa *Minna no Nihongo 1 & 2* (50 bab dalam 10 unit) dengan konten materi, dialog, dan bank soal yang ditulis secara mandiri.

**Production URL:** https://belajar-nihongo-pi.vercel.app

## Status Rilis

Rilis saat ini (**v1.0**) mencakup penyelesaian penuh materi tingkat **JLPT N5 (Unit 1–5 / Bab 1–25)** beserta modul evaluasi berjenjang dan dukungan Progressive Web App (PWA). Materi tingkat **JLPT N4 (Unit 6–10 / Bab 26–50)** dijadwalkan pada fase pengembangan berikutnya.

| Cakupan | Status v1.0 |
| :--- | :--- |
| Modul Bab Aktif | Bab 1–25 (JLPT N5 lengkap) |
| Bank Soal Evaluasi | 1.500 soal (60 soal per bab: 44 pilihan ganda, 16 susun kalimat) |
| Kosakata | 450 entri dilengkapi data aksen nada Tokyo (*pitch accent*) |
| Kanji | 125 karakter dasar (onyomi, kunyomi, jumlah goresan, contoh kata) |
| Aset Audio | 1.107 klip MP3 Neural TTS (`ja-JP-NanamiNeural` & `ja-JP-KeitaNeural`) |
| Evaluasi Gabungan | 5 Mini-Tryout Unit (20 soal/unit) dan 1 Ujian Akbar JLPT N5 (50 soal) |

## Arsitektur & Teknologi

| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| Framework | Next.js 16.5 (App Router, Turbopack) | Rendering hibrida (*Partial Prerendering*), Server Components, Server Actions |
| UI & Styling | React 19, TypeScript 5, Tailwind CSS 4 | Antarmuka responsif desktop & mobile, mode terang/gelap |
| Validasi | Zod 4 | Validasi skema input pada seluruh Server Actions dan formulir autentikasi |
| Basis Data & Auth | Supabase (PostgreSQL + Auth) | Manajemen akun, sesi lintas perangkat, penyimpanan progres & riwayat kuis |
| Audio Pipeline | `msedge-tts` (dev tooling) | Generasi statis audio pelafalan bahasa Jepang ke `public/audio/` |
| Hosting | Vercel | Deployment Serverless & distribusi aset statis via Edge CDN |

## Kapabilitas Sistem

### Modul Pembelajaran
- **Dojo Kana (`/kana`):** 104 karakter Hiragana dan Katakana (dasar, dakuten, kombinasi) dengan pelafalan audio serta latihan identifikasi karakter.
- **Ruang Belajar Bab (`/bab/[bab]`):** Terdiri dari 6 bagian terstruktur per bab — Kosakata (Flashcard 3D & daftar uji hafalan), Pola Kalimat (termasuk ringkasan cepat), Contoh Kalimat, Dialog Kaiwa berurutan dengan kontrol kecepatan (`0.72x` *pitch-preserved*), Kanji, dan Final Quiz.
- **Preferensi Membaca:** Kontrol tampilan Furigana, Romaji, skala tipografi Jepang (`A / A+ / A++`), dan kecepatan audio yang tersinkronisasi ke profil pengguna.

### Mekanisme Evaluasi & Penguncian Progres
- **Final Quiz Bab:** Mengambil 15 soal acak per sesi dari bank 60 soal dengan pelacakan ID soal sebelumnya untuk menghindari pengulangan pada percobaan beruntun. Ambang batas kelulusan ditetapkan sebesar **90% (14/15)** untuk membuka bab berikutnya.
- **Mini-Tryout Unit (`/bab/tryout/[unit]`):** Evaluasi 20 soal proporsional (4 soal per bab, durasi simulasi 15 menit) di akhir setiap 5 bab. Kelulusan minimal **90% (18/20)** menjadi prasyarat pembukaan unit berikutnya.
- **Ujian Akbar JLPT N5 (`/bab/ujian-n5`):** Simulasi 50 soal proporsional (2 soal per bab dari Bab 1–25, durasi 40 menit) yang menghasilkan rapor akurasi per unit (Unit 1–5) dan status kelulusan tingkat N5.
- **Mode Admin:** Akun terdaftar yang email-nya dicantumkan pada variabel server `ADMIN_EMAILS` memiliki akses peninjauan langsung ke seluruh bab dan ujian tanpa mengubah aturan akses bagi pengguna reguler.

### Keamanan & Performa
- **Penilaian Sisi Server:** Seluruh kunci jawaban berada pada modul `server-only` (`src/content/loader.ts`) dan tidak dikirim ke klien sebelum proses penilaian selesai.
- **Keamanan Aplikasi:** Pengecekan *Origin* pada Server Actions, *canonical site URL* untuk tautan autentikasi, *sliding-window rate limiting*, serta header keamanan HTTP (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy`).
- **Keamanan Basis Data:** `FORCE ROW LEVEL SECURITY` aktif pada tabel `profiles`, `chapter_progress`, dan `quiz_attempts`, dengan hak akses `anon` dicabut sepenuhnya. Tabel `quiz_attempts` hanya mengizinkan operasi baca dan tambah (*insert-only* untuk pengguna).
- **Optimasi Beban Halaman:** Deduplikasi autentikasi dan query basis data per permintaan menggunakan `React.cache()`, paralelisasi query pada Server Components, *lazy dynamic import* untuk data JSON per bab, pemisahan *bundle* manifest audio, dan header cache `immutable` untuk aset MP3.

## Struktur Direktori

```text
.
├── public/
│   ├── audio/                # Klip MP3 pelafalan per bab dan demo beranda
│   ├── icons/                # Ikon PWA (180px, 192px, 512px, maskable)
│   └── sw.js                 # Service Worker untuk caching aset statis publik
├── scripts/
│   └── generate-audio.mjs    # Skrip pembuat klip MP3 dan indeks audio-manifest.json
├── supabase/
│   └── schema.sql            # Definisi tabel, trigger profil, dan kebijakan RLS
└── src/
    ├── app/                  # Rute App Router, Server Actions, manifest, robots, sitemap
    ├── components/           # Komponen antarmuka dan ruang belajar interaktif
    ├── content/              # Peta kurikulum (chapters.ts), loader, dan data JSON bab
    └── lib/                  # Utilitas autentikasi, akses data, aturan kuis, dan keamanan
```

## Pengembangan Lokal

### Prasyarat
- Node.js 20 atau lebih baru
- Proyek aktif di [Supabase](https://supabase.com)

### 1. Instalasi Dependensi
```bash
git clone https://github.com/cdren70/belajar-nihongo.git
cd belajar-nihongo
npm install
```

### 2. Inisialisasi Basis Data
1. Buka **SQL Editor** pada Supabase Dashboard dan jalankan seluruh isi [`supabase/schema.sql`](./supabase/schema.sql).
2. Pada **Authentication > URL Configuration**, tambahkan alamat berikut ke **Redirect URLs**:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/auth/callback?next=/atur-ulang-sandi`

### 3. Variabel Lingkungan
Salin `.env.example` menjadi `.env.local` dan lengkapi nilainya:

| Variabel | Wajib | Lingkup | Deskripsi |
| :--- | :---: | :---: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | Klien & Server | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Ya | Klien & Server | Publishable API key proyek Supabase |
| `NEXT_PUBLIC_SITE_URL` | Opsional | Klien & Server | Origin kanonik aplikasi (default lokal: `http://localhost:3000`) |
| `ADMIN_EMAILS` | Opsional | Server saja | Daftar email peninjau dipisah koma (wajib terverifikasi di Supabase Auth) |

### 4. Menjalankan Aplikasi
```bash
npm run dev
```
Aplikasi dapat diakses melalui `http://localhost:3000`.

### Daftar Skrip

```bash
npm run dev             # Menjalankan server pengembangan lokal
npm run build           # Membangun bundle produksi Next.js
npm run start           # Menjalankan server produksi lokal
npm run lint            # Pemeriksaan kualitas kode dengan ESLint
npm run audio:generate  # Menghasilkan aset audio MP3 dan memperbarui audio-manifest.json
```

## Deployment (Vercel)

1. Hubungkan repository GitHub ke proyek baru di Vercel.
2. Masukkan variabel lingkungan `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, serta opsional `NEXT_PUBLIC_SITE_URL` dan `ADMIN_EMAILS` pada menu **Settings > Environment Variables**.
3. Lakukan deployment. Domain produksi Vercel akan terdeteksi otomatis oleh utilitas canonical origin apabila `NEXT_PUBLIC_SITE_URL` tidak diatur secara eksplisit.
4. Perbarui **Site URL** dan **Redirect URLs** (`https://<domain-anda>/auth/callback`) pada Supabase Dashboard agar alur autentikasi dan pemulihan kata sandi berjalan di domain produksi.

## Catatan Konten

Struktur progresi tata bahasa mengacu pada urutan standar silabus JLPT N5–N4 (*Minna no Nihongo 1 & 2*). Seluruh penjelasan materi, contoh kalimat, percakapan, dan butir soal evaluasi ditulis secara orisinal untuk proyek ini.
