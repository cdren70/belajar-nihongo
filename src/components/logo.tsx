import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      className="group flex shrink-0 items-center gap-2.5"
      aria-label="Belajar Nihongo, beranda"
    >
      <span className="jp relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-lg font-bold text-white shadow-xs transition-transform group-hover:scale-105 dark:bg-brand-300 dark:text-slate-950">
        日
        <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-warm-400 ring-2 ring-[#f1efe9] dark:ring-[#0b1019]" />
      </span>
      <span className="leading-tight">
        <span className="block whitespace-nowrap text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
          Belajar Nihongo
        </span>
        <span className="block whitespace-nowrap text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
          JLPT N5–N4<span className="hidden sm:inline"> · 50 Bab</span>
        </span>
      </span>
    </Link>
  );
}
