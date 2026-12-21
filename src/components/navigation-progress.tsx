"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Bilah progres navigasi super tipis (2.5px) di bagian paling atas layar.
 * - Menggunakan CSS transform (GPU compositor) — 0% beban ke LCP/INP/CLS.
 * - Penundaan 70ms mencegah kilatan pada navigasi yang sudah instan di cache.
 * - Otomatis selesai & menghilang saat rute tujuan aktif.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const activeRef = useRef(false);
  const startDelayRef = useRef<number | null>(null);
  const trickleRef = useRef<number | null>(null);
  const finishRef = useRef<number | null>(null);
  const failsafeRef = useRef<number | null>(null);

  const clearAllTimers = () => {
    if (startDelayRef.current !== null) {
      window.clearTimeout(startDelayRef.current);
      startDelayRef.current = null;
    }
    if (trickleRef.current !== null) {
      window.clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (finishRef.current !== null) {
      window.clearTimeout(finishRef.current);
      finishRef.current = null;
    }
    if (failsafeRef.current !== null) {
      window.clearTimeout(failsafeRef.current);
      failsafeRef.current = null;
    }
  };

  // Selesaikan bar segera setelah rute berubah
  useEffect(() => {
    if (!activeRef.current) return;
    clearAllTimers();
    activeRef.current = false;

    const raf = window.requestAnimationFrame(() => {
      setProgress(100);
      finishRef.current = window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 220);
    });

    return () => window.cancelAnimationFrame(raf);
  }, [routeKey]);

  // Dengarkan klik link internal untuk memulai animasi
  useEffect(() => {
    const startBar = () => {
      clearAllTimers();
      activeRef.current = true;

      startDelayRef.current = window.setTimeout(() => {
        if (!activeRef.current) return;
        setVisible(true);
        setProgress(22);

        trickleRef.current = window.setInterval(() => {
          setProgress((prev) => {
            if (prev >= 90) return prev;
            const step = prev < 50 ? 11 : prev < 75 ? 5 : 2;
            return Math.min(90, prev + step);
          });
        }, 260);

        // Failsafe: pastikan bar tidak pernah tersangkut bila navigasi dibatalkan
        failsafeRef.current = window.setTimeout(() => {
          clearAllTimers();
          activeRef.current = false;
          setVisible(false);
          setProgress(0);
        }, 8000);
      }, 70);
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
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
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

      startBar();
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      clearAllTimers();
    };
  }, []);

  if (!visible && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2.5px] transition-opacity duration-200 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-brand-600 via-brand-400 to-warm-400 shadow-[0_0_8px_rgba(30,61,98,0.45)] transition-transform duration-200 ease-out dark:from-brand-400 dark:via-brand-300 dark:to-warm-300"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}
