import Link from "next/link";
import { ArrowLeft, BookOpen, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container-page flex flex-1 items-center justify-center py-16">
      <div className="card max-w-lg p-8 text-center sm:p-10">
        <p className="jp text-sm font-bold tracking-wider text-brand-600 dark:text-brand-400">
          404 · ページが見つかりません
        </p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Maaf, halaman atau nomor bab yang Anda tuju tidak tersedia. Pastikan alamat sudah benar
          atau kembali ke kurikulum utama.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary">
            <Home className="size-4" />
            Kembali ke Beranda
          </Link>
          <Link href="/bab" className="btn-secondary">
            <BookOpen className="size-4" />
            Kurikulum 50 Bab
          </Link>
        </div>
        <Link
          href="/dashboard"
          className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="size-3.5" />
          Ke Dashboard Belajar
        </Link>
      </div>
    </div>
  );
}
