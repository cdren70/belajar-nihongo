import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  Flame,
  Grid2x2Check,
  Languages,
  Settings,
  ShieldCheck,
  Target,
  Trophy,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getUserDashboardSummary, type ChapterProgressRow } from "@/lib/data/user-data";
import { RouteLoadingSignal } from "@/components/navigation-progress";
import { CHAPTERS } from "@/content/chapters";
import {
  N5_GRAND_EXAM_QUESTION_COUNT,
  PASSING_SCORE_PERCENT,
  UNIT_TRYOUT_QUESTION_COUNT,
  isN5GrandExamAttempt,
  isN5GrandExamUnlocked,
  isQuizPassing,
} from "@/lib/quiz-rules";

export const metadata: Metadata = { title: "Dashboard Belajar" };

export default function DashboardPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <RouteLoadingSignal />
      <div className="card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="space-y-2.5">
          <div className="skeleton h-4 w-44 rounded-lg" />
          <div className="skeleton h-8 w-64 max-w-full rounded-xl" />
          <div className="skeleton h-4 w-80 max-w-full rounded-lg" />
        </div>
        <div className="skeleton h-11 w-44 rounded-xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div className="skeleton h-4 w-24 rounded-lg" />
              <div className="skeleton size-9 rounded-xl" />
            </div>
            <div className="skeleton h-7 w-20 rounded-lg" />
            <div className="skeleton h-3.5 w-32 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card space-y-4 p-6 lg:col-span-2">
          <div className="skeleton h-6 w-48 rounded-lg" />
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-14 w-full rounded-xl" />
            ))}
          </div>
        </div>
        <div className="card space-y-4 p-6">
          <div className="skeleton h-6 w-36 rounded-lg" />
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

async function DashboardContent() {
  const user = await requireUser();
  const summary = await getUserDashboardSummary(user.id, user.name);
  const nextChapter =
    CHAPTERS.find((c) => c.bab === summary.recommendedChapter) ?? CHAPTERS[0]!;
  const nextPct = summary.progressByChapter[nextChapter.bab]?.percent ?? 0;
  const n5ExamUnlocked =
    user.isAdmin ||
    isN5GrandExamUnlocked(
      new Set(summary.passedChapters),
      new Set(summary.passedUnits),
    );
  const n5ExamPassed = Boolean(summary.n5ExamStatus?.passed);
  const showN5ExamAsNextStep =
    !user.isAdmin &&
    summary.pendingUnitTryout === null &&
    n5ExamUnlocked &&
    !n5ExamPassed;

  return (
    <div className="space-y-8">
      {/* Header sambutan + pintasan ruang latihan */}
      <div className="card flex flex-col justify-between gap-5 bg-gradient-to-r from-slate-50 via-white to-brand-50/30 p-6 sm:flex-row sm:items-center dark:from-slate-900 dark:via-slate-900 dark:to-brand-950/20">
        <div>
          <p className="jp text-sm font-semibold text-brand-600 dark:text-brand-400">
            おかえりなさい · Ruang Belajar Pribadi
          </p>
          <h1 className="mt-1 flex flex-wrap items-center gap-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            <span>Halo, {summary.profile.fullName}!</span>
            {n5ExamPassed && (
              <span className="badge gap-1 bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                <Trophy className="size-3.5" />
                Lulus JLPT N5 · {summary.n5ExamStatus?.bestPercent}%
              </span>
            )}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Konsistensi 20–30 menit sehari adalah kunci utama kelulusan JLPT{" "}
            {summary.profile.targetLevel}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/kana" className="btn-secondary">
            <Languages className="size-4 text-brand-600 dark:text-brand-400" />
            Dojo Kana (あ/ア)
          </Link>
          <Link href="/bab" className="btn-secondary">
            <BookOpen className="size-4" />
            Kurikulum 50 Bab
          </Link>
          {(n5ExamUnlocked || n5ExamPassed) && (
            <Link href="/bab/ujian-n5" className="btn-secondary">
              <Trophy className="size-4 text-teal-700 dark:text-teal-400" />
              Ujian Akbar N5
            </Link>
          )}
          <Link href="/pengaturan" className="btn-secondary px-3" title="Pengaturan & Keamanan">
            <Settings className="size-4" />
            <span className="sm:hidden">Pengaturan</span>
          </Link>
        </div>
      </div>

      {/* 4 Kartu Statistik Utama */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={BookOpen}
          label="Bab Tuntas"
          value={`${summary.completedChaptersCount} / ${CHAPTERS.length}`}
          sub={
            summary.inProgressChaptersCount > 0
              ? `${summary.inProgressChaptersCount} bab sedang dipelajari`
              : summary.completedChaptersCount > 0
                ? `Lanjut ke Bab ${summary.recommendedChapter}`
                : "Mulai bertahap dari Bab 1"
          }
        />
        <KpiCard
          icon={Award}
          label="Rata-rata Akurasi Kuis"
          value={
            summary.quizAveragePercent !== null ? `${summary.quizAveragePercent}%` : "Belum ada"
          }
          sub={`${summary.totalQuizAttempts} evaluasi kuis tercatat`}
        />
        <KpiCard
          icon={Flame}
          label="Hari Aktif (14 Hari)"
          value={`${summary.activeDaysLast14} hari`}
          sub="Jaga ritme belajar harian Anda"
        />
        <KpiCard
          icon={Target}
          label="Target Ujian JLPT"
          value={`JLPT ${summary.profile.targetLevel}`}
          sub={
            summary.profile.targetLevel === "N5"
              ? "Fokus Bab 1–25"
              : "Fokus Bab 26–50"
          }
        />
      </div>

      {/* Rekomendasi Bab / Checkpoint Unit & Cincin Progres N5 / N4 */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card flex min-w-0 flex-col justify-between p-6 sm:p-8 lg:col-span-2">
          {summary.pendingUnitTryout !== null ? (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="badge bg-warm-100 text-warm-800 ring-1 ring-warm-300/90 dark:bg-warm-950 dark:text-warm-200 dark:ring-warm-700">
                    Gerbang Checkpoint Wajib
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Syarat Buka Bab {summary.recommendedChapter}
                  </span>
                </div>

                <h2 className="mt-4 text-2xl font-bold text-slate-950 dark:text-white">
                  Mini-Tryout Unit {summary.pendingUnitTryout} (Bab{" "}
                  {(summary.pendingUnitTryout - 1) * 5 + 1}–{summary.pendingUnitTryout * 5})
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Seluruh 5 bab di Unit {summary.pendingUnitTryout} sudah tuntas! Selesaikan{" "}
                  {UNIT_TRYOUT_QUESTION_COUNT} soal acak gabungan dengan skor minimal{" "}
                  {PASSING_SCORE_PERCENT}% untuk membuka Bab {summary.recommendedChapter}.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={`/bab/tryout/${summary.pendingUnitTryout}`}
                  className="btn-primary px-5 py-2.5"
                >
                  Mulai Mini-Tryout Unit {summary.pendingUnitTryout}
                  <ArrowRight className="size-4" />
                </Link>
                <Link href="/bab" className="btn-secondary text-xs">
                  Lihat Kurikulum
                </Link>
              </div>
            </>
          ) : showN5ExamAsNextStep ? (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="badge gap-1 bg-teal-100 text-teal-800 ring-1 ring-teal-300 dark:bg-teal-950/70 dark:text-teal-300 dark:ring-teal-700">
                    <Trophy className="size-3" />
                    Evaluasi Penutup JLPT N5
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {N5_GRAND_EXAM_QUESTION_COUNT} Soal · 40 Menit
                  </span>
                </div>

                <h2 className="mt-4 text-2xl font-bold text-slate-950 dark:text-white">
                  Ujian Akbar JLPT N5 (Bab 1–25)
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Luar biasa! Seluruh 25 bab dan 5 Mini-Tryout JLPT N5 sudah tuntas. Kerjakan
                  simulasi {N5_GRAND_EXAM_QUESTION_COUNT} soal acak lintas Unit 1–5 (minimal{" "}
                  {PASSING_SCORE_PERCENT}%) untuk meraih Lencana Kelulusan JLPT N5!
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/bab/ujian-n5" className="btn-primary px-5 py-2.5">
                  Mulai Ujian Akbar N5
                  <ArrowRight className="size-4" />
                </Link>
                <Link href="/bab" className="btn-secondary text-xs">
                  Lihat Kurikulum
                </Link>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:ring-brand-800">
                    Rekomendasi Berikutnya
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Tingkat {nextChapter.level}
                  </span>
                </div>

                <h2 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                  Bab {nextChapter.bab}: {nextChapter.tema}
                </h2>
                <p className="jp mt-1.5 text-base text-slate-600 dark:text-slate-300">
                  Fokus tata bahasa: {nextChapter.fokus}
                </p>

                <div className="mt-6">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span>Kemajuan bab ini</span>
                    <span>{nextPct}%</span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all"
                      style={{ width: `${nextPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href={`/bab/${nextChapter.bab}`} className="btn-primary px-5 py-2.5">
                  {nextPct > 0 ? "Lanjutkan Bab Ini" : "Buka Ruang Belajar"}
                  <ArrowRight className="size-4" />
                </Link>
                <Link href="/kana" className="btn-secondary text-xs">
                  Pemanasan Huruf Kana
                </Link>
              </div>
            </>
          )}
        </div>

        {/* Cincin Progres JLPT N5 & N4 */}
        <div className="card p-6 sm:p-7">
          <h2 className="font-bold text-slate-900 dark:text-white">Penguasaan Jalur JLPT</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Persentase rata-rata seluruh bagian pada tiap tingkat.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <ProgressRing
              percent={summary.n5AveragePercent}
              label="JLPT N5"
              sub="Bab 1–25"
              colorClass="text-emerald-500"
            />
            <ProgressRing
              percent={summary.n4AveragePercent}
              label="JLPT N4"
              sub="Bab 26–50"
              colorClass="text-sky-500"
            />
          </div>

          <div className="mt-6 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-950">
            <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
              <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
              Preferensi: {summary.profile.showFurigana ? "Furigana Aktif" : "Tanpa Furigana"}
            </span>
            <Link
              href="/pengaturan"
              className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Ubah
            </Link>
          </div>
        </div>
      </div>

      {/* Peta Visual Penguasaan 50 Bab */}
      <section className="card p-6 sm:p-7" aria-labelledby="peta-bab-heading">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Grid2x2Check className="size-5 text-slate-500 dark:text-slate-400" />
            <div>
              <h2 id="peta-bab-heading" className="text-lg font-bold text-slate-900 dark:text-white">
                Peta Penguasaan 50 Bab
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Klik nomor bab untuk langsung menuju ruang belajarnya.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-slate-100 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700" />
              Belum dimulai
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-amber-100 ring-1 ring-amber-300 dark:bg-amber-950 dark:ring-amber-700" />
              Sedang dipelajari
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-emerald-500" />
              Tuntas (100%)
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <MasteryBlock
            title="JLPT N5 · Bab 1–25"
            start={1}
            end={25}
            progressByChapter={summary.progressByChapter}
          />
          <MasteryBlock
            title="JLPT N4 · Bab 26–50"
            start={26}
            end={50}
            progressByChapter={summary.progressByChapter}
          />
        </div>
      </section>

      {/* Riwayat Kuis Terakhir */}
      <section className="card p-6 sm:p-7" aria-labelledby="riwayat-kuis-heading">
        <div className="flex items-center gap-2.5">
          <CalendarCheck2 className="size-5 text-slate-500 dark:text-slate-400" />
          <h2 id="riwayat-kuis-heading" className="text-lg font-bold text-slate-900 dark:text-white">
            Riwayat Evaluasi Kuis Terakhir
          </h2>
        </div>

        {summary.recentAttempts.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Belum ada riwayat kuis yang tercatat. Selesaikan latihan kuis di akhir bab untuk
            melihat rekap skor dan perkembangan akurasi Anda di sini.
          </p>
        ) : (
          <>
            {/* Tampilan Kartu Vertikal Khusus Mobile (Zero Horizontal Swipe) */}
            <div className="mt-4 space-y-2.5 md:hidden">
              {summary.recentAttempts.map((attempt) => {
                const meta = CHAPTERS.find((c) => c.bab === attempt.chapter);
                const isN5Exam = isN5GrandExamAttempt(attempt.chapter, attempt.total);
                const isUnitTryout =
                  !isN5Exam &&
                  attempt.total === UNIT_TRYOUT_QUESTION_COUNT &&
                  attempt.chapter % 5 === 0;
                const unitId = attempt.chapter / 5;
                const attemptHref = isN5Exam
                  ? "/bab/ujian-n5"
                  : isUnitTryout
                    ? `/bab/tryout/${unitId}`
                    : `/bab/${attempt.chapter}`;
                const attemptLabel = isN5Exam
                  ? "Ujian Akbar JLPT N5 (Bab 1–25)"
                  : isUnitTryout
                    ? `Mini-Tryout Unit ${unitId} (Bab ${attempt.chapter - 4}–${attempt.chapter})`
                    : `Bab ${attempt.chapter}${meta ? `: ${meta.tema}` : ""}`;
                const pct = Math.round((attempt.score / attempt.total) * 100);
                const passed = isQuizPassing(attempt.score, attempt.total);
                const formattedDate = attempt.createdAt
                  ? new Date(attempt.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "–";

                return (
                  <Link
                    key={attempt.id}
                    href={attemptHref}
                    className="block rounded-xl border border-stone-200/85 bg-warm-50/50 p-3.5 transition-colors hover:border-brand-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-brand-600"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 flex-1 text-sm font-bold text-slate-900 dark:text-white">
                        {attemptLabel}
                      </p>
                      <span
                        className={`badge shrink-0 ${
                          passed
                            ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                            : "bg-warm-100 text-warm-700 dark:bg-warm-950 dark:text-warm-200"
                        }`}
                      >
                        {pct}% · {passed ? "Lulus" : `Perlu ≥${PASSING_SCORE_PERCENT}%`}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Skor: <strong className="text-slate-700 dark:text-slate-200">{attempt.score} / {attempt.total}</strong>
                      </span>
                      <span>{formattedDate}</span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Tampilan Tabel Penuh Khusus Desktop / Tablet (md+) */}
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-4">Bab</th>
                    <th className="py-2.5 pr-4">Skor</th>
                    <th className="py-2.5 pr-4">Akurasi</th>
                    <th className="py-2.5 text-right">Tanggal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {summary.recentAttempts.map((attempt) => {
                    const meta = CHAPTERS.find((c) => c.bab === attempt.chapter);
                    const isN5Exam = isN5GrandExamAttempt(attempt.chapter, attempt.total);
                    const isUnitTryout =
                      !isN5Exam &&
                      attempt.total === UNIT_TRYOUT_QUESTION_COUNT &&
                      attempt.chapter % 5 === 0;
                    const unitId = attempt.chapter / 5;
                    const attemptHref = isN5Exam
                      ? "/bab/ujian-n5"
                      : isUnitTryout
                        ? `/bab/tryout/${unitId}`
                        : `/bab/${attempt.chapter}`;
                    const attemptLabel = isN5Exam
                      ? "Ujian Akbar JLPT N5 (Bab 1–25)"
                      : isUnitTryout
                        ? `Mini-Tryout Unit ${unitId} (Bab ${attempt.chapter - 4}–${attempt.chapter})`
                        : `Bab ${attempt.chapter}${meta ? `: ${meta.tema}` : ""}`;
                    const pct = Math.round((attempt.score / attempt.total) * 100);
                    const formattedDate = attempt.createdAt
                      ? new Date(attempt.createdAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "–";

                    return (
                      <tr key={attempt.id}>
                        <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                          <Link
                            href={attemptHref}
                            className="hover:text-brand-600 dark:hover:text-brand-400"
                          >
                            {attemptLabel}
                          </Link>
                        </td>
                        <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                          {attempt.score} / {attempt.total}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`badge ${
                              isQuizPassing(attempt.score, attempt.total)
                                ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                                : "bg-warm-100 text-warm-700 dark:bg-warm-950 dark:text-warm-200"
                            }`}
                          >
                            {pct}% · {isQuizPassing(attempt.score, attempt.total) ? "Lulus" : `Perlu ≥${PASSING_SCORE_PERCENT}%`}
                          </span>
                        </td>
                        <td className="py-3 text-right text-xs text-slate-500 dark:text-slate-400">
                          {formattedDate}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function MasteryBlock({
  title,
  start,
  end,
  progressByChapter,
}: {
  title: string;
  start: number;
  end: number;
  progressByChapter: Record<number, ChapterProgressRow>;
}) {
  const chapters = CHAPTERS.filter((c) => c.bab >= start && c.bab <= end);

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
      <p className="mb-3 text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
        {title}
      </p>
      <div className="grid grid-cols-5 gap-2 xl:grid-cols-10">
        {chapters.map((ch) => {
          const pct = progressByChapter[ch.bab]?.percent ?? 0;
          let tileStyle =
            "bg-white text-slate-600 ring-1 ring-slate-200/90 hover:ring-slate-400 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800 dark:hover:ring-slate-600";
          if (pct >= 100) {
            tileStyle = "bg-emerald-600 text-white shadow-2xs hover:bg-emerald-700";
          } else if (pct > 0) {
            tileStyle =
              "bg-warm-100 text-warm-700 ring-1 ring-warm-300 hover:bg-warm-200 hover:text-warm-950 dark:bg-warm-950/80 dark:text-warm-200 dark:ring-warm-700 dark:hover:bg-warm-900 dark:hover:text-white";
          }

          return (
            <Link
              key={ch.bab}
              href={`/bab/${ch.bab}`}
              title={`Bab ${ch.bab}: ${ch.tema} (${pct}%)`}
              className={`flex h-9 items-center justify-center rounded-lg text-xs font-bold transition-all hover:-translate-y-0.5 ${tileStyle}`}
            >
              {ch.bab}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof BookOpen;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
        <span className="flex size-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
    </div>
  );
}

function ProgressRing({
  percent,
  label,
  sub,
  colorClass,
}: {
  percent: number;
  label: string;
  sub: string;
  colorClass: string;
}) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-100 p-3.5 text-center dark:border-slate-800">
      <div className="relative flex size-24 items-center justify-center">
        <svg className="size-24 -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-slate-100 dark:text-slate-800"
          />
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={colorClass}
          />
        </svg>
        <span className="absolute text-base font-bold text-slate-900 dark:text-white">
          {clamped}%
        </span>
      </div>
      <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{label}</p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{sub}</p>
    </div>
  );
}
