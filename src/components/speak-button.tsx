"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  isSpeechSupported,
  preloadAudioManifest,
  speakJapanese,
  stopJapaneseSpeech,
} from "@/lib/audio";
import { useReadingPreferences } from "@/components/preferences-provider";

type SpeakButtonProps = {
  text: string;
  label?: string;
  size?: "sm" | "md";
  slowOverride?: boolean;
  audioSrc?: string;
};

export function SpeakButton({
  text,
  label,
  size = "sm",
  slowOverride,
  audioSrc,
}: SpeakButtonProps) {
  const { prefs } = useReadingPreferences();
  const [speaking, setSpeaking] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    preloadAudioManifest();
  }, []);

  useEffect(() => {
    return () => {
      if (speaking) stopJapaneseSpeech();
    };
  }, [speaking]);

  const handleClick = () => {
    if (!isSpeechSupported()) {
      setUnsupported(true);
      return;
    }
    if (speaking) {
      stopJapaneseSpeech();
      setSpeaking(false);
      return;
    }

    setSpeaking(true);
    speakJapanese(text, {
      slow: slowOverride ?? prefs.speechSpeed === "slow",
      audioSrc,
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title={
        unsupported
          ? "Peramban Anda belum mendukung pemutaran suara"
          : speaking
            ? "Hentikan suara"
            : `Audio Neural HD · Dengarkan: ${text}`
      }
      aria-label={label ?? `Dengarkan pengucapan ${text}`}
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border font-medium transition-all ${
        size === "md" ? "px-3 py-2 text-xs" : "p-2 text-xs"
      } ${
        speaking
          ? "border-brand-300 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20 dark:border-brand-600 dark:bg-brand-900/80 dark:text-brand-200"
          : "border-stone-200 bg-white text-slate-600 hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
      }`}
    >
      {unsupported ? (
        <VolumeX className="size-4 text-slate-400" />
      ) : (
        <Volume2 className={`size-4 ${speaking ? "animate-pulse" : ""}`} />
      )}
      {label && <span>{speaking ? "Memutar…" : label}</span>}
    </button>
  );
}
