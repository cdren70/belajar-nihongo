"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const SUSPENSE_EVENT = "bn:suspense-loading";
let activeSuspenseCount = 0;

function emitSuspenseCount() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<number>(SUSPENSE_EVENT, { detail: activeSuspenseCount }),
    );
  }
}

/**
 * Penanda super ringan di dalam fallback `<Suspense>` / `loading.tsx`.
 * Memberi tahu `NavigationProgress` bahwa data server/Supabase masih sedang streaming,
 * sehingga bilah progres tetap aktif sampai konten asli benar-benar tampil.
 */
export function RouteLoadingSignal() {
  useEffect(() => {
    activeSuspenseCount += 1;
    emitSuspenseCount();
    return () => {
      activeSuspenseCount = Math.max(0, activeSuspenseCount - 1);
      emitSuspenseCount();
    };
  }, []);

  return null;
}

/**
 * Bilah progres navigasi modern (3px) di bagian paling atas layar.
 * - Langsung aktif (0ms) saat klik tautan internal agar tetap terlihat meski Next.js
 *   Partial Prefetching mengganti URL secara instan.
 * - Tersinkronisasi langsung dengan `<Suspense>` streaming via `RouteLoadingSignal`.
 * - Memakai CSS `transform: scaleX(...)` (GPU compositor) — 0% beban ke LCP/CLS.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const navActiveRef = useRef(false);
  const suspenseCountRef = useRef(0);
  const trickleRef = useRef<number | null>(null);
  const finishRef = useRef<number | null>(null);
  const minSweepRef = useRef<number | null>(null);
  const failsafeRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (trickleRef.current !== null) {
      window.clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (finishRef.current !== null) {
      window.clearTimeout(finishRef.current);
      finishRef.current = null;
    }
    if (minSweepRef.current !== null) {
      window.clearTimeout(minSweepRef.current);
      minSweepRef.current = null;
    }
    if (failsafeRef.current !== null) {
      window.clearTimeout(failsafeRef.current);
      failsafeRef.current = null;
    }
  }, []);

  const beginProgress = useCallback(() => {
    if (finishRef.current !== null) {
      window.clearTimeout(finishRef.current);
      finishRef.current = null;
    }
    if (minSweepRef.current !== null) {
      window.clearTimeout(minSweepRef.current);
      minSweepRef.current = null;
    }

    setVisible(true);
    setProgress((prev) => (prev > 18 && prev < 92 ? prev : 26));

    if (trickleRef.current === null) {
      trickleRef.current = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) return prev;
          const step = prev < 50 ? 10 : prev < 75 ? 5 : 2;
          return Math.min(90, prev + step);
        });
      }, 220);
    }

    if (failsafeRef.current !== null) {
      window.clearTimeout(failsafeRef.current);
    }
    failsafeRef.current = window.setTimeout(() => {
      clearTimers();
      navActiveRef.current = false;
      suspenseCountRef.current = 0;
      setVisible(false);
      setProgress(0);
    }, 10000);
  }, [clearTimers]);

  const completeProgress = useCallback(() => {
    if (trickleRef.current !== null) {
      window.clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (failsafeRef.current !== null) {
      window.clearTimeout(failsafeRef.current);
      failsafeRef.current = null;
    }

    // Pastikan bilah sempat meluncur halus ke 100% sebelum memudar
    minSweepRef.current = window.setTimeout(() => {
      setProgress(100);
      finishRef.current = window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 260);
    }, 90);
  }, []);

  // Sinkronkan saat rute berubah
  useEffect(() => {
    if (!navActiveRef.current) return;
    navActiveRef.current = false;

    // Tunggu satu frame agar RouteLoadingSignal di halaman tujuan sempat mount bila ada Suspense
    const raf = window.requestAnimationFrame(() => {
      if (suspenseCountRef.current === 0) {
        completeProgress();
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [routeKey, completeProgress]);

  // Dengarkan klik link internal & sinyal streaming Suspense
  useEffect(() => {
    const handleSuspense = (event: Event) => {
      const count = (event as CustomEvent<number>).detail ?? 0;
      suspenseCountRef.current = count;
      if (count > 0) {
        beginProgress();
      } else if (!navActiveRef.current) {
        completeProgress();
      }
    };

    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:")
      ) {
        return;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      const currentFull = `${window.location.pathname}${window.location.search}`;
      const nextFull = `${nextUrl.pathname}${nextUrl.search}`;
      if (currentFull === nextFull) return;

      navActiveRef.current = true;
      beginProgress();
    };

    // Sinkronkan bila sudah ada Suspense aktif saat komponen ini baru mount
    if (activeSuspenseCount > 0) {
      suspenseCountRef.current = activeSuspenseCount;
      const raf = window.requestAnimationFrame(() => beginProgress());
      window.addEventListener(SUSPENSE_EVENT, handleSuspense);
      document.addEventListener("click", handleClick, true);
      return () => {
        window.cancelAnimationFrame(raf);
        window.removeEventListener(SUSPENSE_EVENT, handleSuspense);
        document.removeEventListener("click", handleClick, true);
        clearTimers();
      };
    }

    window.addEventListener(SUSPENSE_EVENT, handleSuspense);
    document.addEventListener("click", handleClick, true);
    return () => {
      window.removeEventListener(SUSPENSE_EVENT, handleSuspense);
      document.removeEventListener("click", handleClick, true);
      clearTimers();
    };
  }, [beginProgress, completeProgress, clearTimers]);

  if (!visible && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] transition-opacity duration-200 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-brand-700 via-brand-400 to-warm-400 shadow-[0_0_10px_rgba(30,61,98,0.55)] transition-transform duration-200 ease-out dark:from-brand-400 dark:via-brand-300 dark:to-warm-300 dark:shadow-[0_0_10px_rgba(141,176,217,0.55)]"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}
