"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  CalendarDays,
  Clock,
  Hash,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  COUNTERS_REFERENCE,
  DATES_REFERENCE,
  DAYS_OF_WEEK,
  FAMILY_REFERENCE,
  HOURS_REFERENCE,
  MINUTES_REFERENCE,
  MONTHS_REFERENCE,
  NUMBERS_REFERENCE,
  VERB_CONJUGATIONS,
  VERB_GROUP_RULES,
  type ReadingRow,
  type VerbGroup,
} from "@/content/reference-n5";
import { SpeakButton } from "@/components/speak-button";
import { preloadAudioManifest } from "@/lib/audio";

type ReferenceTab = "kata-kerja" | "angka-waktu" | "kalender" | "counters" | "keluarga";

const TABS: { id: ReferenceTab; label: string; jp: string; icon: typeof BookMarked }[] = [
  { id: "kata-kerja", label: "Konjugasi Kata Kerja", jp: "動詞", icon: BookMarked },
  { id: "angka-waktu", label: "Angka & Jam", jp: "時間", icon: Clock },
  { id: "kalender", label: "Hari, Bulan & Tanggal", jp: "暦", icon: CalendarDays },
  { id: "counters", label: "Kata Bantu Bilangan", jp: "助数詞", icon: Hash },
  { id: "keluarga", label: "Silsilah Keluarga", jp: "家族", icon: Users },
];

const GROUP_BADGE: Record<VerbGroup, string> = {
  I: "bg-brand-100 text-brand-800 ring-1 ring-brand-300/90 dark:bg-brand-900/70 dark:text-brand-200 dark:ring-brand-700",
  II: "bg-teal-100/90 text-teal-800 ring-1 ring-teal-300/90 dark:bg-teal-950/70 dark:text-teal-300 dark:ring-teal-800",
  III: "bg-warm-100 text-warm-800 ring-1 ring-warm-300/90 dark:bg-warm-950/70 dark:text-warm-200 dark:ring-warm-700",
};

function ReadingGridCard({
  title,
  subtitle,
  rows,
  onlySpecial,
  query,
}: {
  title: string;
  subtitle: string;
  rows: ReadingRow[];
  onlySpecial: boolean;
  query: string;
}) {
  const q = query.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    if (onlySpecial && !r.special) return false;
    if (!q) return true;
    return (
      r.label.toLowerCase().includes(q) ||
      r.jp.toLowerCase().includes(q) ||
      r.kana.toLowerCase().includes(q) ||
      r.romaji.toLowerCase().includes(q) ||
      (r.note?.toLowerCase().includes(q) ?? false)
    );
  });

  if (filtered.length === 0) return null;

  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-950 dark:text-white">{title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        <span className="badge bg-stone-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {filtered.length} entri
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((row) => (
          <div
            key={`${row.label}-${row.jp}`}
            className={`flex items-start justify-between gap-2 rounded-xl border p-3 transition ${
              row.special
                ? "border-warm-300/90 bg-warm-50/90 dark:border-warm-700/60 dark:bg-warm-950/35"
                : "border-stone-200/80 bg-white dark:border-slate-800 dark:bg-slate-950/60"
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {row.label}
                </span>
                {row.special && (
                  <span className="rounded-full bg-warm-200/80 px-1.5 py-0.5 text-[10px] font-bold text-warm-800 dark:bg-warm-900/80 dark:text-warm-200">
                    Khusus
                  </span>
                )}
              </div>
              <p className="jp mt-1 text-base font-bold text-slate-950 dark:text-white">
                {row.jp}{" "}
                <span className="text-sm font-medium text-brand-700 dark:text-brand-300">
                  （{row.kana}）
                </span>
              </p>
              <p className="text-xs text-slate-500 italic dark:text-slate-400">{row.romaji}</p>
              {row.note && (
                <p className="mt-1 text-[11px] leading-snug text-warm-800 dark:text-warm-300">
                  {row.note}
                </p>
              )}
            </div>
            <SpeakButton text={row.kana.split("/")[0]?.trim() || row.kana} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ReferenceHandbook() {
  const [activeTab, setActiveTab] = useState<ReferenceTab>("kata-kerja");
  const [query, setQuery] = useState("");
  const [verbGroupFilter, setVerbGroupFilter] = useState<"ALL" | VerbGroup>("ALL");
  const [onlySpecial, setOnlySpecial] = useState(false);
  const [selectedCounterId, setSelectedCounterId] = useState<string>("all");

  useEffect(() => {
    preloadAudioManifest();
  }, []);

  const q = query.trim().toLowerCase();

  const filteredVerbs = useMemo(() => {
    return VERB_CONJUGATIONS.filter((v) => {
      if (verbGroupFilter !== "ALL" && v.group !== verbGroupFilter) return false;
      if (onlySpecial && !v.irregular && !v.note) return false;
      if (!q) return true;
      return (
        v.arti.toLowerCase().includes(q) ||
        v.masu.includes(q) ||
        v.masuKana.includes(q) ||
        v.te.includes(q) ||
        v.nai.includes(q) ||
        v.jisho.includes(q) ||
        v.ta.includes(q)
      );
    });
  }, [verbGroupFilter, onlySpecial, q]);

  const filteredCounters = useMemo(() => {
    return COUNTERS_REFERENCE.filter((c) => {
      if (selectedCounterId !== "all" && c.id !== selectedCounterId) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.usage.toLowerCase().includes(q) ||
        c.suffix.includes(q) ||
        c.kana.includes(q) ||
        c.items.some(
          (it) =>
            it.kana.includes(q) ||
            it.romaji.toLowerCase().includes(q) ||
            it.jp.includes(q)
        )
      );
    });
  }, [selectedCounterId, q]);

  const filteredFamily = useMemo(() => {
    if (!q) return FAMILY_REFERENCE;
    return FAMILY_REFERENCE.filter(
      (f) =>
        f.relasi.toLowerCase().includes(q) ||
        f.sendiriKanji.includes(q) ||
        f.sendiriKana.includes(q) ||
        f.sendiriRomaji.toLowerCase().includes(q) ||
        f.orangLainKanji.includes(q) ||
        f.orangLainKana.includes(q) ||
        f.orangLainRomaji.toLowerCase().includes(q)
    );
  }, [q]);

  const showSpecialToggle =
    activeTab === "kata-kerja" ||
    activeTab === "angka-waktu" ||
    activeTab === "kalender" ||
    activeTab === "counters";

  return (
    <div className="space-y-6">
      {/* Tab Navigasi Kategori */}
      <div className="card p-2">
        <div
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto"
          role="tablist"
          aria-label="Kategori Buku Saku JLPT N5"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(tab.id);
                  setQuery("");
                  setOnlySpecial(false);
                }}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                  isActive
                    ? "bg-brand-700 text-white shadow-xs dark:bg-brand-300 dark:text-slate-950"
                    : "text-slate-700 hover:bg-stone-200/70 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span>{tab.label}</span>
                <span
                  className={`jp hidden rounded-md px-1.5 py-0.5 text-[11px] sm:inline ${
                    isActive
                      ? "bg-white/15 text-white dark:bg-slate-950/15 dark:text-slate-950"
                      : "bg-stone-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {tab.jp}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bar Pencarian & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              activeTab === "kata-kerja"
                ? "Cari kata kerja (mis. makan, 行く, pulang)…"
                : activeTab === "angka-waktu"
                  ? "Cari angka, jam, menit (mis. 4 jam, 300, 10 menit)…"
                  : activeTab === "kalender"
                    ? "Cari hari, bulan, tanggal (mis. Tgl 20, April, Jumat)…"
                    : activeTab === "counters"
                      ? "Cari satuan (mis. kucing, orang, payung, 1本)…"
                      : "Cari anggota keluarga (mis. ibu, kakak, 両親)…"
            }
            className="field-input pr-9 pl-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "kata-kerja" && (
            <div className="inline-flex rounded-xl bg-stone-200/75 p-1 text-xs font-semibold dark:bg-slate-900">
              {(["ALL", "I", "II", "III"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setVerbGroupFilter(g)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1.5 transition ${
                    verbGroupFilter === g
                      ? "bg-white text-brand-800 shadow-xs dark:bg-slate-800 dark:text-brand-200"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {g === "ALL" ? "Semua" : `Gol. ${g}`}
                </button>
              ))}
            </div>
          )}

          {showSpecialToggle && (
            <button
              type="button"
              onClick={() => setOnlySpecial((v) => !v)}
              aria-pressed={onlySpecial}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                onlySpecial
                  ? "bg-warm-600 text-white shadow-xs dark:bg-warm-400 dark:text-slate-950"
                  : "border border-stone-300/90 bg-white text-slate-700 hover:bg-warm-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <Sparkles className="size-3.5" />
              Hanya Bacaan Khusus / Jebakan
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: KONJUGASI KATA KERJA */}
      {activeTab === "kata-kerja" && (
        <div className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-3">
            {VERB_GROUP_RULES.map((rule) => (
              <article key={rule.group} className="card flex flex-col justify-between p-5">
                <div>
                  <span className={`badge ${GROUP_BADGE[rule.group]}`}>
                    Golongan {rule.group}
                  </span>
                  <h2 className="mt-2.5 text-sm font-bold text-slate-950 dark:text-white">
                    {rule.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {rule.summary}
                  </p>
                  <div className="jp mt-3 rounded-xl bg-warm-50 px-3 py-2 text-xs font-semibold text-slate-900 ring-1 ring-stone-200/80 dark:bg-slate-950 dark:text-slate-100 dark:ring-slate-800">
                    {rule.teRule}
                  </div>
                </div>
                <p className="mt-3 border-t border-stone-100 pt-2.5 text-[11px] leading-relaxed text-warm-800 dark:border-slate-800 dark:text-warm-300">
                  <strong>Waspada:</strong> {rule.traps}
                </p>
              </article>
            ))}
          </div>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 px-5 py-3.5 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-bold text-slate-950 dark:text-white sm:text-base">
                  Matriks 5 Bentuk Kata Kerja Wajib JLPT N5
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Geser tabel ke samping pada layar kecil · Ketuk tombol audio untuk mendengar pelafalan.
                </p>
              </div>
              <span className="badge bg-stone-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {filteredVerbs.length} kata kerja
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200/80 bg-warm-50/80 text-xs font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
                    <th className="px-4 py-3">Arti</th>
                    <th className="px-3 py-3">Gol.</th>
                    <th className="px-3 py-3">Bentuk ます</th>
                    <th className="px-3 py-3">Bentuk て</th>
                    <th className="px-3 py-3">Bentuk ない</th>
                    <th className="px-3 py-3">Kamus (辞書)</th>
                    <th className="px-3 py-3">Bentuk た</th>
                    <th className="px-3 py-3 text-right">Audio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/70 dark:divide-slate-800">
                  {filteredVerbs.map((v) => (
                    <tr
                      key={v.masu}
                      className={
                        v.irregular
                          ? "bg-warm-50/55 dark:bg-warm-950/20"
                          : "hover:bg-stone-50/80 dark:hover:bg-slate-900/60"
                      }
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">{v.arti}</p>
                        {v.note && (
                          <p className="mt-0.5 text-[11px] text-warm-700 dark:text-warm-300">
                            {v.note}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`badge ${GROUP_BADGE[v.group]}`}>{v.group}</span>
                      </td>
                      <td className="jp px-3 py-3 font-bold text-slate-950 dark:text-white">
                        {v.masu}
                        <span className="block text-[11px] font-normal text-slate-500">
                          {v.masuKana}
                        </span>
                      </td>
                      <td className="jp px-3 py-3 font-semibold text-brand-800 dark:text-brand-300">
                        {v.te}
                      </td>
                      <td className="jp px-3 py-3 font-medium text-slate-800 dark:text-slate-200">
                        {v.nai}
                      </td>
                      <td className="jp px-3 py-3 font-medium text-slate-800 dark:text-slate-200">
                        {v.jisho}
                      </td>
                      <td className="jp px-3 py-3 font-medium text-slate-800 dark:text-slate-200">
                        {v.ta}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <SpeakButton text={v.masuKana} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: ANGKA, JAM & MENIT */}
      {activeTab === "angka-waktu" && (
        <div className="space-y-5">
          <ReadingGridCard
            title="Angka Dasar hingga Ratusan Ribu (数字)"
            subtitle="Perhatikan perubahan bunyi pada 300, 600, 800, 3.000, dan 8.000."
            rows={NUMBERS_REFERENCE}
            onlySpecial={onlySpecial}
            query={query}
          />
          <ReadingGridCard
            title="Penyebutan Jam (～時 / じ)"
            subtitle="Tiga jam dengan bacaan wajib hafal: 4時 (よじ), 7時 (しちじ), 9時 (くじ)."
            rows={HOURS_REFERENCE}
            onlySpecial={onlySpecial}
            query={query}
          />
          <ReadingGridCard
            title="Penyebutan Menit (～分 / ふん・ぷん)"
            subtitle="Angka 1, 3, 4, 6, 8, 10 (dan 何分) menggunakan ～ぷん."
            rows={MINUTES_REFERENCE}
            onlySpecial={onlySpecial}
            query={query}
          />
        </div>
      )}

      {/* TAB 3: HARI, BULAN & TANGGAL */}
      {activeTab === "kalender" && (
        <div className="space-y-5">
          <ReadingGridCard
            title="Hari dalam Seminggu (曜日)"
            subtitle="Seluruh hari berakhiran ようび; cukup hafalkan Kanji depannya."
            rows={DAYS_OF_WEEK}
            onlySpecial={onlySpecial}
            query={query}
          />
          <ReadingGridCard
            title="Nama Bulan (1月–12月)"
            subtitle="Hati-hati pada bulan 4 (しがつ), bulan 7 (しちがつ), dan bulan 9 (くがつ)."
            rows={MONTHS_REFERENCE}
            onlySpecial={onlySpecial}
            query={query}
          />
          <ReadingGridCard
            title="Tanggal (1日–31日)"
            subtitle="Tanggal 1–10, 14, 20 (はつか), dan 24 memiliki bacaan khusus yang sering diujikan."
            rows={DATES_REFERENCE}
            onlySpecial={onlySpecial}
            query={query}
          />
        </div>
      )}

      {/* TAB 4: KATA BANTU BILANGAN (COUNTERS) */}
      {activeTab === "counters" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCounterId("all")}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedCounterId === "all"
                  ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
                  : "border border-stone-300/90 bg-white text-slate-700 hover:bg-warm-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              Semua Satuan (7)
            </button>
            {COUNTERS_REFERENCE.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCounterId(c.id)}
                className={`jp cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCounterId === c.id
                    ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
                    : "border border-stone-300/90 bg-white text-slate-700 hover:bg-warm-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {c.suffix}
              </button>
            ))}
          </div>

          <div className="space-y-5">
            {filteredCounters.map((counter) => {
              const shownItems = onlySpecial
                ? counter.items.filter((i) => i.special)
                : counter.items;
              return (
                <section key={counter.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="jp badge bg-brand-100 text-brand-800 ring-1 ring-brand-300/80 dark:bg-brand-900/70 dark:text-brand-200 dark:ring-brand-700">
                          {counter.suffix}（{counter.kana}）
                        </span>
                        <h2 className="text-base font-bold text-slate-950 dark:text-white">
                          {counter.title}
                        </h2>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {counter.usage}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-warm-50 px-3 py-2 text-xs ring-1 ring-stone-200/80 dark:bg-slate-950 dark:ring-slate-800">
                      <div>
                        <span className="text-slate-500">Kata Tanya: </span>
                        <strong className="jp text-slate-950 dark:text-white">
                          {counter.question.jp}（{counter.question.kana}）
                        </strong>
                      </div>
                      <SpeakButton text={counter.question.kana.split("/")[0]?.trim() || counter.question.kana} />
                    </div>
                  </div>

                  {shownItems.length === 0 ? (
                    <p className="mt-4 rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                      Satuan ini 100% teratur (tidak memiliki bacaan pengecualian khusus).
                    </p>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                      {shownItems.map((it) => (
                        <div
                          key={`${counter.id}-${it.num}`}
                          className={`rounded-xl border p-3 ${
                            it.special
                              ? "border-warm-300/90 bg-warm-50/90 dark:border-warm-700/60 dark:bg-warm-950/35"
                              : "border-stone-200/80 bg-white dark:border-slate-800 dark:bg-slate-950/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="jp text-sm font-bold text-slate-950 dark:text-white">
                              {it.jp}
                            </span>
                            <SpeakButton text={it.kana.split("/")[0]?.trim() || it.kana} />
                          </div>
                          <p className="jp mt-1 text-xs font-semibold text-brand-700 dark:text-brand-300">
                            {it.kana}
                          </p>
                          <p className="text-[11px] text-slate-500 italic dark:text-slate-400">
                            {it.romaji}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: SILSILAH KELUARGA */}
      {activeTab === "keluarga" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-warm-300/80 bg-warm-50/90 p-4 text-xs leading-relaxed text-warm-900 dark:border-warm-700/60 dark:bg-warm-950/40 dark:text-warm-200">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="size-4 shrink-0" />
              Aturan Penting Etika Jepang (Uchi vs Soto)
            </div>
            <p className="mt-1.5">
              Saat <strong>menceritakan keluarga sendiri kepada orang lain</strong>, gunakan bentuk
              merendah (kolom kiri: <strong>父・母・兄・姉</strong>). Saat{" "}
              <strong>membicarakan keluarga lawan bicara</strong> atau{" "}
              <strong>memanggil keluarga sendiri secara langsung di rumah</strong>, gunakan bentuk
              sopan (kolom kanan: <strong>お父さん・お母さん・お兄さん・お姉さん</strong>).
            </p>
          </div>

          <section className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[580px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200/80 bg-warm-50/80 text-xs font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
                    <th className="px-4 py-3">Hubungan</th>
                    <th className="px-4 py-3">Keluarga Sendiri (Merendah)</th>
                    <th className="px-4 py-3">Keluarga Orang Lain / Panggilan (Sopan)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/70 dark:divide-slate-800">
                  {filteredFamily.map((f) => (
                    <tr
                      key={f.relasi}
                      className="hover:bg-stone-50/80 dark:hover:bg-slate-900/60"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {f.relasi}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="jp font-bold text-slate-950 dark:text-white">
                              {f.sendiriKanji}{" "}
                              <span className="font-medium text-brand-700 dark:text-brand-300">
                                （{f.sendiriKana}）
                              </span>
                            </p>
                            <p className="text-xs text-slate-500 italic">{f.sendiriRomaji}</p>
                          </div>
                          <SpeakButton text={f.sendiriKana.split("/")[0]?.trim() || f.sendiriKana} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="jp font-bold text-slate-950 dark:text-white">
                              {f.orangLainKanji}{" "}
                              <span className="font-medium text-teal-700 dark:text-teal-300">
                                （{f.orangLainKana}）
                              </span>
                            </p>
                            <p className="text-xs text-slate-500 italic">{f.orangLainRomaji}</p>
                          </div>
                          <SpeakButton text={f.orangLainKana} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
