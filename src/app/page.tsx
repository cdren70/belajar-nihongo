import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  KeyRound,
  Languages,
  Layers,
  LayoutDashboard,
  Lock,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import { InteractiveDemo } from "@/components/home/interactive-demo";
import { StudyFlowShowcase } from "@/components/home/study-flow-showcase";
import { getOptionalUser } from "@/lib/auth";
import { getCanonicalSiteUrl } from "@/lib/security/origin";

const MILESTONES = [
  { value: "50 Bab", label: "Silabus N5 hingga N4", jp: "課" },
  { value: "±1.500", label: "Kosakata Bersuara", jp: "語" },
  { value: "±300", label: "Kanji & Bacaan", jp: "字" },
  { value: "104", label: "Huruf Kana Interaktif", jp: "あ" },
];

const N5_TOPICS = [
  "～は～です",
  "これ・それ・あれ",
  "～ます・～ました",
  "い/な形容詞",
  "て形・ない形",
  "辞書形・た形",
  "普通形",
  "～たら・～ても",
];

const N4_TOPICS = [
  "～んです",
  "可能形 (Bentuk Dapat)",
  "意向形 (Maksud)",
  "条件形 ～ば",
  "受身形 (Pasif)",
  "使役形 (Kausatif)",
  "尊敬語 (Hormat)",
  "謙譲語 (Merendah)",
];

const SECURITY_PILLARS = [
  {
    icon: Lock,
    title: "Isolasi Data Row Level Security",
    desc: "Setiap catatan progres dan riwayat skor dikunci di level PostgreSQL agar hanya dapat diakses oleh pemilik akun.",
  },
  {
    icon: ShieldCheck,
    title: "Penilaian Kuis Anti-Manipulasi",
    desc: "Kunci jawaban dipangkas di server sebelum halaman dikirim ke peramban; perhitungan skor murni berlangsung di server.",
  },
  {
    icon: KeyRound,
    title: "Kontrol Sesi & Re-Autentikasi",
    desc: "Dilengkapi pembatasan laju percobaan, indikator kekuatan sandi, CSP ketat, dan pencabutan sesi lintas perangkat.",
  },
];

export default function HomePage() {
  const siteUrl = getCanonicalSiteUrl();
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "Belajar Nihongo",
        url: siteUrl,
        inLanguage: "id-ID",
        description:
          "Platform interaktif belajar bahasa Jepang persiapan JLPT N5–N4 dalam bahasa Indonesia.",
      },
      {
        "@type": "Course",
        name: "Kurikulum Lengkap JLPT N5 (Bab 1–25)",
        description:
          "25 bab terstruktur mencakup kosakata ber-pitch accent, tata bahasa, dialog Kaiwa audio HD, 125 Kanji dengan kanvas goresan, 1.500 soal kuis, dan Ujian Akbar N5.",
        inLanguage: ["id", "ja"],
        educationalLevel: "Beginner (JLPT N5)",
        provider: {
          "@type": "Organization",
          name: "Belajar Nihongo",
          url: siteUrl,
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {/* Hero + Studio Demo Interaktif */}
      <section className="relative overflow-hidden border-b border-stone-300/80 bg-gradient-to-b from-[#e8e3d8]/70 via-[#f1efe9] to-[#f1efe9] dark:border-slate-800 dark:from-[#0f1726] dark:via-[#0b1019] dark:to-[#0b1019]">
        {/* Aksen dekoratif latar halus (cool indigo & warm amber lembut) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/3 h-80 w-[38rem] -translate-x-1/2 rounded-full bg-brand-400/10 blur-3xl dark:bg-brand-500/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-12 right-0 h-72 w-96 rounded-full bg-warm-300/15 blur-3xl dark:bg-warm-500/8"
        />

        <div className="container-page relative grid items-center gap-10 py-10 md:py-16 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/95 px-3.5 py-1 text-xs font-semibold text-brand-700 shadow-2xs dark:border-brand-700 dark:bg-brand-950/80 dark:text-brand-200">
              <Sparkles className="size-3.5 text-warm-600 dark:text-warm-300" />
              Akademi Bahasa Jepang Interaktif · JLPT N5–N4
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-[-0.025em] text-slate-900 sm:text-4xl xl:text-[2.65rem] xl:leading-[1.15] dark:text-white">
              Belajar Bahasa Jepang lebih terarah dan interaktif.
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Kurikulum 50 bab selaras pola kalimat <em>Minna no Nihongo 1 &amp; 2</em> dalam
              bahasa Indonesia — lengkap dengan Flashcard 3D, audio penutur Neural, Dojo Kana, dan
              pelacakan progres.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2.5">
                <Volume2 className="size-4 shrink-0 text-brand-600 dark:text-brand-300" />
                Audio pelafalan Jepang dengan opsi kecepatan lambat (0.7x)
              </li>
              <li className="flex items-center gap-2.5">
                <Layers className="size-4 shrink-0 text-warm-600 dark:text-warm-300" />
                Sakelar instan Furigana, Romaji, skala Kanji, dan Mode Gelap
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="size-4 shrink-0 text-teal-600 dark:text-teal-400" />
                Pelacakan penguasaan per bab &amp; riwayat kuis tersimpan aman
              </li>
            </ul>

            <Suspense
              fallback={
                <div className="mt-8 flex gap-3">
                  <div className="h-12 w-52 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                  <div className="h-12 w-40 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
                </div>
              }
            >
              <HeroActionButtons />
            </Suspense>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <InteractiveDemo />
          </div>
        </div>

        {/* Bar Ringkasan Kurikulum */}
        <div className="border-t border-stone-300/75 bg-[#eae7df]/80 dark:border-slate-800/80 dark:bg-slate-900/50">
          <div className="container-page grid grid-cols-2 gap-4 py-6 sm:grid-cols-4">
            {MILESTONES.map((m) => (
              <div key={m.label} className="flex items-center gap-3.5">
                <span className="jp flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-base font-bold text-slate-900 shadow-2xs ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-white dark:ring-slate-800">
                  {m.jp}
                </span>
                <div>
                  <p className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {m.value}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{m.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Metodologi 6 Tahap Belajar Interaktif */}
      <section className="container-page py-16 md:py-24">
        <div className="max-w-2xl">
          <span className="text-xs font-bold tracking-wider text-brand-600 uppercase dark:text-brand-400">
            Alur Belajar Teruji · 30 Menit / Bab
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Enam langkah sistematis di setiap bab
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            Klik setiap tahapan di bawah untuk melihat bagaimana satu bab membawa Anda dari
            mengenal kosakata baru hingga mampu menyusun kalimat sendiri.
          </p>
        </div>

        <div className="mt-10">
          <StudyFlowShowcase />
        </div>
      </section>

      {/* Peta Jalur Level JLPT N5 & N4 */}
      <section className="border-y border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="container-page py-16 md:py-24">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Peta Kurikulum
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Dua tingkat selaras standar resmi JLPT
              </h2>
            </div>
            <Link href="/bab" className="btn-secondary self-start sm:self-auto">
              Jelajahi seluruh 50 bab
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="card flex flex-col justify-between p-7 sm:p-8">
              <div>
                <div className="flex items-center justify-between">
                  <span className="badge bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800">
                    JLPT N5 · Tingkat Dasar
                  </span>
                  <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    Bab 1 – 25
                  </span>
                </div>
                <h3 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                  Pondasi Kalimat &amp; Percakapan Harian
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Membangun dasar struktur kalimat sopan, partikel utama, waktu, kata sifat, serta
                  empat perubahan bentuk kata kerja terpenting untuk percakapan sehari-hari.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-1.5 border-t border-slate-100 pt-5 dark:border-slate-800">
                {N5_TOPICS.map((t) => (
                  <span
                    key={t}
                    className="jp rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="card flex flex-col justify-between p-7 sm:p-8">
              <div>
                <div className="flex items-center justify-between">
                  <span className="badge bg-sky-50 px-3 py-1 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800">
                    JLPT N4 · Dasar Lanjutan
                  </span>
                  <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    Bab 26 – 50
                  </span>
                </div>
                <h3 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                  Nuansa Kerja, Syarat &amp; Bahasa Hormat (Keigo)
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Memperdalam ekspresi kemampuan, niat, alasan halus, kalimat pasif &amp; kausatif,
                  hingga kesantunan dunia kerja Jepang (<em>Sonkeigo</em> &amp; <em>Kenjougo</em>).
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-1.5 border-t border-slate-100 pt-5 dark:border-slate-800">
                {N4_TOPICS.map((t) => (
                  <span
                    key={t}
                    className="jp rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Standar Keamanan & Integritas Data */}
      <section className="container-page py-16 md:py-20">
        <div className="max-w-2xl">
          <span className="text-xs font-bold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
            Arsitektur &amp; Privasi
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Keamanan akun dan integritas progres setingkat produksi
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {SECURITY_PILLARS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-6">
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Banner Pendaftaran: HANYA tampil untuk pengunjung yang BELUM login */}
      <Suspense fallback={null}>
        <GuestOnlySignupBanner />
      </Suspense>
    </>
  );
}

async function HeroActionButtons() {
  const user = await getOptionalUser();

  if (user) {
    return (
      <div className="mt-8 space-y-3">
        <p className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <span className="size-2 rounded-full bg-emerald-500" />
          Sesi aktif sebagai {user.name} — siap melanjutkan pembelajaran
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard" className="btn-primary px-6 py-3 text-base">
            <LayoutDashboard className="size-4" />
            Lanjutkan di Dashboard
            <ArrowRight className="size-4" />
          </Link>
          <Link href="/kana" className="btn-secondary px-5 py-3 text-base">
            <Languages className="size-4" />
            Latihan Huruf Kana
          </Link>
          <Link href="/bab" className="btn-ghost px-4 py-3 text-sm">
            <BookOpen className="size-4" />
            Peta 50 Bab
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link href="/daftar" className="btn-primary px-6 py-3 text-base">
        Buat Akun &amp; Mulai Belajar
        <ArrowRight className="size-4" />
      </Link>
      <Link href="/bab" className="btn-secondary px-5 py-3 text-base">
        Lihat Peta 50 Bab
      </Link>
    </div>
  );
}

async function GuestOnlySignupBanner() {
  const user = await getOptionalUser();

  // Jika pengguna sudah masuk ke akunnya, sembunyikan penuh banner ajakan daftar/login ini.
  if (user) return null;

  return (
    <section className="container-page pb-20">
      <div className="rounded-3xl bg-brand-900 px-6 py-12 text-center shadow-lg sm:px-12 sm:py-16 dark:border dark:border-slate-800 dark:bg-[#111b2b]">
        <p className="jp text-sm font-semibold text-warm-300">一歩ずつ、着実に。</p>
        <h2 className="mt-2 text-2xl font-bold text-white sm:text-4xl">
          Siap memulai perjalanan JLPT Anda hari ini?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
          Buat akun gratis dalam 30 detik untuk membuka akses kurikulum dan menyimpan seluruh
          kemajuan belajar Anda.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/daftar"
            className="btn bg-white px-6 py-3 text-base text-slate-950 hover:bg-slate-100"
          >
            Daftar Akun Gratis
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/masuk"
            className="btn border border-slate-700 bg-slate-800/70 px-6 py-3 text-base text-white hover:bg-slate-800"
          >
            Sudah Punya Akun
          </Link>
        </div>
      </div>
    </section>
  );
}
