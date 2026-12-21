import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookDashed,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { CURRICULUM_UNITS } from "@/content/chapters";
import { sampleN5GrandExamQuestions } from "@/content/loader";
import { requireUser } from "@/lib/auth";
import { getUserMasterySets, getUserProfile } from "@/lib/data/user-data";
import {
  N5_GRAND_EXAM_QUESTION_COUNT,
  PASSING_SCORE_PERCENT,
  getMinCorrectToPass,
  getN5GrandExamReadiness,
  isN5GrandExamUnlocked,
} from "@/lib/quiz-rules";
import { N5GrandExamRunner } from "./n5-exam-runner";
import { RouteLoadingSignal } from "@/components/navigation-progress";

export const metadata: Metadata = {
  title: "Ujian Akbar JLPT N5 (Bab 1–25)",
  description:
    "Simulasi ujian komprehensif 50 soal acak proporsional lintas Bab 1–25 dari bank 1.500 soal JLPT N5, lengkap dengan timer 40 menit dan rapor diagnostik per unit.",
};

export default function N5GrandExamPage() {
  const minCorrect = getMinCorrectToPass(N5_GRAND_EXAM_QUESTION_COUNT);

  return (
    <div className="container-page py-8 md:py-12">
      <div className="space-y-6">
        {/* Static LCP Header: langsung tampil instan tanpa menunggu auth/DB */}
        <div>
          <Link
            href="/bab"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="size-4" />
            Kembali ke Kurikulum 10 Unit
          </Link>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="badge gap-1 bg-teal-100/90 text-teal-800 ring-1 ring-teal-300/90 dark:bg-teal-950/70 dark:text-teal-300 dark:ring-teal-700">
              <Trophy className="size-3" />
              Ujian Kelulusan Level · JLPT N5
            </span>
            <span className="badge bg-warm-100 text-warm-800 ring-1 ring-warm-300/90 dark:bg-warm-950 dark:text-warm-200 dark:ring-warm-700">
              50 Soal · 40 Menit · Bab 1–25
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            Ujian Akbar JLPT N5 (Evaluasi Komprehensif)
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-400">
            Ujian penutup tingkat dasar yang menarik{" "}
            <strong>{N5_GRAND_EXAM_QUESTION_COUNT} soal acak proporsional</strong> (tepat 2 soal
            dari setiap Bab 1–25) dari bank <strong>1.500 soal orisinal</strong>. Raih skor minimal{" "}
            <strong>
              {PASSING_SCORE_PERCENT}% ({minCorrect}/{N5_GRAND_EXAM_QUESTION_COUNT} benar)
            </strong>{" "}
            untuk memperoleh Lencana Kelulusan JLPT N5 dan melihat Rapor Diagnostik per Unit.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="card space-y-5 p-6">
              <RouteLoadingSignal />
              <div className="flex items-center justify-between">
                <div className="skeleton h-5 w-36 rounded-lg" />
                <div className="skeleton h-7 w-24 rounded-full" />
              </div>
              <div className="skeleton h-2 w-full rounded-full" />
              <div className="skeleton h-24 w-full rounded-2xl" />
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton h-14 w-full rounded-xl" />
                ))}
              </div>
            </div>
          }
        >
          <AuthenticatedN5GrandExamBody />
        </Suspense>
      </div>
    </div>
  );
}

async function AuthenticatedN5GrandExamBody() {
  const user = await requireUser();

  // Jalankan pengecekan mastery, profil nama, dan penarikan 50 soal dalam 1 gelombang paralel
  const [mastery, profile, drawnAll] = await Promise.all([
    getUserMasterySets(user.id),
    getUserProfile(user.id, user.name),
    sampleN5GrandExamQuestions(),
  ]);

  const unlocked =
    user.isAdmin || isN5GrandExamUnlocked(mastery.passedChapters, mastery.passedUnits);
  const readiness = getN5GrandExamReadiness(mastery.passedChapters, mastery.passedUnits);
  const drawn = unlocked ? drawnAll : null;

  return (
    <div className="space-y-5">
      {user.isAdmin && (
        <div className="-mt-2 flex flex-wrap items-center gap-2">
          <span className="badge gap-1 bg-brand-100/90 text-brand-800 ring-1 ring-brand-300 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
            <ShieldCheck className="size-3" />
            Mode Admin · Akses Penuh Peninjau
          </span>
        </div>
      )}

      {!unlocked ? (
        <div className="card mx-auto max-w-2xl border-warm-300/80 p-6 text-center sm:p-8 dark:border-warm-800/70">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-300">
            <Lock className="size-7" />
          </span>
          <span className="badge mt-4 bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-200">
            Prasyarat N5 · {readiness.passedN5ChaptersCount}/25 Bab · {readiness.passedN5UnitsCount}/5
            Mini-Tryout
          </span>
          <h2 className="mt-3 text-xl font-bold text-slate-950 dark:text-white">
            Ujian Akbar JLPT N5 Masih Terkunci
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Untuk menjaga kesiapan penuh, Anda wajib menuntaskan seluruh{" "}
            <strong>25 bab JLPT N5 (Bab 1–25)</strong> beserta{" "}
            <strong>5 Mini-Tryout Unit (≥ {PASSING_SCORE_PERCENT}%)</strong> sebelum mengikuti
            Ujian Akbar 50 soal ini.
          </p>

          <div className="mt-6 rounded-xl border border-stone-200 bg-warm-50/70 p-4 text-left dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
              Peta Prasyarat 5 Unit JLPT N5
            </p>
            <ul className="mt-3 divide-y divide-stone-200/70 text-xs dark:divide-slate-800">
              {readiness.units.map((u) => {
                const unitMeta = CURRICULUM_UNITS.find((c) => c.id === u.unitId);
                const unitComplete = u.passedChaptersCount === 5 && u.tryoutPassed;
                return (
                  <li
                    key={u.unitId}
                    className="flex flex-col justify-between gap-1.5 py-2.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 dark:text-white">
                        Unit {u.unitId} (Bab {u.startBab}–{u.endBab})
                      </span>
                      {unitMeta && (
                        <span className="ml-1.5 text-slate-500 dark:text-slate-400">
                          · {unitMeta.judul}
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`font-semibold ${
                          u.passedChaptersCount === 5
                            ? "text-teal-700 dark:text-teal-400"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {u.passedChaptersCount}/5 Bab
                      </span>
                      <span className="text-stone-300 dark:text-slate-700">|</span>
                      {unitComplete ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400">
                          <CheckCircle2 className="size-3.5" />
                          Tryout Lulus
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-warm-700 dark:text-warm-300">
                          <Lock className="size-3" />
                          {u.tryoutPassed ? "Lengkapi Bab" : "Tryout Belum"}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={readiness.nextActionHref} className="btn-primary">
              {readiness.nextActionLabel}
              <ArrowRight className="size-4" />
            </Link>
            <Link href="/bab" className="btn-secondary">
              Lihat Kurikulum
            </Link>
          </div>
        </div>
      ) : drawn ? (
        <N5GrandExamRunner
          learnerName={profile.fullName}
          bankSize={drawn.bankSize}
          initialExamStatus={mastery.n5ExamStatus}
          initialQuestions={drawn.questions}
        />
      ) : (
        <div className="card mx-auto max-w-xl p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-stone-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <BookDashed className="size-7" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-slate-950 dark:text-white">
            Bank Soal JLPT N5 Belum Lengkap
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Ujian Akbar N5 membutuhkan seluruh 25 bab N5 aktif.
          </p>
        </div>
      )}
    </div>
  );
}
