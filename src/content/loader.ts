import "server-only";
import { randomInt } from "node:crypto";
import { FINAL_QUIZ_QUESTION_COUNT } from "@/lib/quiz-rules";
import type {
  PublicChapterContent,
  PublicQuizQuestion,
  ServerChapterContent,
  ServerQuizQuestion,
} from "./types";
import { CURRICULUM_UNITS } from "./chapters";

/**
 * Registrasi lazy dynamic import materi bab per file.
 * Keunggulan:
 * 1. Membuka Bab X hanya memuat & mengurai 1 file JSON (~18 KB), bukan seluruh 25–50 bab sekaligus.
 * 2. Tetap statis terhadap bundler (Vercel Serverless & Turbopack tahu persis semua chunk JSON).
 * 3. Hasil parse disimpan di memori proses (CHAPTER_CACHE) untuk akses instan berikutnya.
 */
const CHAPTER_LOADERS: Record<number, () => Promise<{ default: unknown }>> = {
  1: () => import("./bab/bab-01.json"),
  2: () => import("./bab/bab-02.json"),
  3: () => import("./bab/bab-03.json"),
  4: () => import("./bab/bab-04.json"),
  5: () => import("./bab/bab-05.json"),
  6: () => import("./bab/bab-06.json"),
  7: () => import("./bab/bab-07.json"),
  8: () => import("./bab/bab-08.json"),
  9: () => import("./bab/bab-09.json"),
  10: () => import("./bab/bab-10.json"),
  11: () => import("./bab/bab-11.json"),
  12: () => import("./bab/bab-12.json"),
  13: () => import("./bab/bab-13.json"),
  14: () => import("./bab/bab-14.json"),
  15: () => import("./bab/bab-15.json"),
  16: () => import("./bab/bab-16.json"),
  17: () => import("./bab/bab-17.json"),
  18: () => import("./bab/bab-18.json"),
  19: () => import("./bab/bab-19.json"),
  20: () => import("./bab/bab-20.json"),
  21: () => import("./bab/bab-21.json"),
  22: () => import("./bab/bab-22.json"),
  23: () => import("./bab/bab-23.json"),
  24: () => import("./bab/bab-24.json"),
  25: () => import("./bab/bab-25.json"),
};

const CHAPTER_CACHE = new Map<number, ServerChapterContent>();

function secureShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/**
 * Memuat materi satu bab secara lazy di sisi server + cache memori,
 * atau mengembalikan null jika bab belum ditulis.
 */
export async function loadServerChapter(
  bab: number,
): Promise<ServerChapterContent | null> {
  if (!Number.isInteger(bab) || bab < 1 || bab > 50) return null;

  const cached = CHAPTER_CACHE.get(bab);
  if (cached) return cached;

  const loader = CHAPTER_LOADERS[bab];
  if (!loader) return null;

  const mod = await loader();
  const content = mod.default as ServerChapterContent;
  CHAPTER_CACHE.set(bab, content);
  return content;
}

/**
 * Mengambil N soal (default 15) secara acak dari bank soal bab,
 * memprioritaskan soal yang TIDAK muncul pada percobaan sebelumnya,
 * mengacak urutan opsi jawaban & potongan kata, serta membuang seluruh kunci jawaban.
 */
export function samplePublicQuizQuestions(
  bank: ServerQuizQuestion[],
  options?: {
    count?: number;
    excludeQuestionIds?: string[];
  },
): PublicQuizQuestion[] {
  const targetCount = Math.min(options?.count ?? FINAL_QUIZ_QUESTION_COUNT, bank.length);
  const excludeSet = new Set(options?.excludeQuestionIds ?? []);

  const freshPool = secureShuffle(bank.filter((q) => !excludeSet.has(q.id)));
  const recentPool = secureShuffle(bank.filter((q) => excludeSet.has(q.id)));

  const picked = [...freshPool, ...recentPool].slice(0, targetCount);
  const finalOrder = secureShuffle(picked);

  return finalOrder.map((q): PublicQuizQuestion => {
    if (q.type === "multiple_choice") {
      const shuffledOptions = secureShuffle(
        q.options.map((text, origIndex) => ({ origIndex, text })),
      );
      return {
        id: q.id,
        type: "multiple_choice",
        prompt: q.prompt,
        promptJp: q.promptJp,
        options: shuffledOptions,
      };
    }

    // Pastikan urutan token acak tidak kebetulan sama persis dengan kunci jawaban
    let shuffledTokens = secureShuffle(q.tokens);
    if (
      q.tokens.length > 1 &&
      shuffledTokens.every((tok, idx) => tok === q.correctOrder[idx])
    ) {
      shuffledTokens = [...shuffledTokens.slice(1), shuffledTokens[0]!];
    }

    return {
      id: q.id,
      type: "sentence_order",
      prompt: q.prompt,
      tokens: shuffledTokens,
    };
  });
}

/**
 * Menghapus kunci jawaban dan mengambil 15 soal acak sebelum data dikirim ke Client Component.
 */
export function toPublicChapterContent(
  serverContent: ServerChapterContent,
  excludeQuestionIds?: string[],
): PublicChapterContent {
  return {
    ...serverContent,
    quizBankSize: serverContent.kuis.length,
    kuis: samplePublicQuizQuestions(serverContent.kuis, {
      count: FINAL_QUIZ_QUESTION_COUNT,
      excludeQuestionIds,
    }),
  };
}

/**
 * Mengumpulkan bank soal dari 5 bab dalam 1 Unit secara paralel untuk Mini-Tryout Checkpoint.
 * Hanya memuat 5 bab milik unit tersebut (bukan seluruh kurikulum).
 */
export async function loadUnitTryoutBank(
  unitId: number,
): Promise<ServerQuizQuestion[] | null> {
  const unit = CURRICULUM_UNITS.find((u) => u.id === unitId);
  if (!unit) return null;

  const chapterNums = Array.from(
    { length: unit.endBab - unit.startBab + 1 },
    (_, i) => unit.startBab + i,
  );
  const chapters = await Promise.all(chapterNums.map((b) => loadServerChapter(b)));

  const combined: ServerQuizQuestion[] = [];
  for (const ch of chapters) {
    if (!ch || !ch.kuis?.length) return null;
    combined.push(...ch.kuis);
  }
  return combined;
}

/**
 * Menarik 20 soal acak proporsional (4 soal per bab) untuk Mini-Tryout Unit (5 bab = 20 soal).
 */
export async function sampleUnitTryoutQuestions(
  unitId: number,
  excludeQuestionIds?: string[],
): Promise<{ questions: PublicQuizQuestion[]; bankSize: number } | null> {
  const unit = CURRICULUM_UNITS.find((u) => u.id === unitId);
  if (!unit) return null;

  const chapterNums = Array.from(
    { length: unit.endBab - unit.startBab + 1 },
    (_, i) => unit.startBab + i,
  );
  const chapters = await Promise.all(chapterNums.map((b) => loadServerChapter(b)));

  const excludeSet = new Set(excludeQuestionIds ?? []);
  const pickedAll: ServerQuizQuestion[] = [];
  let totalBank = 0;

  for (const ch of chapters) {
    if (!ch || !ch.kuis?.length) return null;
    totalBank += ch.kuis.length;

    const fresh = secureShuffle(ch.kuis.filter((q) => !excludeSet.has(q.id)));
    const recent = secureShuffle(ch.kuis.filter((q) => excludeSet.has(q.id)));
    pickedAll.push(...[...fresh, ...recent].slice(0, 4));
  }

  return {
    bankSize: totalBank,
    questions: samplePublicQuizQuestions(pickedAll, { count: pickedAll.length }),
  };
}

/**
 * Mengumpulkan seluruh bank soal JLPT N5 (Bab 1–25 = 1.500 soal) secara paralel
 * beserta peta questionId → nomor bab untuk membuat Rapor Diagnostik per Unit.
 */
export async function loadN5GrandExamBank(): Promise<{
  bank: ServerQuizQuestion[];
  chapterByQuestionId: Map<string, number>;
} | null> {
  const chapterNums = Array.from({ length: 25 }, (_, i) => i + 1);
  const chapters = await Promise.all(chapterNums.map((b) => loadServerChapter(b)));

  const bank: ServerQuizQuestion[] = [];
  const chapterByQuestionId = new Map<string, number>();

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    if (!ch || !ch.kuis?.length) return null;
    for (const q of ch.kuis) {
      bank.push(q);
      chapterByQuestionId.set(q.id, ch.bab);
    }
  }

  return { bank, chapterByQuestionId };
}

/**
 * Menarik 50 soal acak proporsional untuk Ujian Akbar JLPT N5:
 * tepat 2 soal dari setiap Bab 1–25 (= 10 soal per Unit 1–5) dari bank 1.500 soal.
 */
export async function sampleN5GrandExamQuestions(
  excludeQuestionIds?: string[],
): Promise<{ questions: PublicQuizQuestion[]; bankSize: number } | null> {
  const chapterNums = Array.from({ length: 25 }, (_, i) => i + 1);
  const chapters = await Promise.all(chapterNums.map((b) => loadServerChapter(b)));

  const excludeSet = new Set(excludeQuestionIds ?? []);
  const pickedAll: ServerQuizQuestion[] = [];
  let totalBank = 0;

  for (const ch of chapters) {
    if (!ch || !ch.kuis?.length) return null;
    totalBank += ch.kuis.length;

    const fresh = secureShuffle(ch.kuis.filter((q) => !excludeSet.has(q.id)));
    const recent = secureShuffle(ch.kuis.filter((q) => excludeSet.has(q.id)));
    pickedAll.push(...[...fresh, ...recent].slice(0, 2));
  }

  return {
    bankSize: totalBank,
    questions: samplePublicQuizQuestions(pickedAll, { count: pickedAll.length }),
  };
}
