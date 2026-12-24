"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  FileText,
  Languages,
  Lightbulb,
  Lock,
  MessageSquare,
  PenTool,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import type {
  ChapterSectionId,
  PublicChapterContent,
} from "@/content/types";
import { ReadingToolbar } from "./reading-toolbar";
import { JapaneseText, type JpSegment } from "./japanese-text";
import { FlashcardDeck } from "./flashcard-deck";
import { SpeakButton } from "@/components/speak-button";

const TabPanelSkeleton = () => (
  <div className="card space-y-4 p-6">
    <div className="skeleton h-5 w-44 rounded-lg" />
    <div className="skeleton h-24 w-full rounded-xl" />
    <div className="skeleton h-24 w-full rounded-xl" />
  </div>
);

const KaiwaPlayer = dynamic(
  () => import("./kaiwa-player").then((m) => m.KaiwaPlayer),
  { loading: TabPanelSkeleton },
);

const QuizEngine = dynamic(
  () => import("./quiz-engine").then((m) => m.QuizEngine),
  { loading: TabPanelSkeleton },
);

const KanjiPracticeModal = dynamic(
  () => import("./kanji-canvas").then((m) => m.KanjiPracticeModal),
  { ssr: false },
);
import {
  markChapterSectionDone,
  startNewChapterQuiz,
  submitChapterQuiz,
} from "@/app/bab/actions";
import { PASSING_SCORE_PERCENT } from "@/lib/quiz-rules";

const TABS: { id: ChapterSectionId; label: string; jpIcon: string; icon: typeof BookOpen }[] = [
  { id: "kosakata", label: "Kosakata", jpIcon: "語", icon: Languages },
  { id: "pola", label: "Pola Kalimat", jpIcon: "文", icon: BookOpen },
  { id: "contoh", label: "Contoh", jpIcon: "例", icon: FileText },
  { id: "kaiwa", label: "Kaiwa", jpIcon: "話", icon: MessageSquare },
  { id: "kanji", label: "Kanji", jpIcon: "字", icon: FileText },
  { id: "kuis", label: "Final Quiz", jpIcon: "試", icon: Sparkles },
];

type ActiveInlineNote = {
  sentenceId: string;
  segment: JpSegment;
};

export function ChapterWorkspace({
  chapter,
  initialCompletedSections,
  unitTryoutPassed = true,
}: {
  chapter: PublicChapterContent;
  initialCompletedSections: string[];
  unitTryoutPassed?: boolean;
}) {
  const isEndOfUnit = chapter.bab % 5 === 0;
  const currentUnitId = Math.ceil(chapter.bab / 5);
  const needsUnitTryoutNext = isEndOfUnit && !unitTryoutPassed;
  const [activeTab, setActiveTab] = useState<ChapterSectionId>("kosakata");
  const [completed, setCompleted] = useState<Set<string>>(
    () => new Set(initialCompletedSections),
  );
  const [activeNote, setActiveNote] = useState<ActiveInlineNote | null>(null);
  const [practiceKanjiIdx, setPracticeKanjiIdx] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileReadingOpen, setMobileReadingOpen] = useState(false);
  const mobileDropdownRef = useRef<HTMLDivElement>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const currentIdx = TABS.findIndex((t) => t.id === activeTab);
  const activeTabMeta = TABS[currentIdx] ?? TABS[0]!;
  const prevTab = currentIdx > 0 ? TABS[currentIdx - 1] : null;
  const nextTab = currentIdx < TABS.length - 1 ? TABS[currentIdx + 1] : null;
  const percent = Math.min(100, Math.round((completed.size / TABS.length) * 100));

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (mobileDropdownRef.current && !mobileDropdownRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  const switchTab = (nextId: ChapterSectionId) => {
    setActiveTab(nextId);
    setActiveNote(null);
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const showBanner = (type: "success" | "error", text: string) => {
    setStatusBanner({ type, text });
    if (type === "success") {
      window.setTimeout(() => {
        setStatusBanner((curr) => (curr?.text === text ? null : curr));
      }, 3500);
    }
  };

  const handleMarkDone = (section: ChapterSectionId, advanceTo?: ChapterSectionId) => {
    startTransition(async () => {
      const res = await markChapterSectionDone({
        chapter: chapter.bab,
        section,
      });
      if (res.ok && res.completedSections) {
        setCompleted(new Set(res.completedSections));
        showBanner("success", "Progres bagian tersimpan ke akun Anda.");
        if (advanceTo) switchTab(advanceTo);
      } else {
        showBanner(
          "error",
          res.error ??
            "Gagal menyimpan progres. Pastikan Anda sudah menjalankan supabase/schema.sql terbaru.",
        );
      }
    });
  };

  const handleSelectSentenceNote = (sentenceId: string, segment: JpSegment) => {
    setActiveNote((prev) =>
      prev?.sentenceId === sentenceId && prev.segment.t === segment.t
        ? null
        : { sentenceId, segment },
    );
  };

  return (
    <div className="space-y-6">
      {/* ===== NAVIGASI KHUSUS NON-PC (< lg): Dropdown Bagian + Toggle Tampilan Hemat Ruang ===== */}
      <div
        ref={mobileDropdownRef}
        className="sticky top-16 z-30 -mx-4 border-b border-stone-300/80 bg-[#f1efe9]/96 px-4 py-2.5 backdrop-blur-md sm:mx-0 sm:rounded-2xl sm:border lg:hidden dark:border-slate-800 dark:bg-[#0b1019]/95"
      >
        <div className="flex items-center gap-2">
          {/* Tombol Dropdown Pemilih 6 Bagian Bab */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen((v) => !v);
              setMobileReadingOpen(false);
            }}
            aria-expanded={mobileMenuOpen}
            aria-haspopup="listbox"
            className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-xl border border-stone-200/90 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-900 shadow-2xs transition-colors hover:border-brand-300 dark:border-slate-800 dark:bg-[#111824] dark:text-white dark:hover:border-brand-600"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="jp flex size-6 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-[11px] font-bold text-white dark:bg-brand-300 dark:text-slate-950">
                {activeTabMeta.jpIcon}
              </span>
              <span className="truncate text-sm font-bold">{activeTabMeta.label}</span>
              {completed.has(activeTabMeta.id) && (
                <CheckCircle2 className="size-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
              )}
            </span>

            <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>
                {currentIdx + 1}/{TABS.length}
              </span>
              <ChevronDown
                className={`size-4 transition-transform duration-150 ${
                  mobileMenuOpen ? "rotate-180" : ""
                }`}
              />
            </span>
          </button>

          {/* Tombol Buka/Tutup Pengaturan Bacaan (Furigana, Romaji, Font, Suara) */}
          <button
            type="button"
            onClick={() => {
              setMobileReadingOpen((v) => !v);
              setMobileMenuOpen(false);
            }}
            aria-expanded={mobileReadingOpen}
            aria-label="Pengaturan tampilan bacaan"
            className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors ${
              mobileReadingOpen
                ? "border-brand-700 bg-brand-700 text-white dark:border-brand-300 dark:bg-brand-300 dark:text-slate-950"
                : "border-stone-200/90 bg-white text-slate-700 hover:bg-warm-50 dark:border-slate-800 dark:bg-[#111824] dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <SlidersHorizontal className="size-3.5" />
            <span>Tampilan</span>
          </button>
        </div>

        {/* Panel Dropdown Daftar 6 Bagian */}
        {mobileMenuOpen && (
          <div
            role="listbox"
            aria-label="Pilih bagian bab"
            className="mt-2.5 overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-[#111824]"
          >
            <div className="mb-2 flex items-center justify-between gap-3 border-b border-stone-100 px-2.5 pb-2 text-[11px] dark:border-slate-800">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Progres Bab {chapter.bab}: {percent}% ({completed.size}/{TABS.length})
              </span>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              {TABS.map((tab, idx) => {
                const active = activeTab === tab.id;
                const isDone = completed.has(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => switchTab(tab.id)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                      active
                        ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
                        : "text-slate-700 hover:bg-warm-50 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`jp flex size-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${
                          active
                            ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-950"
                            : "bg-stone-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {tab.jpIcon}
                      </span>
                      <span className="truncate">
                        {idx + 1}. {tab.label}
                      </span>
                    </span>

                    {isDone ? (
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold ${
                          active
                            ? "text-teal-200 dark:text-teal-800"
                            : "text-teal-600 dark:text-teal-400"
                        }`}
                      >
                        <CheckCircle2 className="size-3.5" />
                        Tuntas
                      </span>
                    ) : (
                      <span
                        className={`shrink-0 text-[11px] ${
                          active ? "text-white/75 dark:text-slate-700" : "text-slate-400"
                        }`}
                      >
                        {tab.id === "kuis" ? `≥ ${PASSING_SCORE_PERCENT}%` : "Belum"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Panel Pengaturan Bacaan Buka-Tutup Khusus Mobile */}
        {mobileReadingOpen && (
          <div className="mt-2.5 rounded-2xl border border-stone-200 bg-white p-3 shadow-lg dark:border-slate-800 dark:bg-[#111824]">
            <ReadingToolbar compact borderless />
          </div>
        )}
      </div>

      {/* Bar Status / Aksi Ringkas di Non-PC (< lg) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-stone-200/85 bg-white px-3.5 py-2.5 text-xs lg:hidden dark:border-slate-800/90 dark:bg-[#111824]">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-600 dark:text-slate-300">
            Progres {percent}% ({completed.size}/{TABS.length})
          </span>
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {statusBanner ? (
          <span
            role={statusBanner.type === "error" ? "alert" : "status"}
            className={`inline-flex items-center gap-1.5 font-semibold ${
              statusBanner.type === "error"
                ? "text-red-700 dark:text-red-300"
                : "text-teal-700 dark:text-teal-300"
            }`}
          >
            {statusBanner.type === "error" ? (
              <AlertCircle className="size-3.5 shrink-0" />
            ) : (
              <CheckCircle2 className="size-3.5 shrink-0" />
            )}
            {statusBanner.text}
          </span>
        ) : activeTab === "kuis" ? (
          completed.has("kuis") ? (
            <span className="badge gap-1 bg-teal-50 px-2.5 py-0.5 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
              <CheckCircle2 className="size-3.5" />
              Lulus (≥ {PASSING_SCORE_PERCENT}%)
            </span>
          ) : (
            <span className="badge bg-brand-50 px-2.5 py-0.5 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
              Syarat ≥ {PASSING_SCORE_PERCENT}%
            </span>
          )
        ) : completed.has(activeTab) ? (
          <span className="badge gap-1 bg-teal-50 px-2.5 py-0.5 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
            <CheckCircle2 className="size-3.5" />
            Tuntas
          </span>
        ) : (
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleMarkDone(activeTab)}
            className="btn-secondary shrink-0 whitespace-nowrap px-2.5 py-1.5 text-xs"
          >
            <Check className="size-3.5 text-teal-600 dark:text-teal-400" />
            {isPending ? "Menyimpan…" : "Tandai Selesai"}
          </button>
        )}
      </div>

      {/* ===== NAVIGASI KHUSUS PC / DESKTOP (lg+): Bar 6 Tab Sticky + Pengaturan Bacaan Sebaris ===== */}
      <div className="sticky top-16 z-30 hidden rounded-2xl border border-stone-300/85 bg-white/95 px-4 py-3 shadow-xs backdrop-blur-md lg:block dark:border-slate-800 dark:bg-[#111824]/95">
        <div className="flex items-center justify-between gap-4">
          <div
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto"
            role="tablist"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              const isDone = completed.has(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchTab(tab.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "bg-brand-700 text-white shadow-2xs dark:bg-brand-300 dark:text-slate-950"
                      : "text-slate-700 hover:bg-stone-200/75 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  }`}
                >
                  <span className="jp text-xs opacity-80">{tab.jpIcon}</span>
                  <span>{tab.label}</span>
                  {isDone && (
                    <CheckCircle2
                      className={`size-3.5 shrink-0 ${
                        active ? "text-teal-200 dark:text-teal-800" : "text-teal-700 dark:text-teal-400"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2.5 border-l border-stone-300/80 pl-4 dark:border-slate-800">
            <div className="h-2 w-20 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="whitespace-nowrap text-xs font-bold text-slate-700 dark:text-slate-300">
              {completed.size}/{TABS.length} · {percent}%
            </span>
          </div>
        </div>
      </div>

      {/* Bar Pengaturan Bacaan & Status Bagian Khusus PC (lg+) */}
      <div className="card hidden items-center justify-between gap-3 px-4 py-3 lg:flex">
        <ReadingToolbar compact borderless />

        <div className="flex items-center justify-end gap-3 text-xs">
          {statusBanner ? (
            <span
              role={statusBanner.type === "error" ? "alert" : "status"}
              className={`inline-flex items-center gap-1.5 font-semibold ${
                statusBanner.type === "error"
                  ? "text-red-700 dark:text-red-300"
                  : "text-teal-700 dark:text-teal-300"
              }`}
            >
              {statusBanner.type === "error" ? (
                <AlertCircle className="size-3.5 shrink-0" />
              ) : (
                <CheckCircle2 className="size-3.5 shrink-0" />
              )}
              {statusBanner.text}
            </span>
          ) : activeTab === "kuis" ? (
            completed.has("kuis") ? (
              <span className="badge gap-1 bg-teal-100/80 px-3 py-1 text-teal-800 ring-1 ring-teal-300/90 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
                <CheckCircle2 className="size-3.5" />
                Final Quiz Lulus (≥ {PASSING_SCORE_PERCENT}%)
              </span>
            ) : (
              <span className="badge gap-1 bg-brand-100/85 px-3 py-1 text-brand-800 ring-1 ring-brand-300/90 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
                Syarat Lulus: ≥ {PASSING_SCORE_PERCENT}%
              </span>
            )
          ) : completed.has(activeTab) ? (
            <span className="badge gap-1 bg-teal-100/80 px-3 py-1 text-teal-800 ring-1 ring-teal-300/90 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
              <CheckCircle2 className="size-3.5" />
              Bagian Ini Tuntas
            </span>
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleMarkDone(activeTab)}
              className="btn-secondary shrink-0 whitespace-nowrap px-3 py-1.5 text-xs"
            >
              <Check className="size-3.5 text-teal-600 dark:text-teal-400" />
              {isPending ? "Menyimpan…" : "Tandai Bagian Ini Selesai"}
            </button>
          )}
        </div>
      </div>

      {/* Isi Tab Aktif */}
      {activeTab === "kosakata" && <FlashcardDeck items={chapter.kosakata} />}

      {activeTab === "pola" && (
        <div className="space-y-5">
          {chapter.ringkasanCepat && chapter.ringkasanCepat.length > 0 && (
            <section className="card border-brand-300/70 bg-gradient-to-br from-brand-50/75 via-white to-warm-50/70 p-5 dark:border-brand-800/70 dark:from-brand-950/50 dark:via-[#111824] dark:to-slate-950/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950">
                    <Lightbulb className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                      Ringkasan Cepat Inti Bab {chapter.bab}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Peta rumus 30 detik sebelum mengerjakan latihan atau Final Quiz
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/referensi"
                    className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-brand-800 ring-1 ring-brand-300/90 transition hover:bg-brand-50 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700 dark:hover:bg-brand-800"
                  >
                    Buku Saku N5
                    <ArrowRight className="size-3" />
                  </Link>
                  <span className="badge bg-white/90 text-brand-800 ring-1 ring-brand-200 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
                    Cheat Sheet
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {chapter.ringkasanCepat.map((item) => (
                  <div
                    key={item.judul}
                    className="rounded-xl border border-stone-200/90 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-950/70"
                  >
                    <p className="text-xs font-bold text-brand-800 dark:text-brand-300">
                      {item.judul}
                    </p>
                    <p className="jp mt-1 rounded-lg bg-warm-50 px-2.5 py-1.5 text-sm font-bold text-slate-950 ring-1 ring-stone-200/80 dark:bg-slate-900 dark:text-white dark:ring-slate-800">
                      {item.rumus}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.tips}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <p className="text-xs text-slate-600 dark:text-slate-400">
            Tips: Ketuk kata atau partikel yang ditandai warna pada contoh kalimat untuk melihat
            penjelasan tata bahasanya tepat di bawah kalimat tersebut.
          </p>
          {chapter.polaKalimat.map((p, idx) => (
            <article key={p.id} className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
                  Pola {idx + 1}
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {p.artiSingkat}
                </span>
              </div>

              <p className="jp mt-3 rounded-xl bg-warm-50 px-4 py-3 text-xl font-bold text-slate-900 ring-1 ring-stone-200/70 dark:bg-slate-950 dark:text-white dark:ring-slate-800">
                {p.pola}
              </p>

              <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {p.penjelasan}
              </p>

              {p.catatan && (
                <div className="mt-3 rounded-xl border border-warm-200 bg-warm-50 px-4 py-2.5 text-xs text-warm-700 dark:border-warm-700/60 dark:bg-warm-950/70 dark:text-warm-200">
                  <strong>Catatan:</strong> {p.catatan}
                </div>
              )}

              <div className="mt-5 space-y-3 border-t border-stone-100 pt-4 dark:border-slate-800">
                {p.contoh.map((c) => {
                  const inlineNote =
                    activeNote?.sentenceId === c.id ? activeNote.segment : null;
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl bg-warm-50/70 p-3.5 dark:bg-slate-950/70"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <JapaneseText
                            segments={c.segments}
                            romaji={c.romaji}
                            onSelectNote={(seg) => handleSelectSentenceNote(c.id, seg)}
                            activeSegmentText={inlineNote?.t}
                          />
                          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                            {c.arti}
                          </p>
                        </div>
                        <SpeakButton text={c.plainJp} />
                      </div>

                      {inlineNote?.note && (
                        <InlineNoteCard
                          segment={inlineNote}
                          onClose={() => setActiveNote(null)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}

      {activeTab === "contoh" && (
        <div className="grid gap-4">
          {chapter.contohKalimat.map((c, idx) => {
            const inlineNote =
              activeNote?.sentenceId === c.id ? activeNote.segment : null;
            return (
              <div key={c.id} className="card p-5">
                <div className="flex items-start justify-between gap-3 sm:gap-4">
                  <div className="flex min-w-0 flex-1 gap-3.5">
                    <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700 dark:bg-brand-900/80 dark:text-brand-200">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <JapaneseText
                        segments={c.segments}
                        romaji={c.romaji}
                        onSelectNote={(seg) => handleSelectSentenceNote(c.id, seg)}
                        activeSegmentText={inlineNote?.t}
                      />
                      <p className="mt-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                        {c.arti}
                      </p>
                    </div>
                  </div>
                  <SpeakButton text={c.plainJp} />
                </div>

                {inlineNote?.note && (
                  <InlineNoteCard
                    segment={inlineNote}
                    onClose={() => setActiveNote(null)}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === "kaiwa" && <KaiwaPlayer dialogue={chapter.percakapan} />}

      {activeTab === "kanji" && (
        <div className="space-y-4">
          {/* Banner Studio Latihan Menulis Kanji */}
          <div className="card flex flex-wrap items-center justify-between gap-3 border-brand-300/70 bg-gradient-to-br from-brand-50/75 via-white to-warm-50/70 p-4 dark:border-brand-800/70 dark:from-brand-950/50 dark:via-[#111824] dark:to-slate-950/60 sm:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950">
                <PenTool className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                  Latihan Menulis Kanji Interaktif
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Praktik urutan goresan resmi langsung di layar (Mode Jiplak, Panduan, & Uji Ingatan).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPracticeKanjiIdx(0)}
              className="btn-primary shrink-0 px-4 py-2 text-xs"
            >
              <PenTool className="size-3.5" />
              Mulai Latihan Tulis ({chapter.kanji.length} Kanji)
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {chapter.kanji.map((k, idx) => (
              <div key={k.karakter} className="card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start gap-4">
                    <button
                      type="button"
                      onClick={() => setPracticeKanjiIdx(idx)}
                      title={`Latihan menulis Kanji ${k.karakter}`}
                      className="jp flex size-16 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-brand-700 text-3xl font-bold text-white transition hover:bg-brand-800 active:scale-95 dark:bg-brand-300 dark:text-slate-950 dark:hover:bg-brand-200"
                    >
                      {k.karakter}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          {k.arti}
                        </h3>
                        <span className="badge bg-stone-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {k.goresan} goresan
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        <strong>On:</strong>{" "}
                        <span className="jp">{k.onyomi.join("・") || "–"}</span> ·{" "}
                        <strong>Kun:</strong>{" "}
                        <span className="jp">{k.kunyomi.join("・") || "–"}</span>
                      </p>
                      {k.tips && (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                          {k.tips}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-stone-100 pt-3 dark:border-slate-800">
                    {k.contohKata.map((ck) => (
                      <div
                        key={ck.kata}
                        className="flex items-center justify-between gap-2 rounded-xl bg-warm-50 px-3 py-2 text-xs dark:bg-slate-950"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="jp text-sm font-bold text-slate-900 dark:text-white">
                            {ck.kata}
                          </span>{" "}
                          <span className="jp text-slate-500">（{ck.baca}）</span>
                          <span className="ml-1.5 text-slate-600 dark:text-slate-300">
                            — {ck.arti}
                          </span>
                        </div>
                        <SpeakButton text={ck.baca} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 border-t border-stone-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setPracticeKanjiIdx(idx)}
                    className="btn-secondary w-full justify-center py-2 text-xs font-semibold text-brand-800 dark:text-brand-200"
                  >
                    <PenTool className="size-3.5" />
                    Latihan Tulis「<span className="jp">{k.karakter}</span>」
                  </button>
                </div>
              </div>
            ))}
          </div>

          {practiceKanjiIdx !== null && (
            <KanjiPracticeModal
              kanjiList={chapter.kanji}
              initialIndex={practiceKanjiIdx}
              onClose={() => setPracticeKanjiIdx(null)}
            />
          )}
        </div>
      )}

      {activeTab === "kuis" && (
        <QuizEngine
          questions={chapter.kuis}
          bankSize={chapter.quizBankSize}
          isFinalQuiz
          alreadyPassed={completed.has("kuis")}
          nextChapterHref={
            needsUnitTryoutNext
              ? `/bab/tryout/${currentUnitId}`
              : chapter.bab < 50
                ? `/bab/${chapter.bab + 1}`
                : undefined
          }
          nextChapterNumber={
            !needsUnitTryoutNext && chapter.bab < 50 ? chapter.bab + 1 : undefined
          }
          nextActionLabel={
            needsUnitTryoutNext
              ? `Lanjut ke Mini-Tryout Unit ${currentUnitId}`
              : undefined
          }
          nextActionNote={
            needsUnitTryoutNext
              ? `Selamat! Seluruh bab Unit ${currentUnitId} tuntas. Selesaikan Mini-Tryout Unit ${currentUnitId} (≥ ${PASSING_SCORE_PERCENT}%) untuk membuka Bab ${chapter.bab + 1}.`
              : undefined
          }
          onReviewMaterial={() => switchTab("pola")}
          onDrawNewQuestions={(previousIds) =>
            startNewChapterQuiz({
              chapter: chapter.bab,
              previousQuestionIds: previousIds,
            })
          }
          onSubmitAnswers={async (answers) => {
            const res = await submitChapterQuiz({
              chapter: chapter.bab,
              answers,
            });
            if (!res.error && res.passed) {
              setCompleted((prev) => new Set(prev).add("kuis"));
              showBanner(
                "success",
                needsUnitTryoutNext
                  ? `Lulus Final Quiz (${res.percent}%)! Mini-Tryout Unit ${currentUnitId} kini terbuka.`
                  : `Lulus Final Quiz (${res.percent}%)! Bab ${chapter.bab + 1} kini terbuka.`,
              );
            } else if (!res.error && res.passed === false) {
              showBanner(
                "error",
                `Skor ${res.percent}% — butuh minimal ${PASSING_SCORE_PERCENT}% (${res.minCorrectNeeded}/${res.total} benar) untuk lulus.`,
              );
            }
            return res;
          }}
        />
      )}

      {/* Bilah Navigasi Lanjut di Bagian Bawah Tiap Tab */}
      <div className="card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
        <div>
          {prevTab ? (
            <button
              type="button"
              onClick={() => switchTab(prevTab.id)}
              className="btn-secondary text-xs"
            >
              <ChevronLeft className="size-4" />
              Kembali ke {prevTab.label}
            </button>
          ) : (
            <span className="text-xs font-medium text-slate-400">
              Langkah 1 dari {TABS.length} · Mulai dari kosakata inti
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {nextTab ? (
            completed.has(activeTab) ? (
              <button
                type="button"
                onClick={() => switchTab(nextTab.id)}
                className="btn-primary text-xs sm:text-sm"
              >
                Lanjut ke {nextTab.label}
                <ArrowRight className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleMarkDone(activeTab, nextTab.id)}
                className="btn-primary text-xs sm:text-sm"
              >
                <Check className="size-4" />
                {isPending ? "Menyimpan…" : `Selesai & Lanjut ke ${nextTab.label}`}
                <ArrowRight className="size-4" />
              </button>
            )
          ) : (
            chapter.bab < 50 &&
            (completed.has("kuis") ? (
              needsUnitTryoutNext ? (
                <Link
                  href={`/bab/tryout/${currentUnitId}`}
                  className="btn-primary text-xs sm:text-sm"
                >
                  Kerjakan Mini-Tryout Unit {currentUnitId}
                  <ArrowRight className="size-4" />
                </Link>
              ) : (
                <Link href={`/bab/${chapter.bab + 1}`} className="btn-primary text-xs sm:text-sm">
                  Lanjut ke Bab {chapter.bab + 1}
                  <ArrowRight className="size-4" />
                </Link>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-warm-50 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                <Lock className="size-3.5 text-warm-600 dark:text-warm-300" />
                {isEndOfUnit
                  ? `Lulus Final Quiz (≥ ${PASSING_SCORE_PERCENT}%) untuk membuka Mini-Tryout Unit ${currentUnitId}`
                  : `Lulus Final Quiz (≥ ${PASSING_SCORE_PERCENT}%) untuk membuka Bab ${chapter.bab + 1}`}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function InlineNoteCard({
  segment,
  onClose,
}: {
  segment: JpSegment;
  onClose: () => void;
}) {
  return (
    <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/90 px-3.5 py-2.5 text-xs dark:border-brand-700 dark:bg-brand-950/80">
      <div>
        <p className="font-bold text-brand-800 dark:text-brand-200">
          Catatan Tata Bahasa:{" "}
          <span className="jp rounded bg-white px-1.5 py-0.5 text-slate-900 dark:bg-slate-900 dark:text-white">
            {segment.t}
          </span>
        </p>
        <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">{segment.note}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup catatan tata bahasa"
        className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
