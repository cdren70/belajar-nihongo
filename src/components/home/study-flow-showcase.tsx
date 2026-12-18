"use client";

import { useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { SpeakButton } from "@/components/speak-button";

type StudyStep = {
  step: number;
  jpTerm: string;
  jpReading: string;
  title: string;
  duration: string;
  summary: string;
  outcomes: string[];
  sampleJp: string;
  sampleMeaning: string;
};

const STUDY_STEPS: StudyStep[] = [
  {
    step: 1,
    jpTerm: "単語",
    jpReading: "たんご",
    title: "Kosakata & Pelafalan",
    duration: "±5 menit",
    summary:
      "Kenali kosakata inti bab melalui Flashcard 3D dan audio pengucapan Jepang sebelum masuk ke struktur kalimat.",
    outcomes: [
      "Latih pendengaran lewat mode audio normal & lambat (0.7x)",
      "Uji daya ingat cepat dengan fitur sembunyikan arti Indonesia",
      "Tandai kata yang sudah hafal maupun yang perlu diulang",
    ],
    sampleJp: "かいしゃいん（会社員）",
    sampleMeaning: "Pegawai perusahaan",
  },
  {
    step: 2,
    jpTerm: "文型",
    jpReading: "ぶんけい",
    title: "Pola Kalimat (Bunkei)",
    duration: "±6 menit",
    summary:
      "Pahami rumus tata bahasa secara logis dalam bahasa Indonesia yang ringkas tanpa istilah linguistik yang membingungkan.",
    outcomes: [
      "Penanda warna otomatis untuk partikel dan perubahan kata kerja",
      "Ketuk bagian kalimat mana pun untuk membaca fungsi spesifiknya",
      "Catatan kesalahan umum pelajar Indonesia di setiap pola",
    ],
    sampleJp: "わたしは 会社員です。",
    sampleMeaning: "Saya adalah pegawai perusahaan.",
  },
  {
    step: 3,
    jpTerm: "例文",
    jpReading: "れいぶん",
    title: "Contoh Kalimat Kontekstual",
    duration: "±4 menit",
    summary:
      "Lihat bagaimana pola tata bahasa dipakai dalam tanya-jawab sehari-hari, kalimat negatif, dan bentuk lampau.",
    outcomes: [
      "Sakelar instan Furigana & Romaji untuk melatih kemandirian baca",
      "Tiga tingkat ukuran huruf Jepang agar detail Kanji terlihat jelas",
      "Audio per kalimat untuk latihan membayang suara (shadowing)",
    ],
    sampleJp: "サントスさんも 会社員ですか。",
    sampleMeaning: "Apakah Sdr. Santos juga pegawai perusahaan?",
  },
  {
    step: 4,
    jpTerm: "会話",
    jpReading: "かいわ",
    title: "Percakapan Situasional (Kaiwa)",
    duration: "±5 menit",
    summary:
      "Simak dialog utuh di lingkungan kantor, kampus, atau stasiun Jepang menggunakan pemutar balon percakapan berurutan.",
    outcomes: [
      "Pemutaran berurutan otomatis dengan sorotan baris aktif",
      "Mode Latihan Dengar untuk menyembunyikan terjemahan sementara",
      "Memahami nuansa ungkapan sopan alami orang Jepang",
    ],
    sampleJp: "はじめまして。どうぞよろしくお願いします。",
    sampleMeaning: "Perkenalkan. Mohon bimbingan dan kerja samanya.",
  },
  {
    step: 5,
    jpTerm: "漢字",
    jpReading: "かんじ",
    title: "Kanji Bertahap per Bab",
    duration: "±5 menit",
    summary:
      "Cicil 4–7 huruf Kanji baru yang langsung berkaitan dengan kosakata bab tersebut agar tidak terasa membebani.",
    outcomes: [
      " Ringkasan bacaan Onyomi, Kunyomi, dan jumlah goresan",
      "Tips jembatan keledai (mnemonik) visual yang mudah diingat",
      "Contoh gabungan kata nyata beserta audio pelafalannya",
    ],
    sampleJp: "社 · 会 · 学 · 生 · 先",
    sampleMeaning: "Kanji dasar kehidupan kampus & dunia kerja",
  },
  {
    step: 6,
    jpTerm: "試験",
    jpReading: "しけん",
    title: "Evaluasi & Kuis Bab",
    duration: "±5 menit",
    summary:
      "Tutup sesi belajar dengan latihan pilihan ganda dan menyusun potongan kata/partikel menjadi kalimat utuh.",
    outcomes: [
      "Penilaian akurat di sisi server dengan rekap skor otomatis",
      "Pembahasan mendalam mengapa suatu partikel benar atau keliru",
      "Tercatat langsung ke cincin penguasaan JLPT di Dashboard Anda",
    ],
    sampleJp: "［わたし］＋［は］＋［学生］＋［です］",
    sampleMeaning: "Latihan menyusun struktur kalimat aktif",
  },
];

export function StudyFlowShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = STUDY_STEPS[activeIdx] ?? STUDY_STEPS[0]!;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Daftar 6 tahap di kiri (1 kolom di HP kecil, 2-3 kolom di tablet, 1 kolom vertikal di desktop) */}
      <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
        {STUDY_STEPS.map((item, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`flex cursor-pointer items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all ${
                active
                  ? "border-slate-900 bg-slate-900 text-white shadow-sm dark:border-white dark:bg-white dark:text-slate-950"
                  : "border-stone-200 bg-white text-slate-700 hover:border-stone-300 hover:bg-warm-50 hover:text-slate-950 dark:border-slate-800 dark:bg-[#111824] dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              }`}
            >
              <span
                className={`jp flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                  active
                    ? "bg-white/15 text-white dark:bg-slate-900/10 dark:text-slate-950"
                    : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                {item.jpTerm}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-[11px] font-semibold ${
                    active ? "text-slate-300 dark:text-slate-600" : "text-slate-400"
                  }`}
                >
                  Tahap {item.step} · {item.duration}
                </p>
                <p className="truncate text-sm font-bold">{item.title}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Panel detail interaktif di kanan */}
      <div className="card flex min-w-0 flex-col justify-between p-6 sm:p-8 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="badge gap-1.5 bg-brand-50 px-3 py-1 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:ring-brand-800">
              <Sparkles className="size-3.5" />
              Tahap {current.step} dari 6 · <span className="jp">{current.jpTerm}</span>（
              <span className="jp">{current.jpReading}</span>）
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Estimasi belajar: {current.duration}
            </span>
          </div>

          <h3 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
            {current.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
            {current.summary}
          </p>

          <ul className="mt-5 space-y-2.5">
            {current.outcomes.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-7 flex flex-col gap-3 rounded-2xl border border-stone-200/90 bg-warm-50/90 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-950/70">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Cuplikan Materi Tahap {current.step}
            </p>
            <p className="jp mt-1 break-words text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
              {current.sampleJp}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {current.sampleMeaning}
            </p>
          </div>
          <SpeakButton text={current.sampleJp.replace(/[［］＋・（）]/g, " ")} label="Dengar" size="md" />
        </div>
      </div>
    </div>
  );
}
