import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "./config";

/**
 * Semua materi bab (/bab/1..50), dashboard, pengaturan akun, dan atur ulang sandi
 * wajib login. Halaman /bab (peta kurikulum 50 bab) tetap publik sebagai katalog.
 */
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/bab/",
  "/kana",
  "/pengaturan",
  "/atur-ulang-sandi",
];

/** Halaman autentikasi yang otomatis dialihkan ke dashboard jika sudah login. */
const AUTH_PAGES = ["/masuk", "/daftar"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Memperbarui sesi Supabase pada setiap request dan menegakkan proteksi
 * rute dengan prinsip fail-closed.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname } = request.nextUrl;

  const redirectTo = (path: string, attachNext = false) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    if (attachNext) {
      url.searchParams.set("next", pathname);
    }
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  // Fail-closed: jika Supabase belum dikonfigurasi, jangan pernah izinkan akses ke rute terlindungi.
  if (!isSupabaseConfigured) {
    if (isProtectedPath(pathname)) {
      return redirectTo("/masuk", true);
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  // Jangan menaruh kode lain di antara createServerClient dan getClaims.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims?.sub);

  if (!isLoggedIn && isProtectedPath(pathname)) {
    return redirectTo("/masuk", true);
  }
  if (isLoggedIn && AUTH_PAGES.includes(pathname)) {
    return redirectTo("/dashboard");
  }

  return response;
}
