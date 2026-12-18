"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import type {
  PublicQuizQuestion,
  QuizGradingResponse,
} from "@/content/types";
import { SpeakButton } from "@/components/speak-button";
import { PASSING_SCORE_PERCENT, getMinCorrectToPass } from "@/lib/quiz-rules";

export type UserQuizDraftAnswer =
  | { type: "multiple_choice"; questionId: string; selectedIndex: number }
  | {
      type: "sentence_order";
      questionId: string;
      pickedTokenIndices: number[];
    };

type QuizEngineProps = {
  questions: PublicQuizQuestion[];
  /** Total soal yang tersedia di bank soal bab ini (mis. 30 soal) */
  bankSize?: number;
  /** Mode Final Quiz ketat (menampilkan syarat kelulusan 90%) */
  isFinalQuiz?: boolean;
  alreadyPassed?: boolean;
  nextChapterHref?: string;
  nextChapterNumber?: number;
  nextActionLabel?: string;
  nextActionNote?: string;
  onReviewMaterial?: () => void;
  onDrawNewQuestions?: (
    previousIds: string[],
  ) => Promise<{ questions?: PublicQuizQuestion[]; error?: string }>;
  onSubmitAnswers: (
    answers: (
      | { type: "multiple_choice"; questionId: string; selectedIndex: number }
      | { type: "sentence_order"; questionId: string; orderedTokens: string[] }
    )[],
  ) => Promise<QuizGradingResponse>;
};

export function QuizEngine({
  questions: initialQuestions,
  bankSize,
  isFinalQuiz = false,
  alreadyPassed = false,
  nextChapterHref,
  nextChapterNumber,
  nextActionLabel,
  nextActionNote,
  onReviewMaterial,
  onDrawNewQuestions,
  onSubmitAnswers,
}: QuizEngineProps) {
  const [questions, setQuestions] = useState<PublicQuizQuestion[]>(initialQuestions);
  const [seenIds, setSeenIds] = useState<string[]>(() => initialQuestions.map((q) => q.id));
  const [attemptNum, setAttemptNum] = useState(1);
  const [drafts, setDrafts] = useState<Record<string, UserQuizDraftAnswer>>({});
  const [grading, setGrading] = useState<QuizGradingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isDrawing, startDrawTransition] = useTransition();

  const isQuestionComplete = (q: PublicQuizQuestion) => {
    const d = drafts[q.id];
    if (!d) return false;
    if (d.type === "multiple_choice") return d.selectedIndex >= 0;
    return q.type === "sentence_order" && d.pickedTokenIndices.length === q.tokens.length;
  };

  const incompleteQuestions = questions
    .map((q, idx) => ({ q, number: idx + 1 }))
    .filter(({ q }) => !isQuestionComplete(q));

  const answeredCount = questions.length - incompleteQuestions.length;
  const allAnswered = incompleteQuestions.length === 0 && questions.length > 0;
  const minCorrectNeeded = getMinCorrectToPass(questions.length);

  const selectMcOption = (questionId: string, origIndex: number) => {
    if (grading?.results) return;
    setError(null);
    setDrafts((prev) => ({
      ...prev,
      [questionId]: {
        type: "multiple_choice",
        questionId,
        selectedIndex: origIndex,
      },
    }));
  };

  const pickToken = (questionId: string, tokenIdx: number) => {
    if (grading?.results) return;
    setError(null);
    setDrafts((prev) => {
      const existing = prev[questionId];
      const current =
        existing?.type === "sentence_order" ? existing.pickedTokenIndices : [];
      if (current.includes(tokenIdx)) return prev;
      return {
        ...prev,
        [questionId]: {
          type: "sentence_order",
          questionId,
          pickedTokenIndices: [...current, tokenIdx],
        },
      };
    });
  };

  const unpickToken = (questionId: string, tokenIdx: number) => {
    if (grading?.results) return;
    setDrafts((prev) => {
      const existing = prev[questionId];
      if (!existing || existing.type !== "sentence_order") return prev;
      return {
        ...prev,
        [questionId]: {
          type: "sentence_order",
          questionId,
          pickedTokenIndices: existing.pickedTokenIndices.filter((i) => i !== tokenIdx),
        },
      };
    });
  };

  const resetSentenceQuestion = (questionId: string) => {
    if (grading?.results) return;
    setDrafts((prev) => {
      const copy = { ...prev };
      delete copy[questionId];
      return copy;
    });
  };

  const handleSubmit = () => {
    if (isPending || isDrawing) return;

    if (!allAnswered) {
      const firstMissing = incompleteQuestions[0];
      const missingNums = incompleteQuestions.map((m) => `No. ${m.number}`).join(", ");
      setError(
        `Masih ada soal yang belum lengkap (${missingNums}). Silakan lengkapi terlebih dahulu.`,
      );
      if (firstMissing && typeof document !== "undefined") {
        document
          .getElementById(`quiz-card-${firstMissing.q.id}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    setError(null);

    const payload = questions.map((q) => {
      const d = drafts[q.id]!;
      if (q.type === "multiple_choice" && d.type === "multiple_choice") {
        return {
          type: "multiple_choice" as const,
          questionId: q.id,
          selectedIndex: d.selectedIndex,
        };
      }
      if (q.type === "sentence_order" && d.type === "sentence_order") {
        return {
          type: "sentence_order" as const,
          questionId: q.id,
          orderedTokens: d.pickedTokenIndices.map((idx) => q.tokens[idx] ?? ""),
        };
      }
      throw new Error("Tipe jawaban tidak sesuai.");
    });

    startTransition(async () => {
      const response = await onSubmitAnswers(payload);
      if (response.error) {
        setError(response.error);
      } else {
        setGrading(response);
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
    });
  };

  const handleRetake = () => {
    if (isDrawing) return;
    setError(null);

    if (onDrawNewQuestions) {
      const mergedSeen = Array.from(new Set([...seenIds, ...questions.map((q) => q.id)]));
      const effectiveBank = bankSize ?? 60;
      const excludeForNext =
        mergedSeen.length >= effectiveBank ? questions.map((q) => q.id) : mergedSeen;

      startDrawTransition(async () => {
        const res = await onDrawNewQuestions(excludeForNext);
        if (res.error) {
          setError(res.error);
          return;
        }
        if (res.questions && res.questions.length > 0) {
          setQuestions(res.questions);
          const nextIds = res.questions.map((q) => q.id);
          setSeenIds(
            excludeForNext.length + nextIds.length >= effectiveBank
              ? nextIds
              : Array.from(new Set([...excludeForNext, ...nextIds])),
          );
        }
        setDrafts({});
        setGrading(null);
        setAttemptNum((n) => n + 1);
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    } else {
      setDrafts({});
      setGrading(null);
      setAttemptNum((n) => n + 1);
    }
  };

  const resultMap = new Map(
    (grading?.results ?? []).map((r) => [r.questionId, r]),
  );

  const isPassed = grading?.passed ?? false;

  return (
    <div className="space-y-6">
      {/* Header Final Quiz + Aturan Kelulusan 90% */}
      <div className="card p-4 sm:p-5">
        {isFinalQuiz && (
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge gap-1 bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
                <ShieldCheck className="size-3.5" />
                Final Quiz · Percobaan #{attemptNum}
              </span>
              {alreadyPassed && (
                <span className="badge gap-1 bg-teal-50 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
                  <CheckCircle2 className="size-3.5" />
                  Sudah Lulus
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Syarat lulus:{" "}
              <span className="text-brand-700 dark:text-brand-300">
                ≥ {PASSING_SCORE_PERCENT}% (min. {minCorrectNeeded}/{questions.length} benar)
              </span>
              {bankSize && bankSize > questions.length && (
                <span className="ml-1.5 text-slate-400">
                  · Diacak dari {bankSize} bank soal
                </span>
              )}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-slate-900 dark:text-white">
            Progres Kuis: {answeredCount} / {questions.length} soal terjawab
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Penilaian &amp; pengacakan di sisi server
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-brand-600 transition-all duration-300 dark:bg-brand-400"
            style={{
              width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      {/* Kartu Hasil Evaluasi (Lulus >= 90% vs Belum Lulus < 90%) */}
      {grading?.results && (
        <div
          className={`card p-6 ${
            isPassed || !isFinalQuiz
              ? "border-teal-200 bg-gradient-to-br from-teal-50/90 to-white dark:border-teal-900/60 dark:from-teal-950/40 dark:to-[#111824]"
              : "border-warm-300 bg-gradient-to-br from-warm-50 to-white dark:border-warm-700/80 dark:from-warm-950/60 dark:to-[#111824]"
          }`}
        >
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <span
                className={`flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-xs ${
                  isPassed || !isFinalQuiz
                    ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
                    : "bg-warm-600 text-white dark:bg-warm-400 dark:text-slate-950"
                }`}
              >
                {isPassed || !isFinalQuiz ? (
                  <Trophy className="size-6" />
                ) : (
                  <AlertTriangle className="size-6" />
                )}
              </span>

              <div>
                <p
                  className={`text-xs font-bold tracking-wider uppercase ${
                    isPassed || !isFinalQuiz
                      ? "text-teal-700 dark:text-teal-300"
                      : "text-warm-700 dark:text-warm-300"
                  }`}
                >
                  {!isFinalQuiz
                    ? "Hasil Evaluasi Kuis"
                    : isPassed
                      ? `Lulus Final Quiz! (≥ ${PASSING_SCORE_PERCENT}%)`
                      : `Belum Mencapai Ambang Batas ${PASSING_SCORE_PERCENT}%`}
                </p>
                <h3 className="mt-0.5 text-2xl font-bold text-slate-900 dark:text-white">
                  Skor Anda: {grading.score} / {grading.total} ({grading.percent}%)
                </h3>
                {isFinalQuiz && (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {isPassed
                      ? nextActionNote
                        ? nextActionNote
                        : nextChapterNumber
                          ? `Selamat! Anda telah menguasai bab ini. Bab ${nextChapterNumber} kini resmi terbuka.`
                          : "Selamat! Anda telah menuntaskan evaluasi ini dengan sangat baik."
                      : `Dibutuhkan minimal ${grading.minCorrectNeeded ?? minCorrectNeeded} dari ${grading.total} jawaban benar. Pelajari pembahasan di bawah lalu coba ulang dengan paket soal acak baru.`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isFinalQuiz && isPassed && nextChapterHref && (nextActionLabel || nextChapterNumber) && (
                <Link href={nextChapterHref} className="btn-primary">
                  {nextActionLabel ?? `Lanjut ke Bab ${nextChapterNumber}`}
                  <ArrowRight className="size-4" />
                </Link>
              )}

              {isFinalQuiz && !isPassed && onReviewMaterial && (
                <button
                  type="button"
                  onClick={onReviewMaterial}
                  className="btn-secondary"
                >
                  <BookOpen className="size-4" />
                  Ulangi Materi Bab Ini
                </button>
              )}

              <button
                type="button"
                disabled={isDrawing}
                onClick={handleRetake}
                className={isFinalQuiz && !isPassed ? "btn-primary" : "btn-secondary"}
              >
                <RefreshCw className={`size-4 ${isDrawing ? "animate-spin" : ""}`} />
                {isDrawing
                  ? "Mengacak Soal Baru…"
                  : onDrawNewQuestions
                    ? `Mulai Paket Baru (${questions.length} Soal Acak)`
                    : "Kerjakan Ulang"}
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-warm-200 bg-warm-50 px-4 py-3 text-sm font-medium text-warm-700 dark:border-warm-700/70 dark:bg-warm-950/70 dark:text-warm-200"
        >
          {error}
        </div>
      )}

      {/* Daftar Soal */}
      <div className="space-y-5">
        {questions.map((q, qIdx) => {
          const draft = drafts[q.id];
          const graded = resultMap.get(q.id);

          return (
            <div key={q.id} id={`quiz-card-${q.id}`} className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-brand-700 text-xs font-bold text-white dark:bg-brand-300 dark:text-slate-950">
                    {qIdx + 1}
                  </span>
                  <span className="badge bg-stone-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {q.type === "multiple_choice" ? "Pilihan Ganda" : "Susun Kalimat"}
                  </span>
                </div>
                {graded && (
                  <span
                    className={`badge gap-1 ${
                      graded.correct
                        ? "bg-teal-50 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300"
                        : "bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-950/60 dark:text-red-300"
                    }`}
                  >
                    {graded.correct ? (
                      <>
                        <CheckCircle2 className="size-3.5" /> Benar
                      </>
                    ) : (
                      <>
                        <XCircle className="size-3.5" /> Perlu Diperbaiki
                      </>
                    )}
                  </span>
                )}
              </div>

              <p className="mt-3 font-semibold text-slate-900 dark:text-white">{q.prompt}</p>

              {q.type === "multiple_choice" && q.promptJp && (
                <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-warm-50 px-3.5 py-2.5 dark:bg-slate-950">
                  <p className="jp min-w-0 flex-1 break-words text-lg font-medium text-slate-900 dark:text-white">
                    {q.promptJp}
                  </p>
                  <SpeakButton text={q.promptJp} />
                </div>
              )}

              {q.type === "multiple_choice" ? (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {q.options.map((opt, displayIdx) => {
                    const selected =
                      draft?.type === "multiple_choice" &&
                      draft.selectedIndex === opt.origIndex;
                    return (
                      <button
                        key={`${q.id}-opt-${opt.origIndex}`}
                        type="button"
                        disabled={Boolean(graded)}
                        onClick={() => selectMcOption(q.id, opt.origIndex)}
                        className={`jp flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all disabled:cursor-default ${
                          selected
                            ? "border-brand-700 bg-brand-700 text-white dark:border-brand-300 dark:bg-brand-300 dark:text-slate-950"
                            : "border-stone-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-brand-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        }`}
                      >
                        <span
                          className={`flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                            selected
                              ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-950"
                              : "bg-stone-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {String.fromCharCode(65 + displayIdx)}
                        </span>
                        <span>{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="min-h-14 rounded-xl border-2 border-dashed border-stone-300 bg-warm-50/70 p-3 dark:border-slate-700 dark:bg-slate-950/60">
                    {draft?.type === "sentence_order" &&
                    draft.pickedTokenIndices.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {draft.pickedTokenIndices.map((tokenIdx) => (
                          <button
                            key={`picked-${tokenIdx}`}
                            type="button"
                            disabled={Boolean(graded)}
                            onClick={() => unpickToken(q.id, tokenIdx)}
                            className="jp cursor-pointer rounded-xl bg-brand-700 px-3.5 py-1.5 text-sm font-semibold text-white shadow-2xs transition-transform hover:scale-105 disabled:cursor-default dark:bg-brand-300 dark:text-slate-950"
                          >
                            {q.tokens[tokenIdx]}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Ketuk potongan kata di bawah secara berurutan untuk membentuk kalimat bahasa
                        Jepang yang benar…
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      {q.tokens.map((tok, tokIdx) => {
                        const used =
                          draft?.type === "sentence_order" &&
                          draft.pickedTokenIndices.includes(tokIdx);
                        return (
                          <button
                            key={`bank-${tokIdx}`}
                            type="button"
                            disabled={used || Boolean(graded)}
                            onClick={() => pickToken(q.id, tokIdx)}
                            className={`jp rounded-xl border px-3.5 py-1.5 text-sm font-semibold transition-all ${
                              used
                                ? "cursor-not-allowed border-stone-200 bg-stone-100 text-stone-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-700"
                                : "cursor-pointer border-stone-300 bg-white text-slate-800 hover:border-brand-600 hover:bg-brand-50/40 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-brand-400 dark:hover:bg-slate-800 dark:hover:text-white"
                            }`}
                          >
                            {tok}
                          </button>
                        );
                      })}
                    </div>

                    {!graded &&
                      draft?.type === "sentence_order" &&
                      draft.pickedTokenIndices.length > 0 && (
                        <button
                          type="button"
                          onClick={() => resetSentenceQuestion(q.id)}
                          className="cursor-pointer text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                        >
                          Reset susunan
                        </button>
                      )}
                  </div>
                </div>
              )}

              {graded && (
                <div className="mt-4 rounded-xl border border-stone-200 bg-warm-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950/70">
                  <p className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                    <HelpCircle className="size-4 shrink-0 text-brand-600 dark:text-brand-300" />
                    <span>Jawaban benar:</span>
                    <span className="jp break-words text-brand-700 dark:text-brand-200">
                      {graded.correctAnswerText}
                    </span>
                  </p>
                  <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
                    {graded.pembahasan}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!grading?.results && (
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {allAnswered
              ? `Semua ${questions.length} soal sudah terjawab. Siap dikirim untuk dinilai.`
              : `Jawab ${incompleteQuestions.length} soal lagi untuk mengirim Final Quiz.`}
          </p>
          <button
            type="button"
            disabled={isPending || isDrawing}
            onClick={handleSubmit}
            className="btn-primary w-full px-6 py-3 sm:w-auto"
          >
            <Sparkles className="size-4" />
            {isPending ? "Menilai di Server…" : "Kirim & Nilai Final Quiz"}
          </button>
        </div>
      )}
    </div>
  );
}
