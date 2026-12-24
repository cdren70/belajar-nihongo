import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "./logo";
import { UserNav } from "./user-nav";
import { DesktopNavLinks } from "./desktop-nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-300/80 bg-[#f1efe9]/94 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0b1019]/92">
      <div className="container-page relative flex h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-4 xl:gap-6">
          <Logo />
          <Suspense
            fallback={
              <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
                <Link href="/" className="btn-ghost whitespace-nowrap px-3 py-2">
                  Beranda
                </Link>
                <Link href="/bab" className="btn-ghost whitespace-nowrap px-3 py-2">
                  Kurikulum
                </Link>
                <Link href="/kana" className="btn-ghost whitespace-nowrap px-3 py-2">
                  Kana
                </Link>
                <Link href="/referensi" className="btn-ghost whitespace-nowrap px-3 py-2">
                  Buku Saku
                </Link>
                <Link href="/dashboard" className="btn-ghost whitespace-nowrap px-3 py-2">
                  Dashboard
                </Link>
              </nav>
            }
          >
            <DesktopNavLinks />
          </Suspense>
        </div>
        <Suspense
          fallback={
            <div className="h-9 w-28 shrink-0 animate-pulse rounded-xl bg-stone-200/70 dark:bg-slate-800" />
          }
        >
          <UserNav />
        </Suspense>
      </div>
    </header>
  );
}
