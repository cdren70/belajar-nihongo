import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpenCheck } from "lucide-react";
import { ReferenceHandbook } from "./reference-handbook";

export const metadata: Metadata = {
  title: "Buku Saku Referensi Wajib JLPT N5",
  description:
    "Tabel referensi cepat JLPT N5: konjugasi 5 bentuk kata kerja (Gol. I–III), angka, jam, menit, hari, bulan, tanggal 1–31, 7 kata bantu bilangan (counters), dan silsilah keluarga.",
};

export default function ReferencePage() {
  return (
    <div className="container-page py-8 md:py-12">
      <div className="max-w-3xl">
        <Link
          href="/bab"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Kurikulum
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="badge gap-1.5 bg-brand-100/90 text-brand-800 ring-1 ring-brand-300/80 dark:bg-brand-900/70 dark:text-brand-200 dark:ring-brand-700">
            <BookOpenCheck className="size-3.5" />
            Lampiran Referensi · JLPT N5
          </span>
          <span className="badge bg-warm-100 text-warm-800 ring-1 ring-warm-300/80 dark:bg-warm-950/70 dark:text-warm-200 dark:ring-warm-700">
            5 Tabel Wajib · Siap Audio
          </span>
        </div>

        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
          Buku Saku Referensi Wajib JLPT N5
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Kumpulan tabel inti pendamping kurikulum Bab 1–25: perubahan 5 bentuk kata kerja,
          angka &amp; waktu, kalender lengkap, 7 kata bantu bilangan (<em>counters</em>), serta
          etika panggilan keluarga Jepang — lengkap dengan penanda bacaan khusus.
        </p>
      </div>

      <div className="mt-7">
        <ReferenceHandbook />
      </div>
    </div>
  );
}
