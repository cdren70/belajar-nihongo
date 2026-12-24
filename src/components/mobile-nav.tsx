"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookMarked,
  BookOpen,
  Home,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { signOut } from "@/app/auth/actions";

type MobileNavProps = {
  isLoggedIn: boolean;
  userName?: string;
  userEmail?: string;
};

export function MobileNav({ isLoggedIn, userName, userEmail }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const links = [
    { href: "/", label: "Beranda", icon: Home },
    { href: "/bab", label: "Kurikulum 50 Bab", icon: BookOpen },
    { href: "/kana", label: "Dojo Huruf Kana (あ/ア)", icon: Languages },
    { href: "/referensi", label: "Buku Saku Referensi N5", icon: BookMarked },
    ...(isLoggedIn
      ? [
          { href: "/dashboard", label: "Dashboard Progres", icon: LayoutDashboard },
          { href: "/pengaturan", label: "Pengaturan & Keamanan", icon: Settings },
        ]
      : []),
  ];

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
        className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-stone-200 bg-white text-slate-700 hover:bg-warm-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
      >
        {open ? <X className="size-4" /> : <Menu className="size-4" />}
      </button>

      {open && (
        <>
          {/* Latar klik-luar untuk menutup menu di HP & tablet */}
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 top-16 z-40 bg-slate-950/40 backdrop-blur-xs"
          />

          <div className="fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-stone-300 bg-[#f1efe9] px-4 py-4 shadow-xl dark:border-slate-800 dark:bg-[#0b1019]">
            <div className="mx-auto max-w-lg">
              {isLoggedIn && userName && (
                <div className="mb-3 flex items-center gap-3 rounded-xl border border-stone-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111824]">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                    {userName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {userName}
                    </p>
                    {userEmail && (
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {userEmail}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <nav className="space-y-1" aria-label="Navigasi seluler dan tablet">
                {links.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href || (href !== "/" && pathname.startsWith(href));
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                        active
                          ? "bg-brand-700 text-white dark:bg-brand-300 dark:text-slate-950"
                          : "text-slate-700 hover:bg-stone-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                      }`}
                    >
                      <Icon className="size-4 shrink-0" />
                      {label}
                    </Link>
                  );
                })}
              </nav>

              {isLoggedIn ? (
                <div className="mt-4 border-t border-stone-200/80 pt-3 dark:border-slate-800">
                  <form action={signOut}>
                    <button
                      type="submit"
                      className="btn-secondary w-full justify-center text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <LogOut className="size-4" />
                      Keluar dari Akun
                    </button>
                  </form>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-stone-200/80 pt-4 dark:border-slate-800">
                  <Link
                    href="/masuk"
                    onClick={() => setOpen(false)}
                    className="btn-secondary justify-center"
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/daftar"
                    onClick={() => setOpen(false)}
                    className="btn-primary justify-center"
                  >
                    Daftar Gratis
                  </Link>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
