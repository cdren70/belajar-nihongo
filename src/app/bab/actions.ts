"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getVerifiedUser } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security/origin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  MarkSectionCompleteSchema,
  QuizAnswerItemSchema,
  SubmitQuizSchema,
} from "@/lib/security/schemas";
import {
  loadN5GrandExamBank,
  loadServerChapter,
  loadUnitTryoutBank,
  sampleN5GrandExamQuestions,
  samplePublicQuizQuestions,
  sampleUnitTryoutQuestions,
} from "@/content/loader";
import { CURRICULUM_UNITS } from "@/content/chapters";
import {
  FINAL_QUIZ_QUESTION_COUNT,
  N5_GRAND_EXAM_CHAPTER_MARKER,
  N5_GRAND_EXAM_QUESTION_COUNT,
  PASSING_SCORE_PERCENT,
  UNIT_TRYOUT_QUESTION_COUNT,
  getChapterLockReason,
  getMinCorrectToPass,
  getUnitEndChapter,
  getUnitIdForChapter,
  isN5GrandExamUnlocked,
  isQuizPassing,
  isUnitTryoutUnlocked,
} from "@/lib/quiz-rules";
import { getUserMasterySets } from "@/lib/data/user-data";
import type {
  ChapterSectionId,
  PublicQuizQuestion,
  QuizGradingResponse,
  QuizQuestionResult,
  ServerQuizQuestion,
  UnitExamBreakdown,
} from "@/content/types";

const TOTAL_SECTIONS = 6;

const DEMO_QUIZ_SERVER_BANK: ServerQuizQuestion[] = [
  {
    id: "demo-1",
    type: "multiple_choice",
    prompt: "Partikel manakah yang tepat untuk menandai topik kalimat 'Saya adalah mahasiswa'?",
    promptJp: "わたし（　）がくせいです。",
    options: ["は (wa)", "を (o)", "に (ni)", "で (de)"],
    correctIndex: 0,
    pembahasan:
      "Partikel は (dibaca 'wa') menandai topik kalimat dalam pola N₁ は N₂ です (Saya adalah mahasiswa).",
  },
  {
    id: "demo-2",
    type: "sentence_order",
    prompt: "Susun menjadi kalimat: 'Sdr. Tanaka adalah insinyur.'",
    tokens: ["です", "エンジニア", "は", "たなかさん"],
    correctOrder: ["たなかさん", "は", "エンジニア", "です"],
    pembahasan:
      "Urutan pola dasar bahasa Jepang adalah [Topik: たなかさん] + [Partikel: は] + [Predikat Kata Benda: エンジニア] + [Kopula Sopan: です].",
  },
];

function formatLockError(
  chapter: number,
  lock: ReturnType<typeof getChapterLockReason>,
): string {
  if (!lock.locked) return "";
  if (lock.kind === "unit_tryout") {
    return `Bab ${chapter} masih terkunci. Anda wajib lulus Mini-Tryout Unit ${lock.requiredUnitId} (≥ ${PASSING_SCORE_PERCENT}%) terlebih dahulu.`;
  }
  return `Bab ${chapter} masih terkunci. Lulus Final Quiz Bab ${lock.requiredChapter} (≥ ${PASSING_SCORE_PERCENT}%) terlebih dahulu.`;
}

function gradeSubmittedQuestions(
  bank: ServerQuizQuestion[],
  submittedAnswers: z.infer<typeof QuizAnswerItemSchema>[],
): {
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  passingScorePercent: number;
  minCorrectNeeded: number;
  results: QuizQuestionResult[];
} {
  const bankById = new Map(bank.map((q) => [q.id, q]));

  let score = 0;
  const results: QuizQuestionResult[] = [];

  for (const ans of submittedAnswers) {
    const q = bankById.get(ans.questionId);
    if (!q) continue;

    if (q.type === "multiple_choice") {
      const isCorrect =
        ans.type === "multiple_choice" && ans.selectedIndex === q.correctIndex;
      if (isCorrect) score += 1;
      results.push({
        questionId: q.id,
        correct: isCorrect,
        correctAnswerText: q.options[q.correctIndex] ?? "",
        pembahasan: q.pembahasan,
      });
    } else {
      const isCorrect =
        ans.type === "sentence_order" &&
        ans.orderedTokens.length === q.correctOrder.length &&
        ans.orderedTokens.every((tok, idx) => tok === q.correctOrder[idx]);
      if (isCorrect) score += 1;
      results.push({
        questionId: q.id,
        correct: isCorrect,
        correctAnswerText: `${q.correctOrder.join("")}。`,
        pembahasan: q.pembahasan,
      });
    }
  }

  const total = Math.max(1, results.length);
  const percent = Math.round((score / total) * 100);
  const minCorrectNeeded = getMinCorrectToPass(total);
  const passed = isQuizPassing(score, total);

  return {
    score,
    total,
    percent,
    passed,
    passingScorePercent: PASSING_SCORE_PERCENT,
    minCorrectNeeded,
    results,
  };
}

/**
 * Mengambil 15 soal acak baru dari bank 30 soal bab (memprioritaskan soal
 * yang tidak muncul pada percobaan sebelumnya).
 */
export async function startNewChapterQuiz(input: {
  chapter: number;
  previousQuestionIds?: string[];
}): Promise<{ questions?: PublicQuizQuestion[]; error?: string }> {
  if (!(await assertSameOrigin())) {
    return { error: "Origin tidak valid." };
  }
  if (!isSupabaseConfigured) {
    return { error: "Supabase belum dikonfigurasi." };
  }

  const user = await getVerifiedUser();
  if (!user) return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const rate = await checkRateLimit({
    bucket: "quiz:draw",
    identifier: user.id,
    limit: 30,
    windowMs: 5 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const DrawSchema = z.object({
    chapter: z.number().int().min(1).max(50),
    previousQuestionIds: z.array(z.string().max(64)).max(120).optional().default([]),
  });
  const parsed = DrawSchema.safeParse(input);
  if (!parsed.success) return { error: "Parameter bab tidak valid." };

  if (!user.isAdmin) {
    const { passedChapters, passedUnits } = await getUserMasterySets(user.id);
    const lock = getChapterLockReason(parsed.data.chapter, passedChapters, passedUnits);
    if (lock.locked) {
      return { error: formatLockError(parsed.data.chapter, lock) };
    }
  }

  const chapterData = await loadServerChapter(parsed.data.chapter);
  if (!chapterData || chapterData.kuis.length === 0) {
    return { error: "Bank soal untuk bab ini belum tersedia." };
  }

  const questions = samplePublicQuizQuestions(chapterData.kuis, {
    count: FINAL_QUIZ_QUESTION_COUNT,
    excludeQuestionIds: parsed.data.previousQuestionIds,
  });

  return { questions };
}

/**
 * Penilaian Final Quiz 100% di server dengan ambang batas kelulusan 90% (min. 14/15 benar).
 * Bagian `kuis` hanya ditandai selesai (dan membuka bab berikutnya) apabila peserta lulus >= 90%.
 */
export async function submitChapterQuiz(input: unknown): Promise<QuizGradingResponse> {
  if (!(await assertSameOrigin())) {
    return { error: "Permintaan ditolak karena Origin tidak valid." };
  }
  if (!isSupabaseConfigured) {
    return { error: "Supabase belum dikonfigurasi." };
  }

  const user = await getVerifiedUser();
  if (!user) {
    return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
  }

  const rate = await checkRateLimit({
    bucket: "quiz:submit",
    identifier: user.id,
    limit: 20,
    windowMs: 5 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const parsed = SubmitQuizSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Format jawaban kuis tidak valid." };
  }

  // Validasi Mode Ketat + Checkpoint Unit di server (Admin diizinkan meninjau semua bab)
  if (!user.isAdmin) {
    const { passedChapters, passedUnits } = await getUserMasterySets(user.id);
    const lock = getChapterLockReason(parsed.data.chapter, passedChapters, passedUnits);
    if (lock.locked) {
      return { error: formatLockError(parsed.data.chapter, lock) };
    }
  }

  const chapterData = await loadServerChapter(parsed.data.chapter);
  if (!chapterData || chapterData.kuis.length === 0) {
    return { error: "Materi kuis untuk bab ini belum tersedia." };
  }

  // Anti-curang: pastikan jumlah soal unik tepat sesuai aturan Final Quiz (15 soal) dan semua milik bab ini
  const expectedCount = Math.min(FINAL_QUIZ_QUESTION_COUNT, chapterData.kuis.length);
  const validBankIds = new Set(chapterData.kuis.map((q) => q.id));
  const uniqueSubmittedIds = new Set<string>();

  for (const ans of parsed.data.answers) {
    if (!validBankIds.has(ans.questionId) || uniqueSubmittedIds.has(ans.questionId)) {
      return { error: "Daftar soal tidak valid atau terdapat duplikasi." };
    }
    uniqueSubmittedIds.add(ans.questionId);
  }

  if (uniqueSubmittedIds.size !== expectedCount) {
    return {
      error: `Final Quiz wajib memuat tepat ${expectedCount} soal terjawab.`,
    };
  }

  const graded = gradeSubmittedQuestions(chapterData.kuis, parsed.data.answers);
  const supabase = await createClient();

  // Selalu catat riwayat percobaan kuis di `quiz_attempts`
  await supabase.from("quiz_attempts").insert({
    user_id: user.id,
    chapter: parsed.data.chapter,
    score: graded.score,
    total: graded.total,
    answers: parsed.data.answers,
  });

  // Hanya tandai bagian "kuis" selesai & buka bab berikutnya jika LULUS >= 90%
  if (graded.passed) {
    const { data: existingProg } = await supabase
      .from("chapter_progress")
      .select("completed_sections")
      .eq("user_id", user.id)
      .eq("chapter", parsed.data.chapter)
      .maybeSingle();

    const mergedSections = Array.from(
      new Set([...(existingProg?.completed_sections ?? []), "kuis"]),
    );
    const percent = Math.min(
      100,
      Math.round((mergedSections.length / TOTAL_SECTIONS) * 100),
    );

    await supabase.from("chapter_progress").upsert(
      {
        user_id: user.id,
        chapter: parsed.data.chapter,
        completed_sections: mergedSections,
        percent,
      },
      { onConflict: "user_id,chapter" },
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/bab");
  revalidatePath(`/bab/${parsed.data.chapter}`);
  if (parsed.data.chapter % 5 === 0) {
    revalidatePath(`/bab/tryout/${parsed.data.chapter / 5}`);
  } else if (parsed.data.chapter < 50) {
    revalidatePath(`/bab/${parsed.data.chapter + 1}`);
  }

  return {
    ...graded,
    nextChapterUnlocked:
      graded.passed &&
      parsed.data.chapter < 50 &&
      parsed.data.chapter % 5 !== 0,
  };
}

/**
 * Menandai satu bagian bab (kosakata, pola, contoh, kaiwa, kanji) selesai dipelajari.
 */
export async function markChapterSectionDone(input: {
  chapter: number;
  section: ChapterSectionId;
}): Promise<{ ok: boolean; completedSections?: string[]; error?: string }> {
  if (!(await assertSameOrigin())) {
    return { ok: false, error: "Origin tidak valid." };
  }
  if (!isSupabaseConfigured) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const user = await getVerifiedUser();
  if (!user) return { ok: false, error: "Silakan masuk terlebih dahulu." };

  const rate = await checkRateLimit({
    bucket: "progress:section",
    identifier: user.id,
    limit: 40,
    windowMs: 5 * 60 * 1000,
  });
  if (!rate.allowed) return { ok: false, error: rate.message };

  const parsed = MarkSectionCompleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Parameter bagian tidak valid." };

  // Tidak boleh menandai bagian "kuis" selesai secara manual — wajib lewat lulus Final Quiz >= 90%
  if (parsed.data.section === "kuis") {
    return {
      ok: false,
      error: `Bagian Kuis hanya dapat dituntaskan dengan lulus Final Quiz minimal ${PASSING_SCORE_PERCENT}%.`,
    };
  }

  if (!user.isAdmin) {
    const { passedChapters, passedUnits } = await getUserMasterySets(user.id);
    const lock = getChapterLockReason(parsed.data.chapter, passedChapters, passedUnits);
    if (lock.locked) {
      return { ok: false, error: formatLockError(parsed.data.chapter, lock) };
    }
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("chapter_progress")
    .select("completed_sections")
    .eq("user_id", user.id)
    .eq("chapter", parsed.data.chapter)
    .maybeSingle();

  const merged = Array.from(
    new Set([...(existing?.completed_sections ?? []), parsed.data.section]),
  );
  const percent = Math.min(100, Math.round((merged.length / TOTAL_SECTIONS) * 100));

  const { error } = await supabase.from("chapter_progress").upsert(
    {
      user_id: user.id,
      chapter: parsed.data.chapter,
      completed_sections: merged,
      percent,
    },
    { onConflict: "user_id,chapter" },
  );

  if (error) return { ok: false, error: "Gagal menyimpan progres." };

  revalidatePath("/dashboard");
  revalidatePath("/bab");

  return { ok: true, completedSections: merged };
}

/**
 * Penilaian server untuk mini-kuis demo di Beranda (tanpa perlu login).
 */
export async function gradeLandingDemoQuiz(input: unknown): Promise<QuizGradingResponse> {
  if (!(await assertSameOrigin())) {
    return { error: "Origin tidak valid." };
  }

  const rate = await checkRateLimit({
    bucket: "quiz:demo",
    limit: 25,
    windowMs: 5 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const DemoPayloadSchema = z.array(QuizAnswerItemSchema).min(1).max(5);
  const parsed = DemoPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Jawaban demo tidak valid." };
  }

  return gradeSubmittedQuestions(DEMO_QUIZ_SERVER_BANK, parsed.data);
}

/**
 * Mengambil 20 soal acak proporsional (4 soal per bab) untuk Mini-Tryout Checkpoint Unit.
 */
export async function startUnitTryoutQuiz(input: {
  unitId: number;
  previousQuestionIds?: string[];
}): Promise<{ questions?: PublicQuizQuestion[]; error?: string }> {
  if (!(await assertSameOrigin())) {
    return { error: "Origin tidak valid." };
  }
  if (!isSupabaseConfigured) {
    return { error: "Supabase belum dikonfigurasi." };
  }

  const user = await getVerifiedUser();
  if (!user) return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const rate = await checkRateLimit({
    bucket: "tryout:draw",
    identifier: user.id,
    limit: 20,
    windowMs: 5 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const Schema = z.object({
    unitId: z.number().int().min(1).max(10),
    previousQuestionIds: z.array(z.string().max(64)).max(120).optional().default([]),
  });
  const parsed = Schema.safeParse(input);
  if (!parsed.success) return { error: "Parameter unit tidak valid." };

  if (!user.isAdmin) {
    const { passedChapters } = await getUserMasterySets(user.id);
    if (!isUnitTryoutUnlocked(parsed.data.unitId, passedChapters)) {
      const startBab = (parsed.data.unitId - 1) * 5 + 1;
      const endBab = parsed.data.unitId * 5;
      return {
        error: `Mini-Tryout Unit ${parsed.data.unitId} masih terkunci. Selesaikan Final Quiz Bab ${startBab}–${endBab} (≥ ${PASSING_SCORE_PERCENT}%) terlebih dahulu.`,
      };
    }
  }

  const drawn = await sampleUnitTryoutQuestions(
    parsed.data.unitId,
    parsed.data.previousQuestionIds,
  );
  if (!drawn) {
    return { error: "Materi seluruh 5 bab dalam unit ini belum lengkap." };
  }

  return { questions: drawn.questions };
}

/**
 * Penilaian 100% di sisi server untuk Mini-Tryout Checkpoint Unit (20 soal gabungan 5 bab).
 */
export async function submitUnitTryoutQuiz(input: unknown): Promise<QuizGradingResponse> {
  if (!(await assertSameOrigin())) {
    return { error: "Permintaan ditolak karena Origin tidak valid." };
  }
  if (!isSupabaseConfigured) {
    return { error: "Supabase belum dikonfigurasi." };
  }

  const user = await getVerifiedUser();
  if (!user) return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const rate = await checkRateLimit({
    bucket: "tryout:submit",
    identifier: user.id,
    limit: 15,
    windowMs: 5 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const UnitSubmitSchema = z.object({
    unitId: z.number().int().min(1).max(10),
    answers: z.array(QuizAnswerItemSchema).min(1).max(30),
  });
  const parsed = UnitSubmitSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Format jawaban tryout tidak valid." };
  }

  // Validasi keras di server: seluruh 5 bab di unit ini wajib sudah lulus >= 90% (kecuali Admin)
  if (!user.isAdmin) {
    const { passedChapters } = await getUserMasterySets(user.id);
    if (!isUnitTryoutUnlocked(parsed.data.unitId, passedChapters)) {
      const startBab = (parsed.data.unitId - 1) * 5 + 1;
      const endBab = parsed.data.unitId * 5;
      return {
        error: `Mini-Tryout Unit ${parsed.data.unitId} masih terkunci hingga seluruh Bab ${startBab}–${endBab} lulus ≥ ${PASSING_SCORE_PERCENT}%.`,
      };
    }
  }

  const bank = await loadUnitTryoutBank(parsed.data.unitId);
  if (!bank) {
    return { error: "Bank soal untuk unit ini belum tersedia lengkap." };
  }

  const validIds = new Set(bank.map((q) => q.id));
  const uniqueIds = new Set<string>();
  for (const ans of parsed.data.answers) {
    if (!validIds.has(ans.questionId) || uniqueIds.has(ans.questionId)) {
      return { error: "Daftar soal tryout tidak valid atau terdapat duplikasi." };
    }
    uniqueIds.add(ans.questionId);
  }

  if (uniqueIds.size !== UNIT_TRYOUT_QUESTION_COUNT) {
    return {
      error: `Mini-Tryout Unit wajib memuat tepat ${UNIT_TRYOUT_QUESTION_COUNT} soal terjawab.`,
    };
  }

  const graded = gradeSubmittedQuestions(bank, parsed.data.answers);
  const endBab = getUnitEndChapter(parsed.data.unitId);
  const supabase = await createClient();

  // Simpan riwayat & status kelulusan Mini-Tryout Unit ke `quiz_attempts` (tamper-evident)
  await supabase.from("quiz_attempts").insert({
    user_id: user.id,
    chapter: endBab,
    score: graded.score,
    total: graded.total,
    answers: parsed.data.answers,
  });

  revalidatePath("/dashboard");
  revalidatePath("/bab");
  revalidatePath(`/bab/tryout/${parsed.data.unitId}`);
  if (endBab < 50) {
    revalidatePath(`/bab/${endBab + 1}`);
  }

  return {
    ...graded,
    nextChapterUnlocked: graded.passed && endBab < 50,
  };
}

/**
 * Mengambil 50 soal acak proporsional (2 soal per bab dari Bab 1–25) untuk Ujian Akbar JLPT N5.
 */
export async function startN5GrandExam(input?: {
  previousQuestionIds?: string[];
}): Promise<{ questions?: PublicQuizQuestion[]; error?: string }> {
  if (!(await assertSameOrigin())) {
    return { error: "Origin tidak valid." };
  }
  if (!isSupabaseConfigured) {
    return { error: "Supabase belum dikonfigurasi." };
  }

  const user = await getVerifiedUser();
  if (!user) return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const rate = await checkRateLimit({
    bucket: "exam:n5:draw",
    identifier: user.id,
    limit: 15,
    windowMs: 5 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const Schema = z.object({
    previousQuestionIds: z.array(z.string().max(64)).max(250).optional().default([]),
  });
  const parsed = Schema.safeParse(input ?? {});
  if (!parsed.success) return { error: "Parameter ujian tidak valid." };

  if (!user.isAdmin) {
    const { passedChapters, passedUnits } = await getUserMasterySets(user.id);
    if (!isN5GrandExamUnlocked(passedChapters, passedUnits)) {
      return {
        error: `Ujian Akbar JLPT N5 masih terkunci. Tuntaskan seluruh Bab 1–25 dan Mini-Tryout Unit 1–5 (≥ ${PASSING_SCORE_PERCENT}%) terlebih dahulu.`,
      };
    }
  }

  const drawn = await sampleN5GrandExamQuestions(parsed.data.previousQuestionIds);
  if (!drawn) {
    return { error: "Bank soal JLPT N5 (Bab 1–25) belum tersedia lengkap." };
  }

  return { questions: drawn.questions };
}

/**
 * Penilaian 100% di sisi server untuk Ujian Akbar JLPT N5 (50 soal lintas Bab 1–25)
 * beserta Rapor Diagnostik Akurasi per Unit (Unit 1–5).
 */
export async function submitN5GrandExam(input: unknown): Promise<QuizGradingResponse> {
  if (!(await assertSameOrigin())) {
    return { error: "Permintaan ditolak karena Origin tidak valid." };
  }
  if (!isSupabaseConfigured) {
    return { error: "Supabase belum dikonfigurasi." };
  }

  const user = await getVerifiedUser();
  if (!user) return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const rate = await checkRateLimit({
    bucket: "exam:n5:submit",
    identifier: user.id,
    limit: 12,
    windowMs: 5 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const ExamSubmitSchema = z.object({
    answers: z.array(QuizAnswerItemSchema).min(1).max(60),
  });
  const parsed = ExamSubmitSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Format jawaban ujian tidak valid." };
  }

  if (!user.isAdmin) {
    const { passedChapters, passedUnits } = await getUserMasterySets(user.id);
    if (!isN5GrandExamUnlocked(passedChapters, passedUnits)) {
      return {
        error: `Ujian Akbar JLPT N5 masih terkunci hingga seluruh Bab 1–25 dan Mini-Tryout Unit 1–5 lulus ≥ ${PASSING_SCORE_PERCENT}%.`,
      };
    }
  }

  const loaded = await loadN5GrandExamBank();
  if (!loaded) {
    return { error: "Bank soal JLPT N5 belum tersedia lengkap." };
  }

  const validIds = new Set(loaded.bank.map((q) => q.id));
  const uniqueIds = new Set<string>();
  for (const ans of parsed.data.answers) {
    if (!validIds.has(ans.questionId) || uniqueIds.has(ans.questionId)) {
      return { error: "Daftar soal ujian tidak valid atau terdapat duplikasi." };
    }
    uniqueIds.add(ans.questionId);
  }

  if (uniqueIds.size !== N5_GRAND_EXAM_QUESTION_COUNT) {
    return {
      error: `Ujian Akbar JLPT N5 wajib memuat tepat ${N5_GRAND_EXAM_QUESTION_COUNT} soal terjawab.`,
    };
  }

  const graded = gradeSubmittedQuestions(loaded.bank, parsed.data.answers);

  // Hitung Rapor Diagnostik Akurasi per Unit (Unit 1–5)
  const unitStats = new Map<number, { score: number; total: number }>();
  for (let u = 1; u <= 5; u++) {
    unitStats.set(u, { score: 0, total: 0 });
  }
  for (const r of graded.results) {
    const ch = loaded.chapterByQuestionId.get(r.questionId);
    if (!ch) continue;
    const unitId = getUnitIdForChapter(ch);
    const stat = unitStats.get(unitId);
    if (stat) {
      stat.total += 1;
      if (r.correct) stat.score += 1;
    }
  }

  const unitBreakdown: UnitExamBreakdown[] = CURRICULUM_UNITS.slice(0, 5).map((u) => {
    const stat = unitStats.get(u.id) ?? { score: 0, total: 0 };
    const percent = stat.total > 0 ? Math.round((stat.score / stat.total) * 100) : 0;
    return {
      unitId: u.id,
      judul: u.judul,
      startBab: u.startBab,
      endBab: u.endBab,
      score: stat.score,
      total: stat.total,
      percent,
    };
  });

  const supabase = await createClient();
  // Simpan riwayat & kelulusan Ujian Akbar N5 secara tamper-evident (chapter=25, total=50)
  await supabase.from("quiz_attempts").insert({
    user_id: user.id,
    chapter: N5_GRAND_EXAM_CHAPTER_MARKER,
    score: graded.score,
    total: graded.total,
    answers: parsed.data.answers,
  });

  revalidatePath("/dashboard");
  revalidatePath("/bab");
  revalidatePath("/bab/ujian-n5");

  return {
    ...graded,
    unitBreakdown,
  };
}
