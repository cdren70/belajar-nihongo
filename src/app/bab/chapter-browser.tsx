"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import {
  CURRICULUM_UNITS,
  type ChapterMeta,
  type Level,
} from "@/content/chapters";
import {
  N5_GRAND_EXAM_QUESTION_COUNT,
  PASSING_SCORE_PERCENT,
  getChapterLockReason,
  isN5GrandExamUnlocked,
  isUnitTryoutUnlocked,
} from "@/lib/quiz-rules";

type ChapterBrowserProps = {
  chapters: ChapterMeta[];
  availableChapters: number[];
  passedChapters: number[];
  passedUnits: number[];
  n5ExamPassed?: boolean;
  n5ExamBestPercent?: number | null;
  isLoggedIn: boolean;
  isAdmin?: boolean;
  progressPercentByChapter: Record<number, number>;
};

export function ChapterBrowser({
  chapters,
  availableChapters,
  passedChapters,
  passedUnits,
  n5ExamPassed = false,
  n5ExamBestPercent = null,
  isLoggedIn,
  isAdmin = false,
  progressPercentByChapter,
}: ChapterBrowserProps) {
  const [filter, setFilter] = useState<"ALL" | Level>("ALL");
  const [query, setQuery] = useState("");
  const availableSet = useMemo(() => new Set(availableChapters), [availableChapters]);
  const passedSet = useMemo(() => new Set(passedChapters), [passedChapters]);
  const passedUnitsSet = useMemo(() => new Set(passedUnits), [passedUnits]);

  // Unit yang sudah memiliki materi terbuka otomatis; unit mendatang dapat dibuka-tutup agar rapi
  const [expandedUnits, setExpandedUnits] = useState<Set<number>>(() => {
    const initial = new Set<number>();
    for (const unit of CURRICULUM_UNITS) {
      let hasAvail = false;
      for (let b = unit.startBab; b <= unit.endBab; b++) {
        if (availableChapters.includes(b)) {
          hasAvail = true;
          break;
        }
      }
      if (hasAvail) initial.add(unit.id);
    }
    if (initial.size === 0) initial.add(1);
    return initial;
  });

  const toggleUnit = (unitId: number) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  };

  const trimmedQuery = query.trim().toLowerCase();

  const filteredChapters = useMemo(() => {
    return chapters.filter((c) => {
      if (filter !== "ALL" && c.level !== filter) return false;
      if (!trimmedQuery) return true;
      return (
        String(c.bab) === trimmedQuery ||
        `bab ${c.bab}`.includes(trimmedQuery) ||
        c.tema.toLowerCase().includes(trimmedQuery) ||
        c.fokus.toLowerCase().includes(trimmedQuery) ||
        (c.keywords?.toLowerCase().includes(trimmedQuery) ?? false)
      );
    });
  }, [chapters, filter, trimmedQuery]);

  const visibleUnits = useMemo(() => {
    return CURRICULUM_UNITS.filter((u) => filter === "ALL" || u.level === filter);
  }, [filter]);

  const renderChapterCard = (c: ChapterMeta) => {
    const isAvailable = availableSet.has(c.bab);
    const isPassed = passedSet.has(c.bab);
    const lockReason =
      isLoggedIn && !isAdmin
        ? getChapterLockReason(c.bab, passedSet, passedUnitsSet)
        : ({ locked: false } as const);
    const isUnlocked = isLoggedIn && !lockReason.locked;
    const pct = progressPercentByChapter[c.bab] ?? 0;
    const targetHref = isLoggedIn ? `/bab/${c.bab}` : `/masuk?next=/bab/${c.bab}`;

    return (
      <li key={c.bab}>
        <Link
          href={targetHref}
          className={`card group flex h-full flex-col justify-between p-5 transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md dark:hover:border-brand-600 ${
            isLoggedIn && !isUnlocked ? "opacity-80" : ""
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`flex size-8 items-center justify-center rounded-lg text-xs font-bold ${
                    isPassed
                      ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
                      : isUnlocked || !isLoggedIn
                        ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
                        : "bg-stone-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {c.bab}
                </span>
                <span
                  className={`badge ${
                    c.level === "N5"
                      ? "bg-teal-100/80 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                      : "bg-sky-100/80 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                  }`}
                >
                  {c.level}
                </span>
              </div>

              {!isLoggedIn ? (
                <span className="badge gap-1 bg-stone-200/75 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Lock className="size-3" />
                  Login
                </span>
              ) : isPassed ? (
                <span className="badge gap-1 bg-teal-100/80 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                  <CheckCircle2 className="size-3" />
                  Lulus Quiz
                </span>
              ) : !isUnlocked ? (
                <span className="badge gap-1 bg-stone-200/75 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                  <Lock className="size-3" />
                  {lockReason.locked && lockReason.kind === "unit_tryout"
                    ? `Lulus Tryout U${lockReason.requiredUnitId}`
                    : `Lulus Bab ${c.bab - 1}`}
                </span>
              ) : isAvailable ? (
                <span className="badge gap-0.5 bg-brand-100/85 text-brand-800 dark:bg-brand-900/80 dark:text-brand-200">
                  Terbuka
                  <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              ) : (
                <span className="badge bg-stone-200/75 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                  Segera
                </span>
              )}
            </div>

            <h3 className="mt-3 font-bold text-slate-950 group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-300">
              {c.tema}
            </h3>
            <p className="jp mt-1 text-sm text-slate-600 dark:text-slate-400">{c.fokus}</p>
          </div>

          {isLoggedIn && (
            <div className="mt-4 pt-2">
              <div className="h-1.5 overflow-hidden rounded-full bg-stone-200/80 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    isPassed ? "bg-teal-600 dark:bg-teal-400" : "bg-brand-600 dark:bg-brand-400"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {isPassed
                  ? `${pct}% · Final Quiz Tuntas`
                  : !isUnlocked
                    ? lockReason.locked && lockReason.kind === "unit_tryout"
                      ? `Terkunci hingga Mini-Tryout U${lockReason.requiredUnitId} ≥ ${PASSING_SCORE_PERCENT}%`
                      : `Terkunci hingga Bab ${c.bab - 1} ≥ ${PASSING_SCORE_PERCENT}%`
                    : pct > 0
                      ? `${pct}% dipelajari`
                      : "Siap dipelajari"}
              </p>
            </div>
          )}
        </Link>
      </li>
    );
  };

  return (
    <div className="space-y-6">
      {/* Bar Filter & Pencarian */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="grid w-full grid-cols-3 gap-1 rounded-xl bg-stone-200/75 p-1 md:inline-flex md:w-auto dark:bg-slate-900">
          {(
            [
              { id: "ALL", label: "Semua (50)" },
              { id: "N5", label: "JLPT N5" },
              { id: "N4", label: "JLPT N4" },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold transition-colors sm:px-3.5 ${
                  active
                    ? "bg-white text-slate-950 shadow-2xs dark:bg-slate-800 dark:text-white"
                    : "text-slate-700 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari tema atau pola (mis. て形, keigo)…"
            className="field-input pl-10"
          />
        </div>
      </div>

      {/* Info Mode Ketat / Login */}
      {!isLoggedIn ? (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-stone-300/80 bg-white px-5 py-4 text-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
            <Lock className="size-4 shrink-0 text-brand-700 dark:text-brand-300" />
            <span>
              Seluruh ruang belajar bab dan Mini-Tryout Unit dilindungi akun agar progres Anda
              tersimpan aman.
            </span>
          </div>
          <Link href="/masuk?next=/bab" className="btn-primary shrink-0 px-4 py-2 text-xs">
            Masuk untuk Membuka Bab
          </Link>
        </div>
      ) : isAdmin ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-300/90 bg-brand-100/80 px-4 py-3 text-xs font-medium text-brand-900 dark:border-brand-700/80 dark:bg-brand-950/70 dark:text-brand-200">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="size-4 shrink-0 text-brand-700 dark:text-brand-300" />
            <span>
              <strong>Mode Admin · Akses Penuh Peninjau:</strong> Anda dapat membuka langsung
              seluruh bab dan Mini-Tryout Unit untuk peninjauan materi &amp; kuis. Peserta biasa
              tetap tunduk pada Mode Ketat ≥ {PASSING_SCORE_PERCENT}%.
            </span>
          </div>
          <span className="badge shrink-0 bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950">
            Admin · {availableChapters.length} Bab Aktif
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-300/80 bg-brand-100/70 px-4 py-3 text-xs font-medium text-brand-900 dark:border-brand-800/80 dark:bg-brand-950/60 dark:text-brand-200">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="size-4 shrink-0 text-brand-700 dark:text-brand-300" />
            <span>
              <strong>Mode Ketat Aktif:</strong> Lulus Final Quiz (15 soal acak · minimal{" "}
              <strong>{PASSING_SCORE_PERCENT}%</strong>) untuk membuka bab berikutnya, lalu uji
              penguasaan gabungan lewat <strong>Mini-Tryout Unit</strong> tiap 5 bab.
            </span>
          </div>
          <span className="badge shrink-0 bg-white/90 text-brand-800 ring-1 ring-brand-200 dark:bg-brand-900 dark:text-brand-200 dark:ring-brand-700">
            {availableChapters.length} Bab Aktif · {passedChapters.length} Tuntas
          </span>
        </div>
      )}

      {/* Mode Pencarian Langsung vs Mode Roadmap 10 Unit */}
      {trimmedQuery ? (
        filteredChapters.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-600 dark:text-slate-400">
            Tidak ditemukan bab yang cocok dengan pencarian <strong>&ldquo;{query}&rdquo;</strong>.
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Menampilkan {filteredChapters.length} hasil untuk &ldquo;{query}&rdquo;
            </p>
            <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredChapters.map(renderChapterCard)}
            </ul>
          </div>
        )
      ) : (
        <div className="space-y-5">
          {visibleUnits.map((unit) => {
            const unitChapters = chapters.filter(
              (c) => c.bab >= unit.startBab && c.bab <= unit.endBab,
            );
            const unitAvailableCount = unitChapters.filter((c) => availableSet.has(c.bab)).length;
            const unitPassedCount = unitChapters.filter((c) => passedSet.has(c.bab)).length;
            const unitFullAvailable = unitAvailableCount === unitChapters.length && unitChapters.length > 0;
            const unitPercent = unitChapters.length
              ? Math.round((unitPassedCount / unitChapters.length) * 100)
              : 0;
            const isExpanded = expandedUnits.has(unit.id);

            return (
              <div key={unit.id} className="space-y-5">
                <section
                  className="overflow-hidden rounded-2xl border border-stone-300/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:border-slate-800 dark:bg-[#111824]"
                >
                {/* Header Unit */}
                <div className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <button
                    type="button"
                    onClick={() => toggleUnit(unit.id)}
                    aria-expanded={isExpanded}
                    className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                        unitPassedCount === unitChapters.length && unitChapters.length > 0
                          ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
                          : unitFullAvailable
                            ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
                            : "bg-stone-200/85 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      U{unit.id}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold tracking-wide text-brand-700 uppercase dark:text-brand-300">
                          Unit {unit.id} · Bab {unit.startBab}–{unit.endBab}
                        </span>
                        <span
                          className={`badge ${
                            unit.level === "N5"
                              ? "bg-teal-100/80 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                              : "bg-sky-100/80 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                          }`}
                        >
                          JLPT {unit.level}
                        </span>
                        {unitFullAvailable ? (
                          <span className="badge bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-200">
                            5/5 Materi Tersedia
                          </span>
                        ) : (
                          <span className="badge bg-stone-200/75 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            Tahap Berikutnya
                          </span>
                        )}
                      </div>
                      <h2 className="mt-1 text-base font-bold text-slate-950 sm:text-lg dark:text-white">
                        {unit.judul}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {unit.deskripsi}
                      </p>
                    </div>
                  </button>

                  {/* Progres Unit + Tombol Expand */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/80 pt-3 lg:justify-end lg:border-t-0 lg:pt-0 dark:border-slate-800">
                    {isLoggedIn && (
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-teal-600 transition-all dark:bg-teal-400"
                            style={{ width: `${unitPercent}%` }}
                          />
                        </div>
                        <span className="whitespace-nowrap text-xs font-bold text-slate-700 dark:text-slate-300">
                          {unitPassedCount}/{unitChapters.length} Tuntas
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleUnit(unit.id)}
                      className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
                    >
                      <span>{isExpanded ? "Sembunyikan" : `Lihat ${unitChapters.length} Bab`}</span>
                      <ChevronDown
                        className={`size-3.5 transition-transform duration-150 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Daftar 5 Bab + Banner Mini-Tryout Unit */}
                {isExpanded && (
                  <div className="border-t border-stone-200/80 bg-[#f6f4ef]/75 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/40">
                    <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {unitChapters.map(renderChapterCard)}
                    </ul>

                    {unitFullAvailable && (() => {
                      const tryoutUnlocked =
                        isLoggedIn && (isAdmin || isUnitTryoutUnlocked(unit.id, passedSet));
                      const tryoutPassed = isLoggedIn && passedUnitsSet.has(unit.id);
                      const nextBabAfterUnit = unit.endBab < 50 ? unit.endBab + 1 : null;

                      return (
                        <div
                          className={`mt-4 flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                            tryoutPassed
                              ? "border-teal-300/80 bg-teal-50/50 dark:border-teal-800/70 dark:bg-teal-950/25"
                              : tryoutUnlocked
                                ? "border-brand-300/80 bg-white dark:border-brand-800/70 dark:bg-[#111824]"
                                : "border-stone-300/75 bg-white/80 dark:border-slate-800 dark:bg-[#111824]/80"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                                tryoutPassed
                                  ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
                                  : tryoutUnlocked
                                    ? "bg-brand-100 text-brand-800 dark:bg-brand-900/80 dark:text-brand-200"
                                    : "bg-stone-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                              }`}
                            >
                              {tryoutPassed ? (
                                <CheckCircle2 className="size-5" />
                              ) : tryoutUnlocked || !isLoggedIn ? (
                                <Award className="size-5" />
                              ) : (
                                <Lock className="size-5" />
                              )}
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-slate-950 dark:text-white">
                                  Mini-Tryout Checkpoint Unit {unit.id} (Bab {unit.startBab}–
                                  {unit.endBab})
                                </p>
                                {tryoutPassed ? (
                                  <span className="badge gap-1 bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
                                    <CheckCircle2 className="size-3" />
                                    Lulus ≥ {PASSING_SCORE_PERCENT}%
                                  </span>
                                ) : (
                                  <span className="badge gap-1 bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-200">
                                    <Sparkles className="size-3" />
                                    20 Soal · Wajib ≥ {PASSING_SCORE_PERCENT}%
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                {!isLoggedIn
                                  ? `Ujian gabungan 20 soal acak dari 300 bank soal Bab ${unit.startBab}–${unit.endBab}.`
                                  : tryoutPassed
                                    ? `Checkpoint Unit ${unit.id} sudah lulus! ${nextBabAfterUnit ? `Bab ${nextBabAfterUnit} (Unit ${unit.id + 1}) sudah terbuka.` : ""}`
                                    : isAdmin
                                      ? `Mode Admin aktif — Anda dapat meninjau & menguji 20 soal acak dari 300 bank soal Bab ${unit.startBab}–${unit.endBab}.`
                                      : tryoutUnlocked
                                        ? `Seluruh 5 bab Unit ${unit.id} sudah tuntas! Lulus ujian ini (≥ ${PASSING_SCORE_PERCENT}%) untuk membuka Bab ${nextBabAfterUnit ?? unit.endBab}.`
                                        : `Terkunci — selesaikan Final Quiz Bab ${unit.startBab}–${unit.endBab} terlebih dahulu (${unitPassedCount}/5 bab tuntas).`}
                              </p>
                            </div>
                          </div>

                          {!isLoggedIn ? (
                            <Link
                              href={`/masuk?next=/bab/tryout/${unit.id}`}
                              className="btn-primary shrink-0 whitespace-nowrap px-4 py-2 text-xs"
                            >
                              Masuk untuk Tryout
                              <ArrowUpRight className="size-3.5" />
                            </Link>
                          ) : tryoutUnlocked ? (
                            <Link
                              href={`/bab/tryout/${unit.id}`}
                              className={`${tryoutPassed ? "btn-secondary" : "btn-primary"} shrink-0 whitespace-nowrap px-4 py-2 text-xs`}
                            >
                              {tryoutPassed
                                ? `Ulangi Tryout U${unit.id}`
                                : `Mulai Mini-Tryout U${unit.id}`}
                              <ArrowUpRight className="size-3.5" />
                            </Link>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-300/80 bg-stone-100 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                              <Lock className="size-3.5" />
                              Terkunci ({unitPassedCount}/5 Bab)
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </section>

              {/* Banner Penutup Level JLPT N5: Ujian Akbar 50 Soal (muncul tepat setelah Unit 5) */}
              {unit.id === 5 && (() => {
                const n5ChaptersPassedCount = passedChapters.filter((b) => b >= 1 && b <= 25).length;
                const n5UnitsPassedCount = passedUnits.filter((u) => u >= 1 && u <= 5).length;
                const n5Unlocked =
                  isLoggedIn && (isAdmin || isN5GrandExamUnlocked(passedSet, passedUnitsSet));

                return (
                  <section
                    className={`overflow-hidden rounded-2xl border p-5 shadow-xs sm:p-6 ${
                      n5ExamPassed
                        ? "border-teal-300/90 bg-gradient-to-br from-teal-50/90 via-white to-warm-50/75 dark:border-teal-800/80 dark:from-teal-950/40 dark:via-[#111824] dark:to-warm-950/20"
                        : "border-brand-300/90 bg-gradient-to-br from-brand-50/80 via-white to-warm-50/70 dark:border-brand-800/80 dark:from-brand-950/40 dark:via-[#111824] dark:to-warm-950/20"
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-3.5">
                        <span
                          className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${
                            n5ExamPassed
                              ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
                              : n5Unlocked || !isLoggedIn
                                ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
                                : "bg-stone-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {n5ExamPassed ? (
                            <Trophy className="size-6" />
                          ) : n5Unlocked || !isLoggedIn ? (
                            <Trophy className="size-6" />
                          ) : (
                            <Lock className="size-5" />
                          )}
                        </span>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="badge gap-1 bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
                              <Trophy className="size-3" />
                              Evaluasi Penutup JLPT N5
                            </span>
                            {n5ExamPassed ? (
                              <span className="badge gap-1 bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                                <CheckCircle2 className="size-3" />
                                Lulus JLPT N5
                                {n5ExamBestPercent !== null ? ` · ${n5ExamBestPercent}%` : ""}
                              </span>
                            ) : (
                              <span className="badge bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-200">
                                {N5_GRAND_EXAM_QUESTION_COUNT} Soal · 40 Menit · Bank 1.500 Soal
                              </span>
                            )}
                          </div>
                          <h2 className="mt-1.5 text-lg font-extrabold text-slate-950 dark:text-white">
                            Ujian Akbar JLPT N5 (Bab 1–25)
                          </h2>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {!isLoggedIn
                              ? "Simulasi 50 soal acak proporsional (2 soal/bab dari Bab 1–25) lengkap dengan timer 40 menit dan Rapor Diagnostik per Unit."
                              : n5ExamPassed
                                ? "Selamat! Anda telah lulus Ujian Akbar JLPT N5 dengan standar ketat ≥ 90%. Anda tetap bisa mengulang paket 50 soal acak baru kapan saja."
                                : isAdmin
                                  ? "Mode Admin aktif — Anda dapat langsung meninjau & menguji 50 soal acak lintas Bab 1–25 beserta Rapor Diagnostik Unit 1–5."
                                  : n5Unlocked
                                    ? `Seluruh 25 bab dan 5 Mini-Tryout N5 sudah tuntas! Raih ≥ ${PASSING_SCORE_PERCENT}% untuk meraih Lencana Kelulusan JLPT N5.`
                                    : `Terkunci — selesaikan 25 bab N5 (${n5ChaptersPassedCount}/25) dan 5 Mini-Tryout Unit (${n5UnitsPassedCount}/5) terlebih dahulu.`}
                          </p>
                        </div>
                      </div>

                      {!isLoggedIn ? (
                        <Link
                          href="/masuk?next=/bab/ujian-n5"
                          className="btn-primary shrink-0 whitespace-nowrap px-4 py-2.5 text-xs"
                        >
                          Masuk untuk Ujian N5
                          <ArrowUpRight className="size-3.5" />
                        </Link>
                      ) : n5Unlocked ? (
                        <Link
                          href="/bab/ujian-n5"
                          className={`${n5ExamPassed ? "btn-secondary" : "btn-primary"} shrink-0 whitespace-nowrap px-4 py-2.5 text-xs`}
                        >
                          {n5ExamPassed ? "Ulangi Ujian Akbar N5" : "Mulai Ujian Akbar N5"}
                          <ArrowUpRight className="size-3.5" />
                        </Link>
                      ) : (
                        <Link
                          href="/bab/ujian-n5"
                          className="btn-secondary shrink-0 whitespace-nowrap px-4 py-2.5 text-xs"
                        >
                          <Lock className="size-3.5" />
                          Lihat Prasyarat ({n5ChaptersPassedCount}/25 Bab)
                        </Link>
                      )}
                    </div>
                  </section>
                );
              })()}
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
