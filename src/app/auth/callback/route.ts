import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeRedirectPath } from "@/lib/security/origin";

/**
 * Menukar kode PKCE atau token OTP dari email (aktivasi akun / pemulihan kata sandi)
 * menjadi sesi login dengan validasi redirect ketat.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const destination = safeRedirectPath(searchParams.get("next"), "/dashboard");

  if (isSupabaseConfigured) {
    const supabase = await createClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(destination, origin));
      }
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (!error) {
        const otpDest = type === "recovery" ? "/atur-ulang-sandi" : destination;
        return NextResponse.redirect(new URL(otpDest, origin));
      }
    }
  }

  return NextResponse.redirect(new URL("/masuk?error=konfirmasi", origin));
}
