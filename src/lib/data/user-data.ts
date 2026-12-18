import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  N5_GRAND_EXAM_QUESTION_COUNT,
  UNIT_TRYOUT_QUESTION_COUNT,
  isN5GrandExamAttempt,
  isQuizPassing,
} from "@/lib/quiz-rules";

export type JpFontScale = "normal" | "large" | "xlarge";

export type UserProfile = {
  id: string;
  fullName: string;
  targetLevel: "N5" | "N4";
  showFurigana: boolean;
  showRomaji: boolean;
  jpFontScale: JpFontScale;
};

export type ChapterProgressRow = {
  chapter: number;
  completedSections: string[];
  percent: number;
  updatedAt: string;
};

export type QuizAttemptRow = {
  id: number;
  chapter: number;
  score: number;
  total: number;
  createdAt: string;
};

export type N5ExamStatus = {
  passed: boolean;
  bestScore: number;
  bestTotal: number;
  bestPercent: number;
  passedAt: string | null;
};

export type DashboardSummary = {
  profile: UserProfile;
  progressByChapter: Record<number, ChapterProgressRow>;
  passedChapters: number[];
  passedUnits: number[];
  n5ExamStatus: N5ExamStatus | null;
  completedChaptersCount: number;
  inProgressChaptersCount: number;
  n5AveragePercent: number;
  n4AveragePercent: number;
  quizAveragePercent: number | null;
  totalQuizAttempts: number;
  activeDaysLast14: number;
  recommendedChapter: number;
  pendingUnitTryout: number | null;
  recentAttempts: QuizAttemptRow[];
};

function defaultProfile(userId: string, fallbackName: string): UserProfile {
  return {
    id: userId,
    fullName: fallbackName,
    targetLevel: "N5",
    showFurigana: true,
    showRomaji: false,
    jpFontScale: "normal",
  };
}

export const getUserProfile = cache(async (
  userId: string,
  fallbackName: string,
): Promise<UserProfile> => {
  if (!isSupabaseConfigured) {
    return defaultProfile(userId, fallbackName);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return defaultProfile(userId, fallbackName);
  }

  const scale = data.jp_font_scale;
  const jpFontScale: JpFontScale =
    scale === "large" || scale === "xlarge" ? scale : "normal";

  return {
    id: userId,
    fullName:
      typeof data.full_name === "string" && data.full_name.trim()
        ? data.full_name.trim()
        : fallbackName,
    targetLevel: data.target_level === "N4" ? "N4" : "N5",
    showFurigana: typeof data.show_furigana === "boolean" ? data.show_furigana : true,
    showRomaji: typeof data.show_romaji === "boolean" ? data.show_romaji : false,
    jpFontScale,
  };
});

export async function getUserDashboardSummary(
  userId: string,
  fallbackName: string,
): Promise<DashboardSummary> {
  const empty: DashboardSummary = {
    profile: defaultProfile(userId, fallbackName),
    progressByChapter: {},
    passedChapters: [],
    passedUnits: [],
    n5ExamStatus: null,
    completedChaptersCount: 0,
    inProgressChaptersCount: 0,
    n5AveragePercent: 0,
    n4AveragePercent: 0,
    quizAveragePercent: null,
    totalQuizAttempts: 0,
    activeDaysLast14: 0,
    recommendedChapter: 1,
    pendingUnitTryout: null,
    recentAttempts: [],
  };

  if (!isSupabaseConfigured) return empty;

  await io();
  const supabase = await createClient();

  const [profile, progressRes, quizRes, unitTryoutRes] = await Promise.all([
    getUserProfile(userId, fallbackName),
    supabase
      .from("chapter_progress")
      .select("chapter, completed_sections, percent, updated_at")
      .eq("user_id", userId)
      .order("chapter", { ascending: true }),
    supabase
      .from("quiz_attempts")
      .select("id, chapter, score, total, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("quiz_attempts")
      .select("chapter, score, total, created_at")
      .eq("user_id", userId)
      .in("total", [UNIT_TRYOUT_QUESTION_COUNT, N5_GRAND_EXAM_QUESTION_COUNT]),
  ]);

  const passedUnitsSet = new Set<number>();
  let n5ExamStatus: N5ExamStatus | null = null;
  for (const row of unitTryoutRes.data ?? []) {
    const ch = Number(row.chapter);
    const sc = Number(row.score);
    const tot = Number(row.total);
    if (isN5GrandExamAttempt(ch, tot)) {
      const pct = Math.round((sc / tot) * 100);
      const passed = isQuizPassing(sc, tot);
      if (
        !n5ExamStatus ||
        (passed && !n5ExamStatus.passed) ||
        (passed === n5ExamStatus.passed && sc > n5ExamStatus.bestScore)
      ) {
        n5ExamStatus = {
          passed,
          bestScore: sc,
          bestTotal: tot,
          bestPercent: pct,
          passedAt: passed && row.created_at ? String(row.created_at) : null,
        };
      }
    } else if (
      tot === UNIT_TRYOUT_QUESTION_COUNT &&
      ch % 5 === 0 &&
      ch >= 5 &&
      ch <= 50 &&
      isQuizPassing(sc, tot)
    ) {
      passedUnitsSet.add(ch / 5);
    }
  }
  const passedUnits = Array.from(passedUnitsSet).sort((a, b) => a - b);

  const progressByChapter: Record<number, ChapterProgressRow> = {};
  const passedChapters: number[] = [];
  let completedChaptersCount = 0;
  let inProgressChaptersCount = 0;
  let n5Sum = 0;
  let n4Sum = 0;

  const activityDates = new Set<string>();
  const cutoff14d = Date.now() - 14 * 24 * 60 * 60 * 1000;

  for (const row of progressRes.data ?? []) {
    const percent = Math.min(100, Math.max(0, Number(row.percent ?? 0)));
    const chapter = Number(row.chapter);
    if (chapter < 1 || chapter > 50) continue;

    const secs = Array.isArray(row.completed_sections) ? row.completed_sections : [];
    const passedQuiz = secs.includes("kuis");
    if (passedQuiz) passedChapters.push(chapter);

    progressByChapter[chapter] = {
      chapter,
      completedSections: secs,
      percent,
      updatedAt: String(row.updated_at ?? ""),
    };

    if (passedQuiz) completedChaptersCount += 1;
    else if (percent > 0) inProgressChaptersCount += 1;

    if (chapter <= 25) n5Sum += percent;
    else n4Sum += percent;

    if (row.updated_at) {
      const ts = Date.parse(row.updated_at);
      if (!Number.isNaN(ts) && ts >= cutoff14d) {
        activityDates.add(new Date(ts).toISOString().slice(0, 10));
      }
    }
  }

  const recentAttempts: QuizAttemptRow[] = (quizRes.data ?? []).map((q) => {
    if (q.created_at) {
      const ts = Date.parse(q.created_at);
      if (!Number.isNaN(ts) && ts >= cutoff14d) {
        activityDates.add(new Date(ts).toISOString().slice(0, 10));
      }
    }
    return {
      id: Number(q.id),
      chapter: Number(q.chapter),
      score: Number(q.score),
      total: Math.max(1, Number(q.total)),
      createdAt: String(q.created_at ?? ""),
    };
  });

  const quizAveragePercent =
    recentAttempts.length > 0
      ? Math.round(
          recentAttempts.reduce((acc, item) => acc + (item.score / item.total) * 100, 0) /
            recentAttempts.length,
        )
      : null;

  // Mode Ketat + Checkpoint Unit: tentukan bab atau Mini-Tryout Unit berikutnya
  const passedSet = new Set(passedChapters);
  let recommendedChapter = 1;
  let pendingUnitTryout: number | null = null;
  for (let ch = 1; ch <= 50; ch++) {
    if (!passedSet.has(ch)) {
      recommendedChapter = ch;
      if (ch > 1 && ch % 5 === 1) {
        const reqUnit = (ch - 1) / 5;
        if (!passedUnitsSet.has(reqUnit)) {
          pendingUnitTryout = reqUnit;
        }
      }
      break;
    }
  }

  return {
    profile,
    progressByChapter,
    passedChapters,
    passedUnits,
    n5ExamStatus,
    completedChaptersCount,
    inProgressChaptersCount,
    n5AveragePercent: Math.round(n5Sum / 25),
    n4AveragePercent: Math.round(n4Sum / 25),
    quizAveragePercent,
    totalQuizAttempts: recentAttempts.length,
    activeDaysLast14: activityDates.size,
    recommendedChapter,
    pendingUnitTryout,
    recentAttempts: recentAttempts.slice(0, 6),
  };
}

/**
 * Mengambil himpunan bab & Mini-Tryout Unit yang telah lulus (>= 90%) secara paralel.
 * Status kelulusan Mini-Tryout Unit disimpan tamper-evident di `quiz_attempts`
 * (chapter = unitId * 5, total = 20, score >= 18).
 */
export const getUserMasterySets = cache(async (userId: string): Promise<{
  passedChapters: Set<number>;
  passedUnits: Set<number>;
  n5ExamStatus: N5ExamStatus | null;
}> => {
  const passedChapters = new Set<number>();
  const passedUnits = new Set<number>();
  let n5ExamStatus: N5ExamStatus | null = null;
  if (!isSupabaseConfigured) return { passedChapters, passedUnits, n5ExamStatus };

  const supabase = await createClient();
  const [{ data: progData }, { data: tryoutData }] = await Promise.all([
    supabase
      .from("chapter_progress")
      .select("chapter, completed_sections")
      .eq("user_id", userId),
    supabase
      .from("quiz_attempts")
      .select("chapter, score, total, created_at")
      .eq("user_id", userId)
      .in("total", [UNIT_TRYOUT_QUESTION_COUNT, N5_GRAND_EXAM_QUESTION_COUNT]),
  ]);

  for (const row of progData ?? []) {
    if (
      Array.isArray(row.completed_sections) &&
      row.completed_sections.includes("kuis")
    ) {
      passedChapters.add(Number(row.chapter));
    }
  }

  for (const row of tryoutData ?? []) {
    const ch = Number(row.chapter);
    const sc = Number(row.score);
    const tot = Number(row.total);
    if (isN5GrandExamAttempt(ch, tot)) {
      const pct = Math.round((sc / tot) * 100);
      const passed = isQuizPassing(sc, tot);
      if (
        !n5ExamStatus ||
        (passed && !n5ExamStatus.passed) ||
        (passed === n5ExamStatus.passed && sc > n5ExamStatus.bestScore)
      ) {
        n5ExamStatus = {
          passed,
          bestScore: sc,
          bestTotal: tot,
          bestPercent: pct,
          passedAt: passed && row.created_at ? String(row.created_at) : null,
        };
      }
    } else if (
      tot === UNIT_TRYOUT_QUESTION_COUNT &&
      ch % 5 === 0 &&
      ch >= 5 &&
      ch <= 50 &&
      isQuizPassing(sc, tot)
    ) {
      passedUnits.add(ch / 5);
    }
  }

  return { passedChapters, passedUnits, n5ExamStatus };
});
