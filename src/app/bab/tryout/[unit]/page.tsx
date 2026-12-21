import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookDashed,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { CHAPTERS, CURRICULUM_UNITS } from "@/content/chapters";
import { sampleUnitTryoutQuestions } from "@/content/loader";
import { requireUser } from "@/lib/auth";
import { getUserMasterySets } from "@/lib/data/user-data";
import {
  PASSING_SCORE_PERCENT,
  UNIT_TRYOUT_QUESTION_COUNT,
  getMinCorrectToPass,
  getMissingChaptersForUnit,
  isUnitTryoutUnlocked,
} from "@/lib/quiz-rules";
import { UnitTryoutRunner } from "./unit-tryout-runner";
import { RouteLoadingSignal } from "@/components/navigation-progress";

export function generateStaticParams() {
  return CURRICULUM_UNITS.map((u) => ({ unit: String(u.id) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ unit: string }>;
}): Promise<Metadata> {
  const { unit } = await params;
  const meta = CURRICULUM_UNITS.find((u) => u.id === Number(unit));
  if (!meta) return { title: "Mini-Tryout Tidak Ditemukan" };
  return {
    title: `Mini-Tryout Unit ${meta.id} (Bab ${meta.startBab}–${meta.endBab})`,
  };
}

export default function UnitTryoutPage({
  params,
}: {
  params: Promise<{ unit: string }>;
}) {
  return (
    <div className="container-page py-8 md:py-12">
      <div className="space-y-6">
        {/* Header LCP ringan (hanya membaca params statis tanpa auth/DB) di dalam Suspense terpisah agar Instant Navigation = 0 insight */}
        <Suspense
          fallback={
            <div className="space-y-2.5">
              <div className="skeleton h-4 w-40 rounded-lg" />
              <div className="skeleton h-8 w-72 max-w-full rounded-xl" />
              <div className="skeleton h-4 w-full max-w-xl rounded-lg" />
            </div>
          }
        >
          <UnitTryoutStaticHeader paramsPromise={params} />
        </Suspense>

        <Suspense
          fallback={
            <div className="card space-y-5 p-6">
              <RouteLoadingSignal />
              <div className="flex items-center justify-between">
                <div className="skeleton h-5 w-32 rounded-lg" />
                <div className="skeleton h-7 w-20 rounded-full" />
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
          <AuthenticatedUnitTryoutBody paramsPromise={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function UnitTryoutStaticHeader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ unit: string }>;
}) {
  const { unit } = await paramsPromise;
  const unitNum = Number(unit);
  const meta = CURRICULUM_UNITS.find((u) => u.id === unitNum);
  if (!meta) notFound();

  const minCorrect = getMinCorrectToPass(UNIT_TRYOUT_QUESTION_COUNT);

  return (
    <div>
      <Link
        href="/bab"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Kembali ke Kurikulum 10 Unit
      </Link>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="badge gap-1 bg-warm-100 text-warm-800 ring-1 ring-warm-300/90 dark:bg-warm-950 dark:text-warm-200 dark:ring-warm-700">
          <Sparkles className="size-3" />
          Mini-Tryout Checkpoint · Unit {meta.id}
        </span>
        <span className="badge bg-teal-100/85 text-teal-800 ring-1 ring-teal-300/90 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
          JLPT {meta.level} · Bab {meta.startBab}–{meta.endBab}
        </span>
      </div>

      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
        Evaluasi Gabungan: {meta.judul}
      </h1>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-400">
        Simulasi {UNIT_TRYOUT_QUESTION_COUNT} soal acak proporsional (4 soal dari setiap bab{" "}
        {meta.startBab}–{meta.endBab}). Wajib mencapai skor minimal{" "}
        <strong>
          {PASSING_SCORE_PERCENT}% ({minCorrect}/{UNIT_TRYOUT_QUESTION_COUNT} benar)
        </strong>{" "}
        {meta.endBab < 50
          ? `untuk membuka Bab ${meta.endBab + 1} (Unit ${meta.id + 1}).`
          : "untuk menuntaskan unit ini."}
      </p>
    </div>
  );
}

async function AuthenticatedUnitTryoutBody({
  paramsPromise,
}: {
  paramsPromise: Promise<{ unit: string }>;
}) {
  const [user, { unit }] = await Promise.all([requireUser(), paramsPromise]);
  const unitNum = Number(unit);
  const meta = CURRICULUM_UNITS.find((u) => u.id === unitNum);
  if (!meta) notFound();

  // Jalankan pengecekan mastery & penarikan soal tryout secara paralel
  const [{ passedChapters, passedUnits }, drawnAll] = await Promise.all([
    user.isAdmin
      ? Promise.resolve({ passedChapters: new Set<number>(), passedUnits: new Set<number>() })
      : getUserMasterySets(user.id),
    sampleUnitTryoutQuestions(meta.id),
  ]);

  const unlocked = user.isAdmin || isUnitTryoutUnlocked(meta.id, passedChapters);
  const alreadyPassed = passedUnits.has(meta.id);
  const missingChapters = getMissingChaptersForUnit(meta.id, passedChapters);
  const nextMissingChapter = missingChapters[0] ?? meta.startBab;
  const drawn = unlocked ? drawnAll : null;

  return (
    <div className="space-y-5">
      {(alreadyPassed || user.isAdmin) && (
        <div className="-mt-2 flex flex-wrap items-center gap-2">
          {alreadyPassed && (
            <span className="badge gap-1 bg-teal-100/90 text-teal-800 ring-1 ring-teal-300 dark:bg-teal-950/70 dark:text-teal-300 dark:ring-teal-700">
              <CheckCircle2 className="size-3" />
              Lulus Checkpoint
            </span>
          )}
          {user.isAdmin && (
            <span className="badge gap-1 bg-brand-100/90 text-brand-800 ring-1 ring-brand-300 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
              <ShieldCheck className="size-3" />
              Mode Admin
            </span>
          )}
        </div>
      )}

      {!unlocked ? (
        <div className="card mx-auto max-w-xl border-warm-300/80 p-7 text-center sm:p-8 dark:border-warm-800/70">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-300">
            <Lock className="size-7" />
          </span>
          <span className="badge mt-4 bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-200">
            Gerbang Mode Ketat · {5 - missingChapters.length}/5 Bab Tuntas
          </span>
          <h2 className="mt-3 text-xl font-bold text-slate-950 dark:text-white">
            Mini-Tryout Unit {meta.id} Masih Terkunci
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Anda wajib menyelesaikan <strong>Final Quiz (≥ {PASSING_SCORE_PERCENT}%)</strong> pada
            seluruh 5 bab di Unit {meta.id} (Bab {meta.startBab}–{meta.endBab}) sebelum mengikuti
            ujian gabungan ini.
          </p>

          <div className="mt-5 rounded-xl border border-stone-200 bg-warm-50/70 p-4 text-left dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
              Status Prasyarat Bab {meta.startBab}–{meta.endBab}
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs">
              {Array.from({ length: 5 }, (_, idx) => meta.startBab + idx).map((babNum) => {
                const done = passedChapters.has(babNum);
                const chMeta = CHAPTERS.find((c) => c.bab === babNum);
                return (
                  <li key={babNum} className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      Bab {babNum}
                      {chMeta ? `: ${chMeta.tema}` : ""}
                    </span>
                    {done ? (
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-teal-700 dark:text-teal-400">
                        <CheckCircle2 className="size-3.5" />
                        Lulus
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-warm-700 dark:text-warm-300">
                        <Lock className="size-3" />
                        Belum lulus
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/bab/${nextMissingChapter}`} className="btn-primary">
              Lanjutkan Bab {nextMissingChapter}
              <ArrowRight className="size-4" />
            </Link>
            <Link href="/bab" className="btn-secondary">
              Lihat Kurikulum
            </Link>
          </div>
        </div>
      ) : drawn ? (
        <UnitTryoutRunner
          unitId={meta.id}
          startBab={meta.startBab}
          endBab={meta.endBab}
          bankSize={drawn.bankSize}
          alreadyPassed={alreadyPassed}
          initialQuestions={drawn.questions}
        />
      ) : (
        <div className="card mx-auto max-w-xl p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-stone-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <BookDashed className="size-7" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-slate-950 dark:text-white">
            Mini-Tryout Unit {meta.id} Segera Hadir
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Mini-Tryout Unit {meta.id} akan otomatis aktif begitu seluruh materi{" "}
            <strong>
              Bab {meta.startBab}–{meta.endBab}
            </strong>{" "}
            selesai ditambahkan.
          </p>
          <div className="mt-6 flex justify-center">
            <Link href="/bab" className="btn-primary">
              Kembali ke Kurikulum
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
