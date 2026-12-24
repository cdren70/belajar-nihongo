"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Mic, Play, Square, Volume2 } from "lucide-react";
import type { KaiwaDialogue } from "@/content/types";
import { JapaneseText } from "./japanese-text";
import {
  hasNeuralAudio,
  isSpeechSupported,
  preloadAudioManifest,
  speakJapanese,
  speakJapaneseAsync,
  stopJapaneseSpeech,
} from "@/lib/audio";
import { useReadingPreferences } from "@/components/preferences-provider";

type KaiwaPlayerProps = {
  dialogue: KaiwaDialogue;
  compact?: boolean;
};

export function KaiwaPlayer({ dialogue, compact = false }: KaiwaPlayerProps) {
  const { prefs } = useReadingPreferences();
  const [activeLineId, setActiveLineId] = useState<string | null>(null);
  const [shadowingLineId, setShadowingLineId] = useState<string | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const [shadowingMode, setShadowingMode] = useState(false);
  const [hideTranslation, setHideTranslation] = useState(false);
  const cancelRef = useRef(false);

  const hasStudioAudio = dialogue.baris.some((line) => hasNeuralAudio(line.plainJp));

  useEffect(() => {
    preloadAudioManifest();
    return () => {
      cancelRef.current = true;
      stopJapaneseSpeech();
    };
  }, []);

  const stopAll = () => {
    cancelRef.current = true;
    stopJapaneseSpeech();
    setPlayingAll(false);
    setActiveLineId(null);
    setShadowingLineId(null);
  };

  const playFullDialogue = async () => {
    if (!isSpeechSupported()) return;
    if (playingAll) {
      stopAll();
      return;
    }

    cancelRef.current = false;
    setPlayingAll(true);

    for (const line of dialogue.baris) {
      if (cancelRef.current) break;
      setShadowingLineId(null);
      setActiveLineId(line.id);

      await speakJapaneseAsync(line.plainJp, {
        slow: prefs.speechSpeed === "slow",
      });

      if (cancelRef.current) break;

      if (shadowingMode) {
        // Mode Shadowing: beri jeda 2.4–4 detik sesuai panjang kalimat agar pelajar sempat menirukan
        setShadowingLineId(line.id);
        const pauseMs = Math.min(4200, Math.max(2400, line.plainJp.length * 135));
        await new Promise((r) => setTimeout(r, pauseMs));
        setShadowingLineId(null);
      } else {
        await new Promise((r) => setTimeout(r, 420));
      }
    }

    setPlayingAll(false);
    setActiveLineId(null);
    setShadowingLineId(null);
  };

  const playSingleLine = (lineId: string, text: string) => {
    if (playingAll) stopAll();
    setShadowingLineId(null);
    setActiveLineId(lineId);
    speakJapanese(text, {
      slow: prefs.speechSpeed === "slow",
      onEnd: () => setActiveLineId((curr) => (curr === lineId ? null : curr)),
      onError: () => setActiveLineId(null),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-warm-50/90 px-4 py-3 dark:border-slate-800 dark:bg-[#141d2c]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{dialogue.judul}</h3>
            {hasStudioAudio && (
              <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700">
                Audio Neural HD
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{dialogue.konteks}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShadowingMode((v) => !v)}
            aria-pressed={shadowingMode}
            title="Tambahkan jeda otomatis setelah setiap kalimat untuk latihan menirukan pengucapan"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              shadowingMode
                ? "border-warm-300 bg-warm-100 text-warm-700 dark:border-warm-700 dark:bg-warm-950 dark:text-warm-200"
                : "border-stone-200 bg-white text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Mic className="size-3.5" />
            {shadowingMode ? "Shadowing Aktif" : "Mode Shadowing"}
          </button>

          <button
            type="button"
            onClick={() => setHideTranslation((v) => !v)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            {hideTranslation ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
            {hideTranslation ? "Tampilkan Arti" : "Latihan Dengar"}
          </button>

          <button
            type="button"
            onClick={playFullDialogue}
            className={`btn px-3.5 py-1.5 text-xs ${
              playingAll
                ? "bg-warm-600 text-white hover:bg-warm-700"
                : "bg-brand-700 text-white hover:bg-brand-800 dark:bg-brand-300 dark:text-slate-950 dark:hover:bg-brand-200"
            }`}
          >
            {playingAll ? (
              <>
                <Square className="size-3.5 fill-current" />
                Hentikan Dialog
              </>
            ) : (
              <>
                <Play className="size-3.5 fill-current" />
                Putar Semua Dialog
              </>
            )}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {dialogue.baris.map((line) => {
          const isActive = activeLineId === line.id;
          const isShadowingNow = shadowingLineId === line.id;
          const isRight = line.side === "right";

          return (
            <div
              key={line.id}
              className={`flex gap-2 sm:gap-3 ${isRight ? "flex-row-reverse" : "flex-row"}`}
            >
              <div
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold sm:size-9 sm:text-xs ${
                  isRight
                    ? "bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200"
                    : "bg-warm-100 text-warm-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                {line.speaker.slice(0, 2)}
              </div>

              <div
                className={`min-w-0 max-w-[88%] break-words rounded-2xl border p-3 transition-all sm:max-w-[82%] sm:p-4 ${
                  isShadowingNow
                    ? "border-warm-400 bg-warm-50 ring-2 ring-warm-400/25 dark:border-warm-600 dark:bg-warm-950/60"
                    : isActive
                      ? "border-brand-400 bg-brand-50/70 ring-2 ring-brand-500/20 dark:border-brand-500 dark:bg-brand-950/70"
                      : isRight
                        ? "border-stone-200 bg-warm-50/60 dark:border-slate-800 dark:bg-[#111824]"
                        : "border-stone-200 bg-white dark:border-slate-800 dark:bg-[#111824]/80"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-4">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {line.speaker}
                    {line.peran && (
                      <span className="ml-1.5 font-normal text-slate-400">· {line.peran}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => playSingleLine(line.id, line.plainJp)}
                    aria-label={`Putar kalimat ${line.speaker}`}
                    className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-stone-100 hover:text-brand-700 dark:hover:bg-slate-800 dark:hover:text-brand-300"
                  >
                    <Volume2
                      className={`size-4 ${
                        isActive && !isShadowingNow
                          ? "animate-pulse text-brand-600 dark:text-brand-300"
                          : ""
                      }`}
                    />
                  </button>
                </div>

                <JapaneseText
                  segments={line.segments}
                  romaji={line.romaji}
                  size={compact ? "base" : "lg"}
                />

                {isShadowingNow && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-warm-100 px-2.5 py-1 text-xs font-semibold text-warm-700 dark:bg-warm-950 dark:text-warm-200">
                    <Mic className="size-3.5 animate-pulse" />
                    Giliran Anda menirukan pengucapan dan intonasinya…
                  </p>
                )}

                {!hideTranslation && (
                  <p className="mt-2 border-t border-stone-100 pt-2 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    {line.arti}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
