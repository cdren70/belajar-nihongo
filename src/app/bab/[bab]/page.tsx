import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookDashed,
  ChevronLeft,
  ChevronRight,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { CHAPTERS } from "@/content/chapters";
import { loadServerChapter, toPublicChapterContent } from "@/content/loader";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  PASSING_SCORE_PERCENT,
  UNIT_TRYOUT_QUESTION_COUNT,
  getChapterLockReason,
  getMinCorrectToPass,
  isChapterUnlocked,
} from "@/lib/quiz-rules";
import { getUserMasterySets } from "@/lib/data/user-data";
import { ChapterWorkspace } from "@/components/learning/chapter-workspace";
import { RouteLoadingSignal } from "@/components/navigation-progress";

export function generateStaticParams() {
  return CHAPTERS.map((c) => ({ bab: String(c.bab) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ bab: string }>;
}): Promise<Metadata> {
  const { bab } = await params;
  const num = Number(bab);
  const meta = CHAPTERS.find((c) => c.bab === num);
  if (!meta) return { title: "Bab Tidak Ditemukan" };
  return {
    title: `Bab ${meta.bab}: ${meta.tema}`,
  };
}

export default function ChapterDetailPage({
  params,
}: {
  params: Promise<{ bab: string }>;
}) {
  return (
    <div className="container-page py-8 md:py-12">
      <div className="space-y-6">
        {/* Header LCP ringan (hanya membaca params statis tanpa auth/DB) di dalam Suspense terpisah agar Instant Navigation = 0 insight */}
        <Suspense
          fallback={
            <div className="space-y-2.5">
              <div className="skeleton h-4 w-36 rounded-lg" />
              <div className="skeleton h-8 w-72 max-w-full rounded-xl" />
              <div className="skeleton h-4 w-96 max-w-full rounded-lg" />
            </div>
          }
        >
          <ChapterStaticHeader paramsPromise={params} />
        </Suspense>

        <Suspense
          fallback={
            <div className="space-y-4">
              <RouteLoadingSignal />
              <div className="card flex items-center gap-2 overflow-hidden p-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="skeleton h-9 w-24 shrink-0 rounded-xl" />
                ))}
              </div>
              <div className="card space-y-5 p-6">
                <div className="flex items-center justify-between">
                  <div className="skeleton h-6 w-40 rounded-lg" />
                  <div className="skeleton h-6 w-20 rounded-full" />
                </div>
                <div className="skeleton mx-auto h-64 w-full max-w-xl rounded-2xl" />
              </div>
            </div>
          }
        >
          <AuthenticatedChapterBody paramsPromise={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function ChapterStaticHeader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ bab: string }>;
}) {
  const { bab } = await paramsPromise;
  const num = Number(bab);
  if (!Number.isInteger(num) || num < 1 || num > 50) notFound();

  const meta = CHAPTERS.find((c) => c.bab === num);
  if (!meta) notFound();

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <Link
          href="/bab"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="size-4" />
          Kurikulum 50 Bab
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <span
            className={`badge ${
              meta.level === "N5"
                ? "bg-teal-100/85 text-teal-800 ring-1 ring-teal-300/90 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800"
                : "bg-sky-100/85 text-sky-800 ring-1 ring-sky-300/90 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800"
            }`}
          >
            JLPT {meta.level}
          </span>
          <span className="jp text-sm font-semibold text-slate-700 dark:text-slate-400">
            {meta.fokus}
          </span>
        </div>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
          Bab {meta.bab}: {meta.tema}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        {num > 1 && (
          <Link
            href={`/bab/${num - 1}`}
            className="btn-secondary whitespace-nowrap px-3 py-2 text-xs"
          >
            <ChevronLeft className="size-4" />
            Bab {num - 1}
          </Link>
        )}
        <Suspense fallback={null}>
          <NextChapterNavButton num={num} />
        </Suspense>
      </div>
    </div>
  );
}

async function NextChapterNavButton({ num }: { num: number }) {
  if (num >= 50) return null;
  const user = await requireUser();
  if (!user.isAdmin) {
    const { passedChapters, passedUnits } = await getUserMasterySets(user.id);
    if (!isChapterUnlocked(num + 1, passedChapters, passedUnits)) return null;
  }
  return (
    <Link
      href={`/bab/${num + 1}`}
      className="btn-secondary whitespace-nowrap px-3 py-2 text-xs"
    >
      Bab {num + 1}
      <ChevronRight className="size-4" />
    </Link>
  );
}

async function AuthenticatedChapterBody({
  paramsPromise,
}: {
  paramsPromise: Promise<{ bab: string }>;
}) {
  const [user, { bab }] = await Promise.all([requireUser(), paramsPromise]);
  const num = Number(bab);
  if (!Number.isInteger(num) || num < 1 || num > 50) notFound();

  const meta = CHAPTERS.find((c) => c.bab === num);
  if (!meta) notFound();

  // Jalankan seluruh query DB & pemuatan 1 JSON bab dalam SATU gelombang paralel
  const supabase = isSupabaseConfigured ? await createClient() : null;
  const masteryPromise = user.isAdmin
    ? Promise.resolve({ passedChapters: new Set<number>(), passedUnits: new Set<number>() })
    : getUserMasterySets(user.id);

  const [
    { passedChapters, passedUnits },
    loadedChapter,
    chProgRes,
    lastAttemptRes,
  ] = await Promise.all([
    masteryPromise,
    loadServerChapter(num),
    supabase
      ? supabase
          .from("chapter_progress")
          .select("completed_sections")
          .eq("user_id", user.id)
          .eq("chapter", num)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      ? supabase
          .from("quiz_attempts")
          .select("answers")
          .eq("user_id", user.id)
          .eq("chapter", num)
          .eq("total", 15)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const lockReason = user.isAdmin
    ? ({ locked: false } as const)
    : getChapterLockReason(num, passedChapters, passedUnits);
  const unlocked = !lockReason.locked;
  const serverContent = unlocked ? loadedChapter : null;

  let completedSections: string[] = [];
  let lastAttemptQuestionIds: string[] = [];

  if (unlocked) {
    if (Array.isArray(chProgRes.data?.completed_sections)) {
      completedSections = chProgRes.data.completed_sections;
    }

    if (Array.isArray(lastAttemptRes.data?.answers)) {
      lastAttemptQuestionIds = lastAttemptRes.data.answers
        .map((a) =>
          typeof a === "object" && a !== null && "questionId" in a
            ? String((a as { questionId: unknown }).questionId)
            : "",
        )
        .filter(Boolean);
    }
  }

  const prevMeta = num > 1 ? CHAPTERS.find((c) => c.bab === num - 1) : null;

  return (
    <div className="space-y-6">
      {(serverContent?.ringkasan || user.isAdmin) && (
        <div className="-mt-3 flex flex-wrap items-center justify-between gap-2">
          {serverContent?.ringkasan && (
            <p className="max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-400">
              {serverContent.ringkasan}
            </p>
          )}
          {user.isAdmin && (
            <span className="badge gap-1 bg-brand-100/90 text-brand-800 ring-1 ring-brand-300 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
              <ShieldCheck className="size-3" />
              Mode Admin
            </span>
          )}
        </div>
      )}

      {lockReason.locked ? (
        /* Gerbang Mode Ketat: terkunci oleh Final Quiz bab sebelumnya ATAU Mini-Tryout Unit */
        <div className="card mx-auto max-w-xl border-warm-300/80 p-8 text-center dark:border-warm-800/70">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-300">
            <Lock className="size-7" />
          </span>
          <span className="badge mt-4 bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-200">
            {lockReason.kind === "unit_tryout"
              ? `Gerbang Checkpoint Unit ${lockReason.requiredUnitId} · Minimal ${PASSING_SCORE_PERCENT}%`
              : `Mode Ketat · Ambang Batas ${PASSING_SCORE_PERCENT}%`}
          </span>
          <h2 className="mt-3 text-xl font-bold text-slate-950 dark:text-white">
            Bab {meta.bab} Masih Terkunci
          </h2>
          {lockReason.kind === "unit_tryout" ? (
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Selamat, Anda telah menuntaskan seluruh bab di{" "}
              <strong>Unit {lockReason.requiredUnitId}</strong>! Untuk membuka{" "}
              <strong>Bab {meta.bab} (awal Unit {lockReason.requiredUnitId + 1})</strong>, Anda
              wajib lulus <strong>Mini-Tryout Unit {lockReason.requiredUnitId}</strong> dengan skor
              minimal{" "}
              <strong>
                {PASSING_SCORE_PERCENT}% ({getMinCorrectToPass(UNIT_TRYOUT_QUESTION_COUNT)}/
                {UNIT_TRYOUT_QUESTION_COUNT} benar)
              </strong>{" "}
              terlebih dahulu.
            </p>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Untuk menjaga penguasaan materi secara bertahap, Anda wajib lulus{" "}
              <strong>Final Quiz Bab {num - 1}</strong>
              {prevMeta ? ` (${prevMeta.tema})` : ""} dengan skor minimal{" "}
              <strong>{PASSING_SCORE_PERCENT}%</strong> terlebih dahulu sebelum membuka Bab{" "}
              {meta.bab}.
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {lockReason.kind === "unit_tryout" ? (
              <Link
                href={`/bab/tryout/${lockReason.requiredUnitId}`}
                className="btn-primary"
              >
                Kerjakan Mini-Tryout Unit {lockReason.requiredUnitId}
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <Link href={`/bab/${num - 1}`} className="btn-primary">
                Buka Bab {num - 1} &amp; Kerjakan Final Quiz
                <ArrowRight className="size-4" />
              </Link>
            )}
            <Link href="/bab" className="btn-secondary">
              Lihat Kurikulum
            </Link>
          </div>
        </div>
      ) : serverContent ? (
        <ChapterWorkspace
          chapter={toPublicChapterContent(serverContent, lastAttemptQuestionIds)}
          initialCompletedSections={completedSections}
          unitTryoutPassed={
            user.isAdmin ? true : num % 5 === 0 ? passedUnits.has(num / 5) : true
          }
        />
      ) : (
        <div className="card mx-auto max-w-xl p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-stone-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <BookDashed className="size-7" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            Materi Bab {meta.bab} Segera Hadir
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Selamat! Bab {meta.bab} sudah terbuka untuk akun Anda. Isi materi untuk{" "}
            <strong>
              Bab {meta.bab}: {meta.tema}
            </strong>{" "}
            (<span className="jp">{meta.fokus}</span>) akan segera ditambahkan pada tahap perluasan
            konten berikutnya.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/bab" className="btn-primary">
              Kembali ke Daftar Bab
            </Link>
            <Link href="/dashboard" className="btn-secondary">
              Ke Dashboard
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
