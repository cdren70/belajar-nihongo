"use client";

const SMALL_KANA = new Set([
  "ゃ",
  "ゅ",
  "ょ",
  "ぁ",
  "ぃ",
  "ぅ",
  "ぇ",
  "ぉ",
  "ャ",
  "ュ",
  "ョ",
  "ァ",
  "ィ",
  "ゥ",
  "ェ",
  "ォ",
]);

/** Memecah teks kana menjadi satuan mora (mis. きょ = 1 mora, ん/っ/ー = 1 mora). */
function splitIntoMorae(rawKana: string): string[] {
  const clean = rawKana
    .replace(/（[^）]*）/g, "")
    .replace(/[～〜\s]/g, "")
    .trim();

  const morae: string[] = [];
  for (const ch of clean) {
    if (SMALL_KANA.has(ch) && morae.length > 0) {
      morae[morae.length - 1] += ch;
    } else {
      morae.push(ch);
    }
  }
  return morae;
}

function getPitchPatternName(pitch: number, moraCount: number): string {
  if (pitch === 0) return "Heiban (Datar)";
  if (pitch === 1) return "Atamadaka (Turun Awal)";
  if (pitch === moraCount) return "Odaka (Turun Akhir)";
  return "Nakadaka (Turun Tengah)";
}

/**
 * Menampilkan garis kontur intonasi (高低アクセント / Tokyo Pitch Accent)
 * tepat di atas satuan mora kana.
 */
export function PitchContour({
  kana,
  pitch,
  showLabel = true,
}: {
  kana: string;
  pitch?: number;
  showLabel?: boolean;
}) {
  if (typeof pitch !== "number" || pitch < 0) return null;
  const morae = splitIntoMorae(kana);
  if (morae.length === 0) return null;

  const isHigh = (moraIdx1Based: number): boolean => {
    if (pitch === 0) return moraIdx1Based >= 2;
    if (pitch === 1) return moraIdx1Based === 1;
    return moraIdx1Based >= 2 && moraIdx1Based <= pitch;
  };

  const label = getPitchPatternName(pitch, morae.length);

  return (
    <span
      className="inline-flex flex-wrap items-center gap-2"
      title={`Aksen nada Tokyo [${pitch}] · ${label}`}
    >
      <span className="jp inline-flex items-baseline text-sm font-medium tracking-tight text-slate-800 dark:text-slate-100">
        {morae.map((m, i) => {
          const pos = i + 1;
          const high = isHigh(pos);
          const isDrop = pitch > 0 && pos === pitch;
          return (
            <span
              key={`${m}-${i}`}
              className={`px-[1px] pt-0.5 leading-tight ${
                high
                  ? "border-t-2 border-brand-600 dark:border-brand-300"
                  : "border-t-2 border-transparent"
              } ${isDrop ? "border-r-2 border-r-warm-500 pr-0.5 dark:border-r-warm-300" : ""}`}
            >
              {m}
            </span>
          );
        })}
      </span>

      {showLabel && (
        <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700 dark:bg-brand-900/70 dark:text-brand-200">
          [{pitch}] {label}
        </span>
      )}
    </span>
  );
}
