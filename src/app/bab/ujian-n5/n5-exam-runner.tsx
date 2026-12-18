"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { PublicQuizQuestion, UnitExamBreakdown } from "@/content/types";
import type { N5ExamStatus } from "@/lib/data/user-data";
import { PASSING_SCORE_PERCENT } from "@/lib/quiz-rules";
import { QuizEngine } from "@/components/learning/quiz-engine";
import { startN5GrandExam, submitN5GrandExam } from "@/app/bab/actions";

const N5_EXAM_DURATION_SECONDS = 40 * 60; // 40 menit untuk 50 soal

function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function N5GrandExamRunner({
  learnerName,
  bankSize,
  initialExamStatus,
  initialQuestions,
}: {
  learnerName: string;
  bankSize: number;
  initialExamStatus: N5ExamStatus | null;
  initialQuestions: PublicQuizQuestion[];
}) {
  const [secondsLeft, setSecondsLeft] = useState(N5_EXAM_DURATION_SECONDS);
  const [finished, setFinished] = useState(false);
  const [examStatus, setExamStatus] = useState<N5ExamStatus | null>(initialExamStatus);
  const [unitBreakdown, setUnitBreakdown] = useState<UnitExamBreakdown[] | null>(null);

  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [finished]);

  const isLowTime = secondsLeft <= 300 && secondsLeft > 0;
  const isTimeUp = secondsLeft === 0;

  const weakestUnits = unitBreakdown
    ? unitBreakdown.filter((u) => u.percent < PASSING_SCORE_PERCENT).sort((a, b) => a.percent - b.percent)
    : [];

  return (
    <div className="space-y-6">
      {/* Kartu Lencana Kelulusan Digital JLPT N5 (muncul jika sudah pernah atau baru saja lulus) */}
      {examStatus?.passed && (
        <section className="card overflow-hidden border-teal-300/90 bg-gradient-to-br from-teal-50/85 via-white to-warm-50/75 p-5 sm:p-6 dark:border-teal-800/80 dark:from-teal-950/45 dark:via-[#111824] dark:to-warm-950/25">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-xs dark:bg-teal-500 dark:text-slate-950">
                <Trophy className="size-6" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge gap-1 bg-teal-100 text-teal-800 ring-1 ring-teal-300 dark:bg-teal-950/80 dark:text-teal-300 dark:ring-teal-700">
                    <CheckCircle2 className="size-3" />
                    Lulus Ujian Akbar JLPT N5
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Skor Terbaik: {examStatus.bestScore}/{examStatus.bestTotal} ({examStatus.bestPercent}%)
                  </span>
                </div>
                <h2 className="mt-1.5 text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl dark:text-white">
                  Selamat, {learnerName}! Pondasi JLPT N5 (Bab 1–25) Tuntas.
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Anda telah menaklukkan evaluasi komprehensif lintas 5 Unit JLPT N5 dengan standar
                  ketat ≥ {PASSING_SCORE_PERCENT}%.
                  {examStatus.passedAt
                    ? ` Tercatat lulus pada ${new Date(examStatus.passedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}.`
                    : ""}
                </p>
              </div>
            </div>

            <Link
              href="/dashboard"
              className="btn-secondary shrink-0 whitespace-nowrap px-4 py-2 text-xs"
            >
              Lihat di Dashboard
            </Link>
          </div>
        </section>
      )}

      {/* Bar Simulasi Waktu Ujian Akbar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="badge gap-1 bg-brand-100/85 text-brand-800 ring-1 ring-brand-300/90 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
            <Award className="size-3.5" />
            Ujian Akbar JLPT N5 · Bab 1–25
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            2 soal acak per bab (10 soal/unit) · dari {bankSize.toLocaleString("id-ID")} bank soal
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-xs font-bold ${
              finished
                ? "bg-teal-100/80 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                : isTimeUp
                  ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                  : isLowTime
                    ? "bg-warm-100 text-warm-800 dark:bg-warm-950 dark:text-warm-200"
                    : "bg-stone-200/80 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            <Clock className="size-3.5" />
            {finished
              ? `Selesai · Sisa ${formatSeconds(secondsLeft)}`
              : isTimeUp
                ? "Waktu Simulasi Habis (tetap bisa dikirim)"
                : `Sisa Waktu ${formatSeconds(secondsLeft)}`}
          </span>

          {!finished && secondsLeft < N5_EXAM_DURATION_SECONDS && (
            <button
              type="button"
              onClick={() => setSecondsLeft(N5_EXAM_DURATION_SECONDS)}
              title="Reset timer ke 40:00"
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <RotateCcw className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Rapor Diagnostik Akurasi per Unit (muncul setelah peserta mengirim 50 jawaban) */}
      {unitBreakdown && unitBreakdown.length > 0 && (
        <section className="card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="size-5 text-brand-700 dark:text-brand-300" />
              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white">
                  Rapor Diagnostik per Unit (Unit 1–5)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Evaluasi akurasi penguasaan Anda pada setiap rentang 5 bab JLPT N5.
                </p>
              </div>
            </div>
            <span className="badge gap-1 bg-stone-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Sparkles className="size-3" />
              Target Ideal ≥ {PASSING_SCORE_PERCENT}% per Unit
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {unitBreakdown.map((u) => {
              const strong = u.percent >= PASSING_SCORE_PERCENT;
              return (
                <div
                  key={u.unitId}
                  className={`rounded-xl border p-3.5 ${
                    strong
                      ? "border-teal-300/80 bg-teal-50/50 dark:border-teal-800/70 dark:bg-teal-950/25"
                      : "border-warm-300/80 bg-warm-50/55 dark:border-warm-800/70 dark:bg-warm-950/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-950 dark:text-white">
                      Unit {u.unitId}
                    </span>
                    <span
                      className={`text-xs font-extrabold ${
                        strong
                          ? "text-teal-700 dark:text-teal-300"
                          : "text-warm-800 dark:text-warm-200"
                      }`}
                    >
                      {u.percent}%
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Bab {u.startBab}–{u.endBab} · {u.score}/{u.total} benar
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        strong
                          ? "bg-teal-600 dark:bg-teal-400"
                          : "bg-warm-600 dark:bg-warm-400"
                      }`}
                      style={{ width: `${u.percent}%` }}
                    />
                  </div>
                  <p className="mt-2 line-clamp-2 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                    {u.judul}
                  </p>
                </div>
              );
            })}
          </div>

          {weakestUnits.length > 0 && (
            <div className="rounded-xl border border-warm-300/80 bg-warm-50/70 px-4 py-3 text-xs text-slate-700 dark:border-warm-800/70 dark:bg-warm-950/30 dark:text-slate-300">
              <strong className="text-warm-900 dark:text-warm-200">
                Rekomendasi Penguatan Materi:
              </strong>{" "}
              Fokus ulangi{" "}
              {weakestUnits.map((u, idx) => (
                <span key={u.unitId}>
                  {idx > 0 ? ", " : ""}
                  <Link
                    href={`/bab/${u.startBab}`}
                    className="font-bold text-brand-700 underline underline-offset-2 hover:text-brand-900 dark:text-brand-300 dark:hover:text-white"
                  >
                    Unit {u.unitId} (Bab {u.startBab}–{u.endBab}: {u.percent}%)
                  </Link>
                </span>
              ))}{" "}
              sebelum mengulang paket soal acak baru.
            </div>
          )}
        </section>
      )}

      <QuizEngine
        questions={initialQuestions}
        bankSize={bankSize}
        isFinalQuiz
        alreadyPassed={Boolean(examStatus?.passed)}
        onDrawNewQuestions={async (previousIds) => {
          const res = await startN5GrandExam({
            previousQuestionIds: previousIds,
          });
          if (!res.error) {
            setSecondsLeft(N5_EXAM_DURATION_SECONDS);
            setFinished(false);
            setUnitBreakdown(null);
          }
          return res;
        }}
        onSubmitAnswers={async (answers) => {
          const res = await submitN5GrandExam({ answers });
          if (!res.error) {
            setFinished(true);
            if (res.unitBreakdown) {
              setUnitBreakdown(res.unitBreakdown);
            }
            if (
              typeof res.score === "number" &&
              typeof res.total === "number" &&
              typeof res.percent === "number"
            ) {
              setExamStatus((prev) => {
                const nowPassed = Boolean(res.passed);
                const prevPassed = Boolean(prev?.passed);
                const bestScore = Math.max(prev?.bestScore ?? 0, res.score!);
                const bestPercent = Math.max(prev?.bestPercent ?? 0, res.percent!);
                return {
                  passed: nowPassed || prevPassed,
                  bestScore,
                  bestTotal: res.total!,
                  bestPercent,
                  passedAt: nowPassed
                    ? new Date().toISOString()
                    : prev?.passedAt ?? null,
                };
              });
            }
          }
          return res;
        }}
      />
    </div>
  );
}
