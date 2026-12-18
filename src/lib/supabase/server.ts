import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./config";

/**
 * Supabase client untuk Server Components, Server Actions, dan Route Handlers.
 *
 * `await io()` memastikan pada mode Next.js 16 Cache Components + Partial Prefetching,
 * inisialisasi `@supabase/auth-js` (yang membaca `Date.now()` / `crypto` secara sinkron
 * untuk memeriksa masa berlaku token) tidak dijalankan saat fase prerender static shell,
 * melainkan ditangguhkan secara bersih ke waktu request di balik batas `<Suspense>`.
 */
export async function createClient() {
  await io();
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Dipanggil dari Server Component (tidak dapat menulis cookie).
          // Aman diabaikan karena proxy.ts memperbarui sesi pada setiap request.
        }
      },
    },
  });
}
