"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutDashboard, LogOut, Settings } from "lucide-react";
import { signOut } from "@/app/auth/actions";

type UserMenuProps = {
  name: string;
  email: string;
};

export function UserMenu({ name, email }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const initial = name.charAt(0).toUpperCase();
  const firstName = name.split(/\s+/)[0] || name;

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative hidden lg:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-stone-200 bg-white pr-2.5 pl-1.5 text-sm font-semibold text-slate-700 transition-colors hover:border-stone-300 hover:bg-warm-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
      >
        <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-xs font-bold text-white dark:bg-brand-300 dark:text-slate-950">
          {initial}
        </span>
        <span className="max-w-24 truncate">{firstName}</span>
        <ChevronDown
          className={`size-3.5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 origin-top-right overflow-hidden rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-[#111824]"
        >
          <div className="border-b border-stone-100 px-3 py-2.5 dark:border-slate-800">
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{name}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{email}</p>
          </div>

          <div className="py-1">
            <Link
              href="/dashboard"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-warm-50 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <LayoutDashboard className="size-4 text-brand-600 dark:text-brand-300" />
              Dashboard Belajar
            </Link>
            <Link
              href="/pengaturan"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-warm-50 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Settings className="size-4 text-slate-500 dark:text-slate-400" />
              Pengaturan &amp; Keamanan
            </Link>
          </div>

          <div className="border-t border-stone-100 pt-1 dark:border-slate-800">
            <form action={signOut}>
              <button
                type="submit"
                role="menuitem"
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/50 dark:hover:text-red-300"
              >
                <LogOut className="size-4" />
                Keluar dari Akun
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
