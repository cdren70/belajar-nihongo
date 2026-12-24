"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Languages,
  LayoutDashboard,
  Search,
  Settings,
  X,
} from "lucide-react";
import { AVAILABLE_CHAPTERS, CHAPTERS } from "@/content/chapters";

type SearchEntry = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  category: "pintasan" | "bab";
  keywords: string;
};

const SHORTCUTS: SearchEntry[] = [
  {
    id: "go-dashboard",
    title: "Dashboard Belajar",
    subtitle: "Cincin progres JLPT N5–N4, peta 50 bab, dan riwayat kuis",
    href: "/dashboard",
    category: "pintasan",
    keywords: "dashboard progres statistik riwayat skor",
  },
  {
    id: "go-kana",
    title: "Dojo Huruf Hiragana & Katakana",
    subtitle: "104 huruf kana bersuara + latihan tebak cepat & dengar",
    href: "/kana",
    badge: "あ/ア",
    category: "pintasan",
    keywords: "kana hiragana katakana huruf dasar dakuten yoon",
  },
  {
    id: "go-bab",
    title: "Kurikulum 50 Bab JLPT N5–N4",
    subtitle: "Jelajahi seluruh peta silabus dan pola kalimat",
    href: "/bab",
    category: "pintasan",
    keywords: "kurikulum daftar materi bab minna nihongo",
  },
  {
    id: "go-referensi",
    title: "Buku Saku Referensi Wajib JLPT N5",
    subtitle: "Tabel konjugasi kata kerja, angka/jam, kalender, 7 counters & keluarga",
    href: "/referensi",
    badge: "5 Tabel",
    category: "pintasan",
    keywords: "referensi buku saku konjugasi kata kerja angka jam menit tanggal bulan hari counter satuan keluarga",
  },
  {
    id: "go-ujian-n5",
    title: "Ujian Akbar JLPT N5 (50 Soal)",
    subtitle: "Simulasi komprehensif Bab 1–25 dari bank 1.500 soal + Rapor Unit 1–5",
    href: "/bab/ujian-n5",
    badge: "JLPT N5",
    category: "pintasan",
    keywords: "ujian akbar tryout mock exam jlpt n5 sertifikat kelulusan 50 soal",
  },
  {
    id: "go-settings",
    title: "Pengaturan & Keamanan Akun",
    subtitle: "Profil, target JLPT, preferensi baca, ubah sandi & sesi",
    href: "/pengaturan",
    category: "pintasan",
    keywords: "pengaturan profil keamanan sandi password furigana romaji",
  },
];

const CHAPTER_ENTRIES: SearchEntry[] = CHAPTERS.map((c) => ({
  id: `bab-${c.bab}`,
  title: `Bab ${c.bab}: ${c.tema}`,
  subtitle: c.fokus,
  href: `/bab/${c.bab}`,
  badge: AVAILABLE_CHAPTERS.has(c.bab) ? `${c.level} · Tersedia` : c.level,
  category: "bab",
  keywords: `bab ${c.bab} ${c.level} ${c.tema} ${c.fokus} ${c.keywords ?? ""}`.toLowerCase(),
}));

export function QuickSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      // Fokus otomatis ke input saat modal dibuka
      const id = window.requestAnimationFrame(() => inputRef.current?.focus());
      return () => window.cancelAnimationFrame(id);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [...SHORTCUTS, ...CHAPTER_ENTRIES.slice(0, 6)];
    }
    const matchedShortcuts = SHORTCUTS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q) ||
        s.keywords.includes(q),
    );
    const matchedChapters = CHAPTER_ENTRIES.filter((c) => c.keywords.includes(q)).slice(
      0,
      10,
    );
    return [...matchedShortcuts, ...matchedChapters];
  }, [query]);

  const safeIdx = results.length > 0 ? Math.min(activeIdx, results.length - 1) : 0;

  const navigateTo = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Pencarian cepat bab dan pola kalimat (Ctrl+K)"
        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-stone-300 hover:bg-warm-50 hover:text-slate-900 xl:px-3 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden xl:inline">Cari…</span>
        <kbd className="hidden shrink-0 rounded-md border border-stone-200 bg-warm-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-slate-500 xl:inline dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-16 backdrop-blur-xs sm:pt-24"
          role="dialog"
          aria-modal="true"
          aria-label="Pencarian cepat kurikulum"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Input Pencarian */}
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
              <Search className="size-4 shrink-0 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveIdx((i) => Math.min(results.length - 1, i + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIdx((i) => Math.max(0, i - 1));
                  } else if (e.key === "Enter" && results[safeIdx]) {
                    e.preventDefault();
                    navigateTo(results[safeIdx]!.href);
                  }
                }}
                placeholder="Ketik nomor bab, tema (mis. waktu), atau pola (mis. て形, keigo)…"
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup pencarian"
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Daftar Hasil */}
            <div className="max-h-80 overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Tidak ada hasil untuk <strong>&ldquo;{query}&rdquo;</strong>.
                </p>
              ) : (
                <ul className="space-y-1">
                  {results.map((item, idx) => {
                    const active = idx === safeIdx;
                    const Icon =
                      item.id === "go-dashboard"
                        ? LayoutDashboard
                        : item.id === "go-kana"
                          ? Languages
                          : item.id === "go-settings"
                            ? Settings
                            : BookOpen;

                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIdx(idx)}
                          onClick={() => navigateTo(item.href)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                            active
                              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                              : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Icon
                              className={`size-4 shrink-0 ${
                                active ? "opacity-90" : "text-slate-400"
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{item.title}</p>
                              <p
                                className={`jp truncate text-xs ${
                                  active
                                    ? "text-slate-300 dark:text-slate-600"
                                    : "text-slate-500 dark:text-slate-400"
                                }`}
                              >
                                {item.subtitle}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {item.badge && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  active
                                    ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-950"
                                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                            <ArrowRight className="size-3.5 opacity-60" />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800 dark:bg-slate-950/60">
              <span>↑↓ pilih · Enter buka · Esc tutup</span>
              <span>50 Bab JLPT N5–N4</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
