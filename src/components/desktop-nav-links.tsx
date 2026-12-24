"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", exact: true },
  { href: "/bab", label: "Kurikulum", exact: false },
  { href: "/kana", label: "Kana", jpBadge: "あ", exact: false },
  { href: "/referensi", label: "Buku Saku", jpBadge: "辞", exact: false },
  { href: "/dashboard", label: "Dashboard", exact: false },
];

export function DesktopNavLinks() {
  const pathname = usePathname();

  return (
    <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
      {NAV_ITEMS.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
              active
                ? "bg-brand-50 text-brand-800 dark:bg-brand-900/70 dark:text-brand-100"
                : "text-slate-600 hover:bg-stone-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
            }`}
          >
            {item.jpBadge && (
              <span className="jp flex size-5 shrink-0 items-center justify-center rounded-md bg-brand-100/80 text-[11px] font-bold text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                {item.jpBadge}
              </span>
            )}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
