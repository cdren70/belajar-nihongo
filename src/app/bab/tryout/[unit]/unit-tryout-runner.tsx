"use client";

import { useEffect, useState } from "react";
import { Award, Clock, RotateCcw } from "lucide-react";
import type { PublicQuizQuestion } from "@/content/types";
import { QuizEngine } from "@/components/learning/quiz-engine";
import { startUnitTryoutQuiz, submitUnitTryoutQuiz } from "@/app/bab/actions";

const TRYOUT_DURATION_SECONDS = 15 * 60; // 15 menit untuk 20 soal

function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function UnitTryoutRunner({
  unitId,
  startBab,
  endBab,
  bankSize,
  alreadyPassed = false,
  initialQuestions,
}: {
  unitId: number;
  startBab: number;
  endBab: number;
  bankSize: number;
  alreadyPassed?: boolean;
  initialQuestions: PublicQuizQuestion[];
}) {
  const [secondsLeft, setSecondsLeft] = useState(TRYOUT_DURATION_SECONDS);
  const [finished, setFinished] = useState(false);
  const [passedState, setPassedState] = useState(alreadyPassed);

  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [finished]);

  const isLowTime = secondsLeft <= 120 && secondsLeft > 0;
  const isTimeUp = secondsLeft === 0;

  return (
    <div className="space-y-5">
      {/* Bar Simulasi Waktu JLPT */}
      <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="badge gap-1 bg-brand-100/85 text-brand-800 ring-1 ring-brand-300/90 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
            <Award className="size-3.5" />
            Evaluasi Gabungan Bab {startBab}–{endBab}
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            4 soal acak per bab · total {bankSize} bank soal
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

          {!finished && secondsLeft < TRYOUT_DURATION_SECONDS && (
            <button
              type="button"
              onClick={() => setSecondsLeft(TRYOUT_DURATION_SECONDS)}
              title="Reset timer ke 15:00"
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <RotateCcw className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      <QuizEngine
        questions={initialQuestions}
        bankSize={bankSize}
        isFinalQuiz
        alreadyPassed={passedState}
        nextChapterHref={endBab < 50 ? `/bab/${endBab + 1}` : undefined}
        nextChapterNumber={endBab < 50 ? endBab + 1 : undefined}
        onDrawNewQuestions={async (previousIds) => {
          const res = await startUnitTryoutQuiz({
            unitId,
            previousQuestionIds: previousIds,
          });
          if (!res.error) {
            setSecondsLeft(TRYOUT_DURATION_SECONDS);
            setFinished(false);
          }
          return res;
        }}
        onSubmitAnswers={async (answers) => {
          const res = await submitUnitTryoutQuiz({
            unitId,
            answers,
          });
          if (!res.error) {
            setFinished(true);
            if (res.passed) setPassedState(true);
          }
          return res;
        }}
      />
    </div>
  );
}
