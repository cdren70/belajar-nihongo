"use client";

import { useState } from "react";
import { BookOpen, Layers, MessageSquare, Sparkles } from "lucide-react";
import { ReadingToolbar } from "@/components/learning/reading-toolbar";
import { JapaneseText, type JpSegment } from "@/components/learning/japanese-text";
import { FlashcardDeck } from "@/components/learning/flashcard-deck";
import { KaiwaPlayer } from "@/components/learning/kaiwa-player";
import { QuizEngine } from "@/components/learning/quiz-engine";
import { SpeakButton } from "@/components/speak-button";
import { gradeLandingDemoQuiz } from "@/app/bab/actions";
import type {
  KaiwaDialogue,
  PublicQuizQuestion,
  VocabItem,
} from "@/content/types";

const DEMO_SENTENCE: JpSegment[] = [
  { t: "私", f: "わたし", role: "noun", note: "Kata ganti orang pertama sopan: 'saya'." },
  {
    t: "は",
    role: "particle",
    note: "Partikel penanda topik kalimat (ditulis は tetapi dibaca 'wa').",
  },
  {
    t: "インドネシア",
    role: "noun",
    note: "Kata serapan nama negara ditulis menggunakan huruf Katakana.",
  },
  {
    t: "の",
    role: "particle",
    note: "Partikel penghubung kata benda yang menyatakan asal atau kepemilikan.",
  },
  { t: "学生", f: "がくせい", role: "noun", note: "Kata benda: 'pelajar' atau 'mahasiswa'." },
  {
    t: "です",
    role: "pattern",
    note: "Kopula penutup kalimat positif bentuk sopan ('adalah ...').",
  },
  { t: "。" },
];

const DEMO_VOCAB: VocabItem[] = [
  {
    id: "v1",
    kana: "わたし",
    kanji: "私",
    romaji: "watashi",
    arti: "Saya",
    jenis: "Pronomina",
    pitch: 0,
    catatan: "Bentuk sopan standar untuk pria maupun wanita.",
  },
  {
    id: "v2",
    kana: "がくせい",
    kanji: "学生",
    romaji: "gakusei",
    arti: "Pelajar / Mahasiswa",
    jenis: "Kata Benda",
    pitch: 0,
    catatan: "Umumnya merujuk pada mahasiswa perguruan tinggi.",
  },
  {
    id: "v3",
    kana: "エンジニア",
    romaji: "enjinia",
    arti: "Insinyur / Teknisi",
    jenis: "Kata Benda (Katakana)",
    pitch: 3,
    catatan: "Kata serapan dari bahasa Inggris 'engineer'.",
  },
];

const DEMO_KAIWA: KaiwaDialogue = {
  judul: "Perkenalan Pertama di Kantor",
  konteks: "Budi memperkenalkan diri kepada rekan kerja barunya, Tanaka.",
  baris: [
    {
      id: "k1",
      speaker: "Budi",
      peran: "Staf Baru",
      side: "left",
      plainJp: "はじめまして。ブディです。どうぞよろしくおねがいします。",
      romaji: "Hajimemashite. Budi desu. Douzo yoroshiku onegaishimasu.",
      arti: "Perkenalkan. Saya Budi. Mohon bimbingannya.",
      segments: [
        { t: "はじめまして。ブディ" },
        { t: "です", role: "pattern" },
        { t: "。どうぞよろしくお" },
        { t: "願", f: "ねが" },
        { t: "いします。" },
      ],
    },
    {
      id: "k2",
      speaker: "Tanaka",
      peran: "Senior",
      side: "right",
      plainJp: "こちらこそ。たなかです。よろしくおねがいします。",
      romaji: "Kochira koso. Tanaka desu. Yoroshiku onegaishimasu.",
      arti: "Sama-sama. Saya Tanaka. Senang bekerja sama dengan Anda.",
      segments: [
        { t: "こちらこそ。" },
        { t: "田中", f: "たなか" },
        { t: "です", role: "pattern" },
        { t: "。よろしくお" },
        { t: "願", f: "ねが" },
        { t: "いします。" },
      ],
    },
  ],
};

const DEMO_QUIZ: PublicQuizQuestion[] = [
  {
    id: "demo-1",
    type: "multiple_choice",
    prompt: "Partikel manakah yang tepat untuk menandai topik kalimat 'Saya adalah mahasiswa'?",
    promptJp: "わたし（　）がくせいです。",
    options: [
      { origIndex: 0, text: "は (wa)" },
      { origIndex: 1, text: "を (o)" },
      { origIndex: 2, text: "に (ni)" },
      { origIndex: 3, text: "で (de)" },
    ],
  },
  {
    id: "demo-2",
    type: "sentence_order",
    prompt: "Susun menjadi kalimat: 'Sdr. Tanaka adalah insinyur.'",
    tokens: ["です", "エンジニア", "は", "たなかさん"],
  },
];

type DemoTab = "pola" | "flashcard" | "kaiwa" | "kuis";

export function InteractiveDemo() {
  const [tab, setTab] = useState<DemoTab>("pola");
  const [selectedSegment, setSelectedSegment] = useState<JpSegment>(DEMO_SENTENCE[1]!);

  return (
    <div className="card overflow-hidden border-slate-200/90 shadow-lg dark:border-slate-800">
      {/* Bar atas jendela studio */}
      <div className="border-b border-stone-200 bg-warm-50/90 px-4 py-3 dark:border-slate-800 dark:bg-[#141d2c]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-brand-600 dark:bg-brand-300" />
            <span className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-200">
              Studio Interaktif · Cuplikan Bab 1
            </span>
          </div>
          <span className="badge bg-teal-50 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
            JLPT N5 · Aktif
          </span>
        </div>

        {/* Pilihan fitur demo */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="tablist">
          {(
            [
              { id: "pola", label: "Pola Kalimat", icon: BookOpen },
              { id: "flashcard", label: "Flashcard 3D", icon: Layers },
              { id: "kaiwa", label: "Kaiwa Bersuara", icon: MessageSquare },
              { id: "kuis", label: "Kuis Server", icon: Sparkles },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-brand-700 text-white shadow-2xs dark:bg-brand-300 dark:text-slate-950"
                    : "bg-white text-slate-600 hover:bg-stone-100 hover:text-slate-900 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pengaturan bacaan real-time tanpa kotak ganda */}
      <div className="border-b border-stone-100 bg-white px-5 py-3 dark:border-slate-800/80 dark:bg-[#111824]">
        <ReadingToolbar compact borderless />
      </div>

      {/* Ruang demo */}
      <div className="p-5 sm:p-6">
        {tab === "pola" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="jp rounded-lg bg-slate-100 px-3 py-1 text-sm font-bold text-slate-900 dark:bg-slate-800 dark:text-white">
                N₁ は N₂ です
              </span>
              <SpeakButton
                text="わたしはインドネシアのがくせいです。"
                label="Putar Suara"
                size="md"
              />
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/70">
              <JapaneseText
                segments={DEMO_SENTENCE}
                romaji="Watashi wa Indoneshia no gakusei desu."
                size="xl"
                onSelectNote={(seg) => setSelectedSegment(seg)}
                activeSegmentText={selectedSegment?.t}
              />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                &ldquo;Saya adalah pelajar dari Indonesia.&rdquo;
              </p>
            </div>

            <div className="rounded-xl border border-brand-200 bg-brand-50/80 p-3.5 text-xs leading-relaxed dark:border-brand-700 dark:bg-brand-950/80">
              <p className="font-bold text-brand-800 dark:text-brand-200">
                Ketuk bagian kalimat di atas · Aktif:{" "}
                <span className="jp rounded bg-white px-1.5 py-0.5 text-slate-900 dark:bg-slate-900 dark:text-white">
                  {selectedSegment.t}
                </span>
              </p>
              <p className="mt-1 text-slate-700 dark:text-slate-200">{selectedSegment.note}</p>
            </div>
          </div>
        )}

        {tab === "flashcard" && <FlashcardDeck items={DEMO_VOCAB} compact />}

        {tab === "kaiwa" && <KaiwaPlayer dialogue={DEMO_KAIWA} compact />}

        {tab === "kuis" && (
          <QuizEngine
            questions={DEMO_QUIZ}
            onSubmitAnswers={(answers) => gradeLandingDemoQuiz(answers)}
          />
        )}
      </div>
    </div>
  );
}
