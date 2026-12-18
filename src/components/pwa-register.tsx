"use client";

import { useEffect } from "react";

/**
 * Mendaftarkan Service Worker PWA di lingkungan produksi (HTTPS / localhost)
 * agar aplikasi dapat di-install ke layar utama HP dan klip audio MP3 ter-cache lokal.
 */
export function PwaRegister() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          // Abaikan jika browser memblokir Service Worker (mis. mode privat ketat)
        });
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return null;
}
