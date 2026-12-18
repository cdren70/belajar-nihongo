"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Hanya catat referensi ringkas di konsol pengembangan tanpa membocorkan detail sensitif ke UI
    if (process.env.NODE_ENV === "development") {
      console.error("Boundary error:", error.message);
    }
  }, [error]);

  return (
    <div className="container-page flex flex-1 items-center justify-center py-16">
      <div className="card max-w-lg p-8 text-center sm:p-10">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
          <AlertTriangle className="size-7" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Terjadi kendala sementara
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Halaman gagal dimuat dengan sempurna, kemungkinan karena gangguan koneksi ke server.
          Silakan coba muat ulang.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-slate-400">Kode referensi: {error.digest}</p>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            <RotateCcw className="size-4" />
            Muat Ulang Halaman
          </button>
          <Link href="/" className="btn-secondary">
            <Home className="size-4" />
            Ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
