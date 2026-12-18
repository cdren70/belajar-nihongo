"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  RotateCcw,
  Search,
  Shuffle,
  Table2,
} from "lucide-react";
import type { VocabItem } from "@/content/types";
import { SpeakButton } from "@/components/speak-button";
import { PitchContour } from "@/components/learning/pitch-contour";
import { speakJapanese } from "@/lib/audio";
import { useReadingPreferences } from "@/components/preferences-provider";

type FlashcardDeckProps = {
  items: VocabItem[];
  compact?: boolean;
};

export function FlashcardDeck({ items, compact = false }: FlashcardDeckProps) {
  const { prefs } = useReadingPreferences();
  const [mode, setMode] = useState<"cards" | "table">("cards");
  const [shuffledIds, setShuffledIds] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => new Set());
  const [query, setQuery] = useState("");
  const [hideMeanings, setHideMeanings] = useState(false);
  const [revealedRows, setRevealedRows] = useState<Set<string>>(() => new Set());

  const deck = useMemo(() => {
    if (!shuffledIds) return items;
    const byId = new Map(items.map((it) => [it.id, it]));
    const ordered = shuffledIds
      .map((id) => byId.get(id))
      .filter((it): it is VocabItem => Boolean(it));
    return ordered.length === items.length ? ordered : items;
  }, [items, shuffledIds]);

  const safeIndex = deck.length > 0 ? index % deck.length : 0;
  const current = deck[safeIndex] ?? deck[0];

  const goPrev = useCallback(() => {
    setFlipped(false);
    setIndex((i) => (i - 1 + deck.length) % Math.max(1, deck.length));
  }, [deck.length]);

  const goNext = useCallback(() => {
    setFlipped(false);
    setIndex((i) => (i + 1) % Math.max(1, deck.length));
  }, [deck.length]);

  const toggleMastered = useCallback(
    (knowIt: boolean) => {
      if (!current) return;
      setMasteredIds((prev) => {
        const next = new Set(prev);
        if (knowIt) next.add(current.id);
        else next.delete(current.id);
        return next;
      });
      goNext();
    },
    [current, goNext],
  );

  const handleShuffle = () => {
    const ids = deck.map((it) => it.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    setShuffledIds(ids);
    setIndex(0);
    setFlipped(false);
  };

  useEffect(() => {
    if (mode !== "cards" || compact) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "1") {
        toggleMastered(false);
      } else if (e.key === "2") {
        toggleMastered(true);
      } else if (e.key.toLowerCase() === "s" && current) {
        speakJapanese(current.kana, { slow: prefs.speechSpeed === "slow" });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, compact, goNext, goPrev, toggleMastered, current, prefs.speechSpeed]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.kana.includes(q) ||
        (item.kanji && item.kanji.includes(q)) ||
        item.romaji.toLowerCase().includes(q) ||
        item.arti.toLowerCase().includes(q),
    );
  }, [items, query]);

  if (!current) return null;

  const masteredCount = masteredIds.size;
  const isCurrentMastered = masteredIds.has(current.id);

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="grid w-full grid-cols-2 rounded-xl bg-stone-100 p-1 sm:inline-flex sm:w-auto dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode("cards")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === "cards"
                  ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Layers className="size-3.5 shrink-0" />
              Flashcard 3D
            </button>
            <button
              type="button"
              onClick={() => setMode("table")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === "table"
                  ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Table2 className="size-3.5 shrink-0" />
              <span className="truncate">Daftar ({items.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="badge bg-teal-50 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
              Hafal {masteredCount} / {items.length}
            </span>
            {mode === "cards" && (
              <button
                type="button"
                onClick={handleShuffle}
                className="btn-secondary px-2.5 py-1.5 text-xs"
                title="Acak urutan kartu"
              >
                <Shuffle className="size-3.5" />
                Acak
              </button>
            )}
          </div>
        </div>
      )}

      {mode === "cards" ? (
        <div className="space-y-4">
          {/* Kartu 3D tanpa nested <button> dan dengan pointer-events-none pada sisi tersembunyi */}
          <div className="perspective-1000">
            <div
              className={`preserve-3d relative w-full transition-transform duration-500 ${
                compact ? "h-60 sm:h-56" : "h-72 sm:h-80"
              } ${flipped ? "rotate-y-180" : ""}`}
            >
              {/* Sisi Depan (Bahasa Jepang) */}
              <div
                className={`backface-hidden card absolute inset-0 flex flex-col justify-between p-6 ${
                  flipped ? "pointer-events-none" : ""
                }`}
              >
                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="badge bg-stone-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {current.jenis}
                    </span>
                    {isCurrentMastered && (
                      <span className="badge bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                        ✓ Hafal
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-400">
                      {safeIndex + 1} / {deck.length}
                    </span>
                    <SpeakButton text={current.kana} />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  aria-label="Balik kartu untuk melihat arti bahasa Indonesia"
                  className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl text-center focus-visible:outline-2 focus-visible:outline-brand-500"
                >
                  {current.kanji ? (
                    <span
                      className={`jp break-words font-bold text-slate-900 dark:text-white ${
                        compact ? "text-2xl sm:text-4xl" : "text-3xl sm:text-5xl"
                      }`}
                    >
                      {prefs.showFurigana ? (
                        <ruby>
                          {current.kanji}
                          <rt className="text-slate-500 dark:text-slate-400">{current.kana}</rt>
                        </ruby>
                      ) : (
                        current.kanji
                      )}
                    </span>
                  ) : (
                    <span
                      className={`jp break-words font-bold text-slate-900 dark:text-white ${
                        compact ? "text-2xl sm:text-4xl" : "text-3xl sm:text-5xl"
                      }`}
                    >
                      {current.kana}
                    </span>
                  )}
                  {prefs.showRomaji && (
                    <span className="mt-2 text-sm text-slate-400 italic">{current.romaji}</span>
                  )}
                  <span className="mt-4 text-xs text-slate-400 dark:text-slate-500">
                    Ketuk tengah kartu{!compact ? " atau tekan Spasi" : ""} untuk melihat arti
                  </span>
                </button>
              </div>

              {/* Sisi Belakang (Arti Indonesia — Warm Washi Tint) */}
              <div
                className={`backface-hidden rotate-y-180 card absolute inset-0 flex flex-col justify-between border-warm-200 bg-gradient-to-br from-white to-warm-50 p-6 dark:border-brand-800 dark:from-[#111824] dark:to-brand-950/60 ${
                  !flipped ? "pointer-events-none" : ""
                }`}
              >
                <div className="relative z-10 flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-brand-700 uppercase dark:text-brand-300">
                    Arti Bahasa Indonesia
                  </span>
                  <SpeakButton text={current.kana} label="Dengar" />
                </div>

                <button
                  type="button"
                  onClick={() => setFlipped(false)}
                  aria-label="Balik kartu kembali ke teks Jepang"
                  className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl text-center focus-visible:outline-2 focus-visible:outline-brand-500"
                >
                  <span
                    className={`font-bold text-slate-900 dark:text-white ${
                      compact ? "text-2xl" : "text-3xl"
                    }`}
                  >
                    {current.arti}
                  </span>
                  <span className="jp mt-2 text-base text-slate-600 dark:text-slate-300">
                    {current.kanji ? `${current.kanji}（${current.kana}）` : current.kana} ·{" "}
                    <span className="italic">{current.romaji}</span>
                  </span>
                  {typeof current.pitch === "number" && (
                    <span className="mt-2.5 inline-flex justify-center">
                      <PitchContour kana={current.kana} pitch={current.pitch} />
                    </span>
                  )}
                  {current.catatan && (
                    <span className="mx-auto mt-2 max-w-md text-xs text-slate-500 dark:text-slate-400">
                      {current.catatan}
                    </span>
                  )}
                  <span className="mt-4 text-xs text-slate-400">Ketuk lagi untuk membalik</span>
                </button>
              </div>
            </div>
          </div>

          {/* Kontrol Navigasi & Hafal (simetris 2x2 di HP, sebaris di sm+) */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
            <div className="contents sm:flex sm:items-center sm:gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                className="btn-secondary justify-center px-3 py-2 text-xs"
                aria-label="Kartu sebelumnya"
              >
                <ChevronLeft className="size-4" />
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={goNext}
                className="btn-secondary justify-center px-3 py-2 text-xs"
                aria-label="Kartu berikutnya"
              >
                Berikutnya
                <ChevronRight className="size-4" />
              </button>
            </div>

            <div className="contents sm:flex sm:items-center sm:gap-2">
              <button
                type="button"
                onClick={() => toggleMastered(false)}
                className="btn-secondary justify-center px-3 py-2 text-xs"
              >
                <RotateCcw className="size-3.5 text-warm-600 dark:text-warm-300" />
                Perlu Ulang
              </button>
              <button
                type="button"
                onClick={() => toggleMastered(true)}
                className="btn justify-center bg-teal-700 px-3.5 py-2 text-xs text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <Check className="size-3.5" />
                Sudah Hafal
              </button>
            </div>
          </div>

          {!compact && (
            <p className="text-center text-xs text-slate-400 dark:text-slate-500">
              Pintasan keyboard: <kbd className="rounded border px-1.5 py-0.5">Spasi</kbd> balik ·{" "}
              <kbd className="rounded border px-1.5 py-0.5">←</kbd>{" "}
              <kbd className="rounded border px-1.5 py-0.5">→</kbd> pindah ·{" "}
              <kbd className="rounded border px-1.5 py-0.5">S</kbd> suara ·{" "}
              <kbd className="rounded border px-1.5 py-0.5">2</kbd> tandai hafal
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari kana, kanji, romaji, atau arti…"
                className="field-input pl-10"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setHideMeanings((v) => !v);
                setRevealedRows(new Set());
              }}
              className="btn-secondary shrink-0 text-xs"
            >
              {hideMeanings ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
              {hideMeanings ? "Tampilkan Semua Arti" : "Sembunyikan Arti (Tes Hafalan)"}
            </button>
          </div>

          {/* Tampilan Kartu Vertikal Khusus Mobile (Zero Horizontal Swipe) */}
          <div className="space-y-2.5 md:hidden">
            {filteredItems.map((item) => {
              const hidden = hideMeanings && !revealedRows.has(item.id);
              return (
                <div key={item.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="jp text-lg font-bold text-slate-900 dark:text-white">
                        {item.kanji ?? item.kana}
                      </p>
                      <div className="mt-1">
                        {typeof item.pitch === "number" ? (
                          <PitchContour kana={item.kana} pitch={item.pitch} showLabel={false} />
                        ) : (
                          <span className="jp text-sm text-slate-600 dark:text-slate-300">
                            {item.kana}
                          </span>
                        )}
                      </div>
                      {prefs.showRomaji && (
                        <p className="mt-0.5 text-xs text-slate-400 italic">{item.romaji}</p>
                      )}
                    </div>
                    <SpeakButton text={item.kana} />
                  </div>

                  <div className="mt-3 border-t border-stone-100 pt-2.5 dark:border-slate-800">
                    {hidden ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedRows((prev) => new Set(prev).add(item.id))
                        }
                        className="w-full cursor-pointer rounded-xl bg-stone-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                      >
                        Ketuk untuk intip arti
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {item.arti}
                        </span>
                        <span className="badge bg-stone-100 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {item.jenis}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tampilan Tabel Penuh Khusus Desktop / Tablet (md+) */}
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 bg-warm-50 text-xs font-semibold text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Kata Jepang</th>
                    <th className="px-4 py-3">Cara Baca</th>
                    <th className="px-4 py-3">Arti</th>
                    <th className="px-4 py-3 text-right">Suara</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80">
                  {filteredItems.map((item) => {
                    const hidden = hideMeanings && !revealedRows.has(item.id);
                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-warm-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="jp px-4 py-3 text-lg font-semibold text-slate-900 dark:text-white">
                          {item.kanji ?? item.kana}
                        </td>
                        <td className="px-4 py-3">
                          {typeof item.pitch === "number" ? (
                            <PitchContour kana={item.kana} pitch={item.pitch} showLabel={false} />
                          ) : (
                            <span className="jp block text-slate-700 dark:text-slate-300">
                              {item.kana}
                            </span>
                          )}
                          {prefs.showRomaji && (
                            <span className="mt-0.5 block text-xs text-slate-400 italic">
                              {item.romaji}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {hidden ? (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedRows((prev) => new Set(prev).add(item.id))
                              }
                              className="cursor-pointer rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-stone-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                            >
                              Klik untuk intip arti
                            </button>
                          ) : (
                            <div>
                              <span className="font-medium text-slate-900 dark:text-white">
                                {item.arti}
                              </span>
                              <span className="ml-2 text-xs text-slate-400">({item.jenis})</span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <SpeakButton text={item.kana} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
