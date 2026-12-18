"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Home, Languages, LayoutDashboard, LogIn } from "lucide-react";

export function MobileBottomNav({ isLoggedIn }: { isLoggedIn: boolean }) {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "Beranda", icon: Home, exact: true },
    { href: "/bab", label: "Kurikulum", icon: BookOpen, exact: false },
    { href: "/kana", label: "Kana", icon: Languages, exact: false },
    isLoggedIn
      ? { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: false }
      : { href: "/masuk", label: "Masuk", icon: LogIn, exact: false },
  ];

  return (
    <nav
      aria-label="Navigasi bawah seluler"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-300/85 bg-[#f1efe9]/96 backdrop-blur-md lg:hidden dark:border-slate-800/90 dark:bg-[#0b1019]/95"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4 items-center px-2">
        {items.map(({ href, label, icon: Icon, exact }) => {
          const active = exact
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-colors ${
                active
                  ? "text-brand-700 dark:text-brand-300"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? "bg-brand-100/90 dark:bg-brand-900/80" : "bg-transparent"
                }`}
              >
                <Icon className="size-[18px]" />
              </span>
              <span className="leading-none">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
