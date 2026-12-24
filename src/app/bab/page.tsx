import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BookOpenCheck } from "lucide-react";
import { AVAILABLE_CHAPTERS, CHAPTERS } from "@/content/chapters";
import { getOptionalUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  N5_GRAND_EXAM_QUESTION_COUNT,
  UNIT_TRYOUT_QUESTION_COUNT,
  isN5GrandExamAttempt,
  isQuizPassing,
} from "@/lib/quiz-rules";
import { ChapterBrowser } from "./chapter-browser";
import { RouteLoadingSignal } from "@/components/navigation-progress";

export const metadata: Metadata = { title: "Kurikulum 50 Bab JLPT N5–N4" };

export default function ChapterListPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
            Silabus Terstruktur
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Kurikulum 50 Bab Bahasa Jepang
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Mengikuti urutan pola kalimat dasar hingga menengah (JLPT N5–N4). Setiap bab dilengkapi
            Flashcard 3D, penjelasan tata bahasa, pemutar dialog Kaiwa, Kanji, dan kuis interaktif.
          </p>
        </div>

        <Link
          href="/referensi"
          className="card group flex shrink-0 items-center gap-3 border-brand-300/70 bg-gradient-to-br from-brand-50/80 via-white to-warm-50/70 px-4 py-3 transition hover:border-brand-400 dark:border-brand-800/70 dark:from-brand-950/50 dark:via-[#111824] dark:to-slate-950/60 dark:hover:border-brand-700"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950">
            <BookOpenCheck className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-950 dark:text-white">
              Buku Saku Referensi N5
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Konjugasi, Angka/Jam, Kalender, Counters &amp; Keluarga
            </p>
          </div>
          <ArrowRight className="size-4 shrink-0 text-brand-700 transition-transform group-hover:translate-x-0.5 dark:text-brand-300" />
        </Link>
      </div>

      <div className="mt-8">
        <Suspense
          fallback={
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <RouteLoadingSignal />
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="card space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <div className="skeleton h-6 w-20 rounded-full" />
                    <div className="skeleton h-5 w-14 rounded-full" />
                  </div>
                  <div className="skeleton h-5 w-4/5 rounded-lg" />
                  <div className="skeleton h-4 w-3/5 rounded-lg" />
                  <div className="skeleton mt-2 h-2 w-full rounded-full" />
                </div>
              ))}
            </div>
          }
        >
          <ChapterBrowserLoader />
        </Suspense>
      </div>
    </div>
  );
}

async function ChapterBrowserLoader() {
  const user = await getOptionalUser();
  const progressMap: Record<number, number> = {};
  let passedChapters: number[] = [];
  let passedUnits: number[] = [];
  let n5ExamPassed = false;
  let n5ExamBestPercent: number | null = null;

  if (user && isSupabaseConfigured) {
    const supabase = await createClient();
    const [{ data: progData }, { data: tryoutData }] = await Promise.all([
      supabase
        .from("chapter_progress")
        .select("chapter, percent, completed_sections")
        .eq("user_id", user.id),
      supabase
        .from("quiz_attempts")
        .select("chapter, score, total")
        .eq("user_id", user.id)
        .in("total", [UNIT_TRYOUT_QUESTION_COUNT, N5_GRAND_EXAM_QUESTION_COUNT]),
    ]);

    const passedChSet = new Set<number>();
    for (const row of progData ?? []) {
      const ch = Number(row.chapter);
      progressMap[ch] = Number(row.percent ?? 0);
      if (
        Array.isArray(row.completed_sections) &&
        row.completed_sections.includes("kuis")
      ) {
        passedChSet.add(ch);
      }
    }

    const passedUnitSet = new Set<number>();
    for (const row of tryoutData ?? []) {
      const ch = Number(row.chapter);
      const sc = Number(row.score);
      const tot = Number(row.total);
      if (isN5GrandExamAttempt(ch, tot)) {
        const pct = Math.round((sc / tot) * 100);
        if (n5ExamBestPercent === null || pct > n5ExamBestPercent) {
          n5ExamBestPercent = pct;
        }
        if (isQuizPassing(sc, tot)) n5ExamPassed = true;
      } else if (
        tot === UNIT_TRYOUT_QUESTION_COUNT &&
        ch % 5 === 0 &&
        ch >= 5 &&
        ch <= 50 &&
        isQuizPassing(sc, tot)
      ) {
        passedUnitSet.add(ch / 5);
      }
    }

    passedChapters = Array.from(passedChSet);
    passedUnits = Array.from(passedUnitSet);
  }

  return (
    <ChapterBrowser
      chapters={CHAPTERS}
      availableChapters={Array.from(AVAILABLE_CHAPTERS)}
      passedChapters={passedChapters}
      passedUnits={passedUnits}
      n5ExamPassed={n5ExamPassed}
      n5ExamBestPercent={n5ExamBestPercent}
      isLoggedIn={Boolean(user)}
      isAdmin={Boolean(user?.isAdmin)}
      progressPercentByChapter={progressMap}
    />
  );
}
