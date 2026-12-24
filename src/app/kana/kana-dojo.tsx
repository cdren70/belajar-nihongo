"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  CheckCircle2,
  Flame,
  Headphones,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  ALL_BASIC_KANA_CELLS,
  ALL_DAKUTEN_KANA_CELLS,
  ALL_KANA_CELLS,
  ALL_YOON_KANA_CELLS,
  BASIC_KANA_ROWS,
  DAKUTEN_KANA_ROWS,
  YOON_KANA_ROWS,
  type KanaCell,
} from "@/content/kana";
import { preloadAudioManifest, speakJapanese } from "@/lib/audio";
import { SpeakButton } from "@/components/speak-button";

type ScriptMode = "hiragana" | "katakana" | "both";
type TabMode = "basic" | "dakuten" | "yoon" | "quiz";
type QuizScope = "basic" | "dakuten" | "yoon" | "all";
type DrillMode = "read" | "listen";

type DrillQuestion = {
  target: KanaCell;
  options: KanaCell[];
};

const BEST_STREAK_KEY = "bn_kana_best_streak";
const BEST_STREAK_EVENT = "bn_kana_best_streak_sync";

function subscribeBestStreak(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(BEST_STREAK_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(BEST_STREAK_EVENT, cb);
  };
}

function readBestStreak(): number {
  try {
    const val = Number(localStorage.getItem(BEST_STREAK_KEY) ?? "0");
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function saveBestStreak(nextBest: number) {
  try {
    localStorage.setItem(BEST_STREAK_KEY, String(nextBest));
    window.dispatchEvent(new Event(BEST_STREAK_EVENT));
  } catch {
    // Abaikan jika localStorage dibatasi
  }
}

function getPoolByScope(scope: QuizScope): KanaCell[] {
  if (scope === "dakuten") return ALL_DAKUTEN_KANA_CELLS;
  if (scope === "yoon") return ALL_YOON_KANA_CELLS;
  if (scope === "all") return ALL_KANA_CELLS;
  return ALL_BASIC_KANA_CELLS;
}

function buildDrillQuestion(pool: KanaCell[], excludeChar?: string): DrillQuestion {
  const candidates = pool.filter((c) => c.h !== excludeChar);
  const target = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0]!;
  const distractors = pool
    .filter((c) => c.r !== target.r)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const options = [target, ...distractors].sort(() => Math.random() - 0.5);
  return { target, options };
}

export function KanaDojo() {
  const [script, setScript] = useState<ScriptMode>("hiragana");
  const [tab, setTab] = useState<TabMode>("basic");
  const [selected, setSelected] = useState<KanaCell>(ALL_BASIC_KANA_CELLS[0]!);

  // State Kuis Tebak Cepat & Latihan Dengar
  const [quizScope, setQuizScope] = useState<QuizScope>("basic");
  const [drillMode, setDrillMode] = useState<DrillMode>("read");
  const [question, setQuestion] = useState<DrillQuestion>(() => ({
    target: ALL_BASIC_KANA_CELLS[0]!,
    options: ALL_BASIC_KANA_CELLS.slice(0, 4),
  }));
  const [pickedRomaji, setPickedRomaji] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);

  const bestStreak = useSyncExternalStore(
    subscribeBestStreak,
    readBestStreak,
    () => 0,
  );

  useEffect(() => {
    preloadAudioManifest();
  }, []);

  const activeRows = useMemo(() => {
    if (tab === "dakuten") return DAKUTEN_KANA_ROWS;
    if (tab === "yoon") return YOON_KANA_ROWS;
    return BASIC_KANA_ROWS;
  }, [tab]);

  const handleSelectTile = (cell: KanaCell) => {
    setSelected(cell);
    speakJapanese(cell.h);
  };

  const nextDrill = useCallback(
    (overrideScope?: QuizScope, overrideMode?: DrillMode, prevChar?: string) => {
      const scope = overrideScope ?? quizScope;
      const mode = overrideMode ?? drillMode;
      const nextQ = buildDrillQuestion(getPoolByScope(scope), prevChar);
      setPickedRomaji(null);
      setQuestion(nextQ);
      if (mode === "listen") {
        speakJapanese(nextQ.target.h);
      }
    },
    [quizScope, drillMode],
  );

  const handleAnswerDrill = useCallback(
    (choice: KanaCell) => {
      if (pickedRomaji !== null) return;
      setPickedRomaji(choice.r);
      setAttemptCount((c) => c + 1);
      const isRight = choice.r === question.target.r;
      if (isRight) {
        setCorrectCount((c) => c + 1);
        setStreak((prev) => {
          const next = prev + 1;
          if (next > readBestStreak()) saveBestStreak(next);
          return next;
        });
      } else {
        setStreak(0);
      }
      speakJapanese(question.target.h);
    },
    [pickedRomaji, question.target],
  );

  // Pintasan keyboard untuk kuis Kana (1-4 pilih, Enter/Spasi lanjut, R ulangi suara)
  useEffect(() => {
    if (tab !== "quiz") return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (pickedRomaji === null && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = question.options[idx];
        if (opt) handleAnswerDrill(opt);
      } else if (pickedRomaji !== null && (e.key === "Enter" || e.code === "Space")) {
        e.preventDefault();
        nextDrill(undefined, undefined, question.target.h);
      } else if (e.key.toLowerCase() === "r") {
        speakJapanese(question.target.h);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tab, pickedRomaji, question, handleAnswerDrill, nextDrill]);

  const formatChar = (cell: KanaCell) =>
    script === "katakana"
      ? cell.k
      : script === "both"
        ? `${cell.h}・${cell.k}`
        : cell.h;

  return (
    <div className="space-y-6">
      {/* Bar Kontrol Atas */}
      <div className="card flex flex-col justify-between gap-3 p-3.5 sm:p-4 lg:flex-row lg:items-center">
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap" role="tablist">
          {(
            [
              { id: "basic", label: "Dasar (46)" },
              { id: "dakuten", label: "Dakuten (25)" },
              { id: "yoon", label: "Kombinasi (33)" },
              { id: "quiz", label: "Tebak & Dengar", highlight: true },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(item.id);
                  if (item.id === "quiz" && attemptCount === 0) {
                    nextDrill();
                  }
                }}
                className={`inline-flex min-w-0 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold transition-all sm:px-3.5 ${
                  active
                    ? "bg-brand-700 text-white shadow-2xs dark:bg-brand-300 dark:text-slate-950"
                    : "highlight" in item && item.highlight
                      ? "bg-brand-50 text-brand-700 hover:bg-brand-100 hover:text-brand-800 dark:bg-brand-900/70 dark:text-brand-200 dark:hover:bg-brand-800 dark:hover:text-white"
                      : "bg-stone-100 text-slate-700 hover:bg-stone-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                }`}
              >
                {"highlight" in item && item.highlight && <Sparkles className="size-3.5 shrink-0" />}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Pilihan Aksara */}
        <div className="grid w-full shrink-0 grid-cols-3 rounded-xl bg-stone-100 p-1 sm:inline-flex sm:w-auto dark:bg-slate-800">
          {(
            [
              { id: "hiragana", label: "Hiragana あ" },
              { id: "katakana", label: "Katakana ア" },
              { id: "both", label: "Keduanya" },
            ] as const
          ).map((s) => {
            const active = script === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setScript(s.id)}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition-colors sm:px-3 ${
                  active
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Panel Detail Aktif Khusus Mobile/Tablet (sticky di atas grid agar mudah didengar saat mengetuk huruf) */}
      {tab !== "quiz" && (
        <div className="card sticky top-[4.25rem] z-20 flex items-center justify-between gap-2.5 p-3 shadow-sm lg:hidden">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="jp flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-2xl font-extrabold text-white dark:bg-brand-300 dark:text-slate-950">
              {script === "katakana" ? selected.k : selected.h}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                <span className="jp">{selected.h}</span> · <span className="jp">{selected.k}</span>{" "}
                <span className="text-brand-700 dark:text-brand-300">({selected.r})</span>
              </p>
              <button
                type="button"
                onClick={() => speakJapanese(selected.wordJp)}
                className="mt-0.5 flex max-w-full cursor-pointer items-center gap-1 truncate text-left text-xs text-slate-500 hover:text-brand-700 dark:text-slate-400 dark:hover:text-brand-300"
                title={`Dengar contoh kata ${selected.wordJp}`}
              >
                <span className="truncate">
                  Contoh:{" "}
                  <span className="jp font-semibold text-slate-700 dark:text-slate-200">
                    {selected.wordJp}
                  </span>{" "}
                  ({selected.wordMeaning})
                </span>
              </button>
            </div>
          </div>
          <SpeakButton text={selected.h} label="Bunyi" />
        </div>
      )}

      {tab === "quiz" ? (
        /* Mode Latihan Tebak Cepat & Latihan Dengar Kana */
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Pilihan Mode & Cakupan Soal */}
          <div className="card flex flex-col justify-between gap-3 p-3.5 sm:p-4 md:flex-row md:items-center">
            <div className="grid w-full grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1 md:inline-flex md:w-auto dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setDrillMode("read");
                  nextDrill(undefined, "read");
                }}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold transition-colors sm:px-3 ${
                  drillMode === "read"
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                Mode Baca<span className="hidden sm:inline"> (Huruf → Romaji)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrillMode("listen");
                  nextDrill(undefined, "listen");
                }}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                  drillMode === "listen"
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Headphones className="size-3.5 shrink-0" />
                <span>
                  Mode Dengar<span className="hidden sm:inline"> (Audio → Huruf)</span>
                </span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1 md:flex md:flex-wrap">
              {(
                [
                  { id: "basic", label: "Dasar" },
                  { id: "dakuten", label: "Dakuten" },
                  { id: "yoon", label: "Yoon" },
                  { id: "all", label: "Semua" },
                ] as const
              ).map((sc) => {
                const active = quizScope === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setQuizScope(sc.id);
                      nextDrill(sc.id);
                    }}
                    className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition-colors sm:px-2.5 ${
                      active
                        ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
                        : "bg-stone-100 text-slate-600 hover:bg-stone-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                    }`}
                  >
                    {sc.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Statistik Ringkas */}
          <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
            <div className="card p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Beruntun</p>
              <p className="mt-1 inline-flex items-center gap-1 text-xl font-extrabold text-brand-600 dark:text-brand-400">
                <Flame className="size-4" />
                {streak}
              </p>
            </div>
            <div className="card p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Rekor Terbaik</p>
              <p className="mt-1 inline-flex items-center gap-1 text-xl font-extrabold text-amber-600 dark:text-amber-400">
                <Trophy className="size-4" />
                {bestStreak}
              </p>
            </div>
            <div className="card p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Benar</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                {correctCount} / {attemptCount}
              </p>
            </div>
            <div className="card p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Akurasi</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {attemptCount > 0 ? `${Math.round((correctCount / attemptCount) * 100)}%` : "–"}
              </p>
            </div>
          </div>

          <div className="card p-7 text-center sm:p-8">
            <span className="badge bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {drillMode === "listen"
                ? "Dengarkan bunyi lalu pilih huruf yang tepat"
                : "Bagaimana cara membaca huruf ini?"}
            </span>

            {drillMode === "listen" ? (
              <div className="my-7 flex flex-col items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => speakJapanese(question.target.h)}
                  className="flex size-24 cursor-pointer items-center justify-center rounded-3xl bg-brand-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-brand-700"
                  aria-label="Putar audio huruf"
                >
                  <Volume2 className="size-10" />
                </button>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Klik tombol suara atau tekan <kbd className="rounded border px-1.5 py-0.5">R</kbd>{" "}
                  untuk memutar ulang
                </p>
              </div>
            ) : (
              <div className="my-7 flex items-center justify-center gap-4">
                <p className="jp text-7xl font-extrabold text-slate-900 sm:text-8xl dark:text-white">
                  {formatChar(question.target)}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {question.options.map((opt, idx) => {
                const answered = pickedRomaji !== null;
                const isTarget = opt.r === question.target.r;
                const isPicked = pickedRomaji === opt.r;

                let style =
                  "border-stone-200 bg-white text-slate-800 hover:border-brand-600 hover:bg-brand-50/50 hover:text-slate-950 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-brand-400 dark:hover:bg-slate-800 dark:hover:text-white";
                if (answered && isTarget) {
                  style =
                    "border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20 dark:bg-emerald-950/60 dark:text-emerald-200";
                } else if (answered && isPicked && !isTarget) {
                  style =
                    "border-red-400 bg-red-50 text-red-900 dark:bg-red-950/60 dark:text-red-200";
                }

                return (
                  <button
                    key={opt.h}
                    type="button"
                    disabled={answered}
                    onClick={() => handleAnswerDrill(opt)}
                    className={`relative flex cursor-pointer items-center justify-center gap-2 rounded-xl border py-3.5 font-bold transition-all disabled:cursor-default ${
                      drillMode === "listen" ? "jp text-2xl" : "text-base"
                    } ${style}`}
                  >
                    <span className="absolute top-2 left-2.5 font-sans text-[10px] font-semibold opacity-45">
                      {idx + 1}
                    </span>
                    <span>{drillMode === "listen" ? formatChar(opt) : opt.r}</span>
                    {answered && isTarget && <CheckCircle2 className="size-4 text-emerald-600" />}
                    {answered && isPicked && !isTarget && (
                      <XCircle className="size-4 text-red-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {pickedRomaji !== null && (
              <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 sm:flex-row dark:bg-slate-950">
                <div className="text-left text-xs">
                  <p className="font-bold text-slate-900 dark:text-white">
                    <span className="jp text-base">
                      {question.target.h} / {question.target.k}
                    </span>{" "}
                    = {question.target.r}
                  </p>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                    Contoh: <span className="jp font-semibold">{question.target.wordJp}</span> (
                    {question.target.wordMeaning})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => nextDrill(undefined, undefined, question.target.h)}
                  className="btn-primary w-full sm:w-auto"
                >
                  Huruf Berikutnya →
                </button>
              </div>
            )}

            <p className="mt-5 text-[11px] text-slate-400">
              Pintasan keyboard: <kbd className="rounded border px-1 py-0.5">1–4</kbd> jawab ·{" "}
              <kbd className="rounded border px-1 py-0.5">Enter</kbd> lanjut ·{" "}
              <kbd className="rounded border px-1 py-0.5">R</kbd> putar suara
            </p>
          </div>

          {attemptCount > 0 && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setStreak(0);
                  setCorrectCount(0);
                  setAttemptCount(0);
                  nextDrill();
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <RotateCcw className="size-3.5" />
                Reset sesi latihan
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Tabel Huruf + Panel Detail Bersuara */
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-2 sm:space-y-2.5 lg:col-span-8">
            {activeRows.map((row) => (
              <div
                key={row.rowLabel}
                className="grid items-center gap-1 sm:gap-2"
                style={{
                  gridTemplateColumns: `2.1rem repeat(${row.cols.length}, minmax(0, 1fr))`,
                }}
              >
                <span className="truncate text-[10px] font-bold tracking-wide text-slate-400 uppercase sm:text-xs">
                  {row.rowLabel}
                </span>

                {row.cols.map((cell, cIdx) => {
                  if (!cell) {
                    return (
                      <div
                        key={`empty-${row.rowLabel}-${cIdx}`}
                        className="h-14 rounded-xl border border-dashed border-slate-200/70 sm:h-16 dark:border-slate-800/70"
                      />
                    );
                  }

                  const isSelected = selected.h === cell.h;
                  const displayChar =
                    script === "hiragana"
                      ? cell.h
                      : script === "katakana"
                        ? cell.k
                        : `${cell.h} ${cell.k}`;

                  return (
                    <button
                      key={cell.h}
                      type="button"
                      onClick={() => handleSelectTile(cell)}
                      className={`group flex h-14 min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl border px-0.5 transition-all sm:h-16 ${
                        isSelected
                          ? "border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20 dark:border-brand-500 dark:bg-brand-950/40"
                          : "border-stone-200 bg-white hover:-translate-y-0.5 hover:border-brand-300 hover:bg-warm-50 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-500 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span
                        className={`jp font-bold leading-tight text-slate-900 dark:text-white ${
                          script === "both" ? "text-[11px] sm:text-base" : "text-lg sm:text-2xl"
                        }`}
                      >
                        {displayChar}
                      </span>
                      <span className="mt-0.5 truncate text-[10px] font-medium text-slate-500 sm:text-[11px] dark:text-slate-400">
                        {cell.r}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <aside className="card sticky top-24 hidden min-w-0 p-6 lg:col-span-4 lg:block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Detail Huruf &amp; Audio
              </span>
              <SpeakButton text={selected.h} label="Bunyikan" size="md" />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-950">
                <span className="text-[11px] font-semibold text-slate-400">Hiragana</span>
                <p className="jp mt-1 text-5xl font-extrabold text-slate-900 dark:text-white">
                  {selected.h}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-950">
                <span className="text-[11px] font-semibold text-slate-400">Katakana</span>
                <p className="jp mt-1 text-5xl font-extrabold text-slate-900 dark:text-white">
                  {selected.k}
                </p>
              </div>
            </div>

            <div className="mt-4 text-center">
              <span className="badge bg-brand-50 px-3 py-1 text-sm text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                Romaji: {selected.r}
              </span>
            </div>

            <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Contoh Kosakata
                </span>
                <button
                  type="button"
                  onClick={() => speakJapanese(selected.wordJp)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  <Volume2 className="size-3.5" />
                  Dengar Kata
                </button>
              </div>
              <p className="jp mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
                {selected.wordJp}
              </p>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                Arti: <strong>{selected.wordMeaning}</strong>
              </p>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              Tips: Ketuk kotak huruf mana pun di samping untuk langsung mendengarkan pelafalan
              aslinya.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
