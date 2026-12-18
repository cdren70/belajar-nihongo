"use client";

import { Gauge, Type } from "lucide-react";
import {
  useReadingPreferences,
  type JpFontScale,
} from "@/components/preferences-provider";

const FONT_SCALES: { value: JpFontScale; label: string }[] = [
  { value: "normal", label: "A" },
  { value: "large", label: "A+" },
  { value: "xlarge", label: "A++" },
];

export function ReadingToolbar({
  compact = false,
  borderless = false,
}: {
  compact?: boolean;
  borderless?: boolean;
}) {
  const { prefs, updatePrefs } = useReadingPreferences();

  return (
    <div
      role="toolbar"
      aria-label="Pengaturan tampilan bacaan Jepang"
      className={`flex flex-wrap items-center gap-2 ${
        borderless
          ? "p-0"
          : `rounded-2xl border border-stone-200/90 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#111824]/95 ${
              compact ? "px-3 py-2" : "px-4 py-2.5 shadow-xs"
            }`
      }`}
    >
      <button
        type="button"
        onClick={() => updatePrefs({ showFurigana: !prefs.showFurigana })}
        aria-pressed={prefs.showFurigana}
        className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          prefs.showFurigana
            ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
            : "bg-stone-200/75 text-slate-800 hover:bg-stone-300/75 hover:text-slate-950 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
        }`}
      >
        <span className="jp text-[11px]">振</span>
        Furigana
      </button>

      <button
        type="button"
        onClick={() => updatePrefs({ showRomaji: !prefs.showRomaji })}
        aria-pressed={prefs.showRomaji}
        className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          prefs.showRomaji
            ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
            : "bg-stone-200/75 text-slate-800 hover:bg-stone-300/75 hover:text-slate-950 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
        }`}
      >
        Romaji
      </button>

      <div
        className="flex shrink-0 items-center gap-1 rounded-xl bg-stone-200/75 p-1 dark:bg-slate-800"
        title="Ukuran huruf bahasa Jepang"
      >
        <Type className="ml-1.5 size-3.5 shrink-0 text-slate-600 dark:text-slate-400" aria-hidden="true" />
        {FONT_SCALES.map((item) => {
          const active = prefs.jpFontScale === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => updatePrefs({ jpFontScale: item.value })}
              aria-pressed={active}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-0.5 text-xs font-bold transition-colors ${
                active
                  ? "bg-white text-slate-950 shadow-2xs dark:bg-slate-950 dark:text-white"
                  : "text-slate-700 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() =>
          updatePrefs({
            speechSpeed: prefs.speechSpeed === "slow" ? "normal" : "slow",
          })
        }
        aria-pressed={prefs.speechSpeed === "slow"}
        title="Kecepatan pengucapan audio"
        className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          prefs.speechSpeed === "slow"
            ? "bg-warm-100 text-warm-800 ring-1 ring-warm-300 dark:bg-warm-950 dark:text-warm-200 dark:ring-warm-700"
            : "bg-stone-200/75 text-slate-800 hover:bg-stone-300/75 hover:text-slate-950 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
        }`}
      >
        <Gauge className="size-3.5 shrink-0" />
        {prefs.speechSpeed === "slow" ? "Suara Lambat (0.7x)" : "Suara Normal"}
      </button>
    </div>
  );
}
