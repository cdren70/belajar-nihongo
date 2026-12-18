import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-start justify-center bg-slate-50/80 px-4 py-10 sm:py-16 dark:bg-slate-950">
      <div className="w-full max-w-md">
        {!isSupabaseConfigured && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <strong className="font-semibold">Mode pengembangan:</strong> Supabase belum
            dikonfigurasi. Salin <code className="font-mono text-xs">.env.example</code> menjadi{" "}
            <code className="font-mono text-xs">.env.local</code> lalu isi kuncinya.
          </div>
        )}
        <div className="card p-7 sm:p-8">{children}</div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Dilindungi enkripsi sesi, pembatasan percobaan, dan Row Level Security
        </p>
      </div>
    </div>
  );
}
