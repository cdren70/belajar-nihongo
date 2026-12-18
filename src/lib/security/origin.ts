import "server-only";
import { headers } from "next/headers";

const DISALLOWED_AUTH_REDIRECTS = new Set(["/masuk", "/daftar", "/lupa-sandi"]);

/**
 * Mengembalikan origin resmi aplikasi tanpa memercayai header `Origin` atau `Host`
 * dari request pengguna (mencegah serangan Host/Origin Header Injection pada tautan email).
 */
export function getCanonicalSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      const isLocal =
        parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      if (
        process.env.NODE_ENV === "production" &&
        !isLocal &&
        parsed.protocol !== "https:"
      ) {
        throw new Error("NEXT_PUBLIC_SITE_URL wajib menggunakan HTTPS di produksi.");
      }
      return parsed.origin;
    } catch {
      // Lanjut ke fallback aman di bawah
    }
  }

  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdUrl) {
    return `https://${vercelProdUrl.replace(/^https?:\/\//, "")}`;
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "")}`;
  }

  return "http://localhost:3000";
}

/**
 * Memastikan path redirect hanya mengarah ke path internal aplikasi yang aman
 * (menolak `//evil.com`, `/\evil.com`, karakter kontrol, dan skema URL eksternal).
 */
export function safeRedirectPath(
  raw: string | FormDataEntryValue | null | undefined,
  fallback = "/dashboard",
): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\u0000-\u001F\u007F\\]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const base = "http://internal.local";
    const parsed = new URL(trimmed, base);
    if (parsed.origin !== base) return fallback;
    if (DISALLOWED_AUTH_REDIRECTS.has(parsed.pathname)) return fallback;
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return fallback;
  }
}

/**
 * Pemeriksaan tambahan CSRF berbasis Origin untuk Server Actions sensitif.
 */
export async function assertSameOrigin(): Promise<boolean> {
  const hdrs = await headers();
  const origin = hdrs.get("origin");
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
  if (!origin || !host) {
    // Browser modern selalu mengirim Origin pada POST form/fetch.
    return process.env.NODE_ENV !== "production";
  }

  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}
