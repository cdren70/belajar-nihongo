import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { KanaDojo } from "./kana-dojo";

export const metadata: Metadata = {
  title: "Dojo Huruf Hiragana & Katakana",
};

export default function KanaPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="max-w-2xl">
        <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:ring-brand-800">
          Pondasi Wajib Sebelum Bab 1
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Dojo Huruf Hiragana &amp; Katakana
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Pelajari 104 huruf kana lengkap dengan audio pelafalan, contoh kata, perbandingan bentuk
          Hiragana–Katakana, serta latihan tebak cepat.
        </p>
      </div>

      <div className="mt-8">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800/80" />
          }
        >
          <ProtectedKanaContent />
        </Suspense>
      </div>
    </div>
  );
}

async function ProtectedKanaContent() {
  await requireUser();
  return <KanaDojo />;
}
