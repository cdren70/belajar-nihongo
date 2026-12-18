"use client";

import { useReadingPreferences } from "@/components/preferences-provider";

export type JpSegment = {
  /** Teks Jepang (Kanji atau Kana) */
  t: string;
  /** Furigana di atas Kanji (opsional) */
  f?: string;
  /** Peran tata bahasa opsional untuk penanda warna/interaksi */
  role?: "particle" | "pattern" | "noun" | "verb";
  /** Catatan penjelasan singkat jika segmen diklik */
  note?: string;
};

type JapaneseTextProps = {
  segments: JpSegment[];
  romaji?: string;
  size?: "base" | "lg" | "xl";
  onSelectNote?: (segment: JpSegment) => void;
  activeSegmentText?: string;
};

const ROLE_STYLES: Record<NonNullable<JpSegment["role"]>, string> = {
  // Cool Indigo pill — kontras tegas di Mode Terang & Mode Gelap
  particle:
    "rounded-md bg-brand-100/90 px-1.5 py-0.5 text-brand-800 ring-1 ring-brand-300/90 dark:bg-brand-900/80 dark:text-brand-200 dark:ring-brand-700",
  // Warm Cedar pill — hangat, tegas terbaca di Mode Terang & Mode Gelap
  pattern:
    "rounded-md bg-warm-100 px-1.5 py-0.5 text-warm-800 ring-1 ring-warm-300/90 dark:bg-warm-950 dark:text-warm-200 dark:ring-warm-700/80",
  noun: "",
  verb: "underline decoration-teal-600/85 decoration-2 underline-offset-4 dark:decoration-teal-400/80",
};

export function JapaneseText({
  segments,
  romaji,
  size = "lg",
  onSelectNote,
  activeSegmentText,
}: JapaneseTextProps) {
  const { prefs } = useReadingPreferences();

  const scaleMap = {
    normal: {
      base: "text-base leading-[2.3]",
      lg: "text-xl leading-[2.35]",
      xl: "text-2xl leading-[2.35] sm:text-3xl",
    },
    large: {
      base: "text-lg leading-[2.35]",
      lg: "text-2xl leading-[2.4]",
      xl: "text-3xl leading-[2.4] sm:text-4xl",
    },
    xlarge: {
      base: "text-xl leading-[2.45]",
      lg: "text-3xl leading-[2.5]",
      xl: "text-3xl leading-[2.55] sm:text-4xl",
    },
  }[prefs.jpFontScale];

  return (
    <div>
      <p className={`jp font-semibold text-slate-950 dark:font-medium dark:text-slate-50 ${scaleMap[size]}`}>
        {segments.map((seg, idx) => {
          const roleClass = seg.role ? ROLE_STYLES[seg.role] : "";
          const interactive = Boolean(seg.note && onSelectNote);
          const isActive = activeSegmentText === seg.t && Boolean(seg.note);

          const inner =
            seg.f && prefs.showFurigana ? (
              <ruby>
                {seg.t}
                <rt className="font-medium text-slate-600 dark:text-slate-400">{seg.f}</rt>
              </ruby>
            ) : (
              seg.t
            );

          if (interactive) {
            return (
              <button
                key={`${seg.t}-${idx}`}
                type="button"
                onClick={() => onSelectNote?.(seg)}
                className={`mx-0.5 inline cursor-pointer align-baseline leading-none transition-all hover:opacity-85 ${roleClass} ${
                  isActive
                    ? "ring-2 ring-brand-700 ring-offset-1 dark:ring-brand-300 dark:ring-offset-slate-900"
                    : ""
                }`}
                title="Klik untuk penjelasan tata bahasa"
              >
                {inner}
              </button>
            );
          }

          return (
            <span
              key={`${seg.t}-${idx}`}
              className={roleClass ? `mx-0.5 inline align-baseline leading-none ${roleClass}` : undefined}
            >
              {inner}
            </span>
          );
        })}
      </p>

      {romaji && prefs.showRomaji && (
        <p className="mt-1.5 text-xs font-medium tracking-wide text-slate-600 italic dark:text-slate-400">
          {romaji}
        </p>
      )}
    </div>
  );
}
