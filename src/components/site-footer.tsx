import Link from "next/link";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { getOptionalUser } from "@/lib/auth";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-stone-300/80 bg-[#eae7df]/85 pb-20 lg:pb-0 dark:border-slate-800 dark:bg-[#0b1019]">
      <div className="container-page flex flex-col gap-6 py-10 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between dark:text-slate-400">
        <div>
          <div className="flex items-center gap-2">
            <span className="jp flex size-6 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white dark:bg-white dark:text-slate-950">
              日
            </span>
            <p className="font-bold text-slate-900 dark:text-white">Belajar Nihongo</p>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Platform pembelajaran bahasa Jepang interaktif untuk persiapan JLPT N5–N4.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-5 w-64 animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800" />
          }
        >
          <FooterLinks />
        </Suspense>
      </div>
      <div className="border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="container-page flex flex-col gap-2 py-5 text-xs leading-relaxed text-slate-400 sm:flex-row sm:items-center sm:justify-between dark:text-slate-500">
          <p>
            Urutan materi mengacu pada silabus pola kalimat Minna no Nihongo 1 &amp; 2. Seluruh
            penjelasan, contoh kalimat, dialog, dan soal latihan ditulis secara orisinal.
          </p>
          <p className="inline-flex shrink-0 items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400">
            <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            CSP · RLS · Server-Graded
          </p>
        </div>
      </div>
    </footer>
  );
}

async function FooterLinks() {
  const user = await getOptionalUser();

  if (user) {
    return (
      <nav className="flex flex-wrap gap-5 text-sm font-medium" aria-label="Navigasi footer">
        <Link href="/dashboard" className="hover:text-slate-900 dark:hover:text-white">
          Dashboard Belajar
        </Link>
        <Link href="/bab" className="hover:text-slate-900 dark:hover:text-white">
          Kurikulum 50 Bab
        </Link>
        <Link href="/kana" className="hover:text-slate-900 dark:hover:text-white">
          Huruf Kana
        </Link>
        <Link href="/referensi" className="hover:text-slate-900 dark:hover:text-white">
          Buku Saku N5
        </Link>
        <Link href="/pengaturan" className="hover:text-slate-900 dark:hover:text-white">
          Pengaturan &amp; Keamanan
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex flex-wrap gap-5 text-sm font-medium" aria-label="Navigasi footer">
      <Link href="/bab" className="hover:text-slate-900 dark:hover:text-white">
        Kurikulum 50 Bab
      </Link>
      <Link href="/referensi" className="hover:text-slate-900 dark:hover:text-white">
        Buku Saku N5
      </Link>
      <Link href="/daftar" className="hover:text-slate-900 dark:hover:text-white">
        Daftar Akun
      </Link>
      <Link href="/masuk" className="hover:text-slate-900 dark:hover:text-white">
        Masuk
      </Link>
      <Link href="/lupa-sandi" className="hover:text-slate-900 dark:hover:text-white">
        Pemulihan Sandi
      </Link>
    </nav>
  );
}
