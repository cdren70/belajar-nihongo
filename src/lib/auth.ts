import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  /** Hanya bernilai true di server bila email terverifikasi & terdaftar di ADMIN_EMAILS */
  isAdmin: boolean;
};

function getConfiguredAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? "";
  const emails = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes("@"));
  return new Set(emails);
}

function isEmailListedAsAdmin(email: string): boolean {
  if (!email) return false;
  return getConfiguredAdminEmails().has(email.trim().toLowerCase());
}

/**
 * Mengambil pengguna yang sedang login dari klaim JWT terverifikasi,
 * atau null jika belum login. Dibungkus `React.cache()` agar seluruh komponen
 * dalam satu request (Header, BottomNav, ProfileSync, dan halaman) hanya
 * memverifikasi sesi SATU KALI tanpa round-trip duplikat.
 * Khusus kandidat admin, server memverifikasi langsung via `auth.getUser()`
 * dan mewajibkan `email_confirmed_at` sudah terisi.
 */
export const getOptionalUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isSupabaseConfigured) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error) return null;

  const claims = data?.claims;
  if (!claims?.sub) return null;

  const email = typeof claims.email === "string" ? claims.email : "";
  const meta = (claims.user_metadata ?? {}) as { full_name?: string };
  let isAdmin = false;

  if (isEmailListedAsAdmin(email)) {
    const { data: verifiedData, error: verifiedErr } = await supabase.auth.getUser();
    if (
      !verifiedErr &&
      verifiedData.user &&
      verifiedData.user.id === claims.sub &&
      Boolean(verifiedData.user.email_confirmed_at) &&
      isEmailListedAsAdmin(verifiedData.user.email ?? "")
    ) {
      isAdmin = true;
    }
  }

  return {
    id: claims.sub,
    email,
    name: meta.full_name?.trim() || email.split("@")[0] || "Pelajar",
    isAdmin,
  };
});

/** Mengalihkan ke /masuk jika belum login (fail-closed). */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getOptionalUser();
  if (!user) redirect("/masuk");
  return user;
}

/**
 * Verifikasi ketat langsung ke server Supabase Auth (`auth.getUser()`).
 * Wajib digunakan pada aksi sensitif (ubah sandi, ubah profil, hapus sesi, simpan skor kuis)
 * agar token yang baru saja dicabut/dibanned langsung ditolak.
 * Dibungkus `React.cache()` untuk deduplikasi dalam satu request.
 */
export const getVerifiedUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isSupabaseConfigured) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const email = data.user.email ?? "";
  const meta = (data.user.user_metadata ?? {}) as { full_name?: string };
  const isAdmin =
    Boolean(data.user.email_confirmed_at) && isEmailListedAsAdmin(email);

  return {
    id: data.user.id,
    email,
    name: meta.full_name?.trim() || email.split("@")[0] || "Pelajar",
    isAdmin,
  };
});

export async function requireVerifiedUser(): Promise<CurrentUser> {
  const user = await getVerifiedUser();
  if (!user) redirect("/masuk");
  return user;
}
