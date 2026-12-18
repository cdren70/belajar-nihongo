"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getVerifiedUser } from "@/lib/auth";
import {
  assertSameOrigin,
  getCanonicalSiteUrl,
  safeRedirectPath,
} from "@/lib/security/origin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  ChangePasswordSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  SignInSchema,
  SignUpSchema,
  UpdateProfileSchema,
} from "@/lib/security/schemas";

export type AuthFormState = {
  error?: string;
  success?: string;
  fields?: { email?: string; fullName?: string };
};

const NOT_CONFIGURED =
  "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di file .env.local.";

const ORIGIN_DENIED = "Permintaan ditolak karena asal permintaan (Origin) tidak valid.";

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email atau kata sandi salah.";
  if (m.includes("email not confirmed"))
    return "Email belum dikonfirmasi. Silakan cek kotak masuk email Anda.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Jika email ini belum terdaftar, tautan aktivasi akan dikirimkan.";
  if (m.includes("same password") || m.includes("different from the old password"))
    return "Kata sandi baru harus berbeda dari kata sandi sebelumnya.";
  if (m.includes("rate limit") || m.includes("over_email_send_rate_limit"))
    return "Terlalu banyak permintaan ke server autentikasi. Silakan tunggu beberapa menit.";
  if (m.includes("password"))
    return "Kata sandi tidak memenuhi standar keamanan server.";
  return "Terjadi kesalahan saat memproses permintaan Anda. Silakan coba lagi.";
}

export async function signIn(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!(await assertSameOrigin())) return { error: ORIGIN_DENIED };

  const rawEmail = String(formData.get("email") ?? "").trim();
  const fields = { email: rawEmail.slice(0, 254) };

  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED, fields };

  const parsed = SignInSchema.safeParse({
    email: rawEmail,
    password: String(formData.get("password") ?? ""),
    honeypot: String(formData.get("website") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Input tidak valid.",
      fields,
    };
  }

  const [ipBurst, accountLimit] = await Promise.all([
    checkRateLimit({
      bucket: "auth:signin:ip",
      limit: 20,
      windowMs: 10 * 60 * 1000,
    }),
    checkRateLimit({
      bucket: "auth:signin:acct",
      identifier: parsed.data.email,
      limit: 7,
      windowMs: 10 * 60 * 1000,
    }),
  ]);

  if (!ipBurst.allowed) return { error: ipBurst.message, fields };
  if (!accountLimit.allowed) return { error: accountLimit.message, fields };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: translateAuthError(error.message), fields };
  }

  redirect(safeRedirectPath(formData.get("next"), "/dashboard"));
}

export async function signUp(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!(await assertSameOrigin())) return { error: ORIGIN_DENIED };

  const rawName = String(formData.get("fullName") ?? "").trim();
  const rawEmail = String(formData.get("email") ?? "").trim();
  const fields = {
    fullName: rawName.slice(0, 80),
    email: rawEmail.slice(0, 254),
  };

  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED, fields };

  const parsed = SignUpSchema.safeParse({
    fullName: rawName,
    email: rawEmail,
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
    honeypot: String(formData.get("website") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Data pendaftaran belum valid.",
      fields,
    };
  }

  const rate = await checkRateLimit({
    bucket: "auth:signup",
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message, fields };

  // Gunakan canonical URL terverifikasi, BUKAN header Origin dari request
  const siteUrl = getCanonicalSiteUrl();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  });

  if (error) {
    return { error: translateAuthError(error.message), fields };
  }

  if (data.session) redirect("/dashboard");

  return {
    success: `Pendaftaran berhasil! Kami telah mengirim tautan aktivasi ke ${parsed.data.email}. Silakan periksa kotak masuk (atau folder Spam) Anda.`,
  };
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!(await assertSameOrigin())) return { error: ORIGIN_DENIED };

  const rawEmail = String(formData.get("email") ?? "").trim();
  const fields = { email: rawEmail.slice(0, 254) };

  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED, fields };

  const parsed = ForgotPasswordSchema.safeParse({
    email: rawEmail,
    honeypot: String(formData.get("website") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Format email tidak valid.",
      fields,
    };
  }

  const rate = await checkRateLimit({
    bucket: "auth:reset",
    identifier: parsed.data.email,
    limit: 4,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message, fields };

  const siteUrl = getCanonicalSiteUrl();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/callback?next=/atur-ulang-sandi`,
  });

  // Anti-user-enumeration: selalu tampilkan pesan netral yang sama baik email terdaftar maupun tidak.
  return {
    success:
      "Jika alamat email tersebut terdaftar di sistem kami, tautan untuk mengatur ulang kata sandi telah dikirimkan. Tautan berlaku terbatas demi keamanan akun Anda.",
  };
}

export async function resetPasswordWithSession(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!(await assertSameOrigin())) return { error: ORIGIN_DENIED };
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

  const user = await getVerifiedUser();
  if (!user) {
    return {
      error: "Sesi pemulihan tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.",
    };
  }

  const rate = await checkRateLimit({
    bucket: "auth:reset-confirm",
    identifier: user.id,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const parsed = ResetPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Kata sandi belum valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) return { error: translateAuthError(error.message) };

  // Putus sesi di perangkat lain setelah reset kata sandi demi keamanan
  await supabase.auth.signOut({ scope: "others" });

  return {
    success: "Kata sandi Anda berhasil diperbarui dan sesi di perangkat lain telah dicabut.",
  };
}

export async function changeAccountPassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!(await assertSameOrigin())) return { error: ORIGIN_DENIED };
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

  const user = await getVerifiedUser();
  if (!user || !user.email) redirect("/masuk");

  const rate = await checkRateLimit({
    bucket: "auth:change-pw",
    identifier: user.id,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const parsed = ChangePasswordSchema.safeParse({
    currentPassword: String(formData.get("currentPassword") ?? ""),
    newPassword: String(formData.get("newPassword") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Input kata sandi belum valid." };
  }

  const supabase = await createClient();

  // Re-autentikasi wajib: pastikan pemegang sesi benar-benar mengetahui kata sandi saat ini
  const { error: verifyErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyErr) {
    return { error: "Kata sandi saat ini tidak sesuai." };
  }

  const { error: updateErr } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });
  if (updateErr) {
    return { error: translateAuthError(updateErr.message) };
  }

  await supabase.auth.signOut({ scope: "others" });

  return {
    success:
      "Kata sandi berhasil diperbarui. Demi keamanan, sesi aktif di perangkat lain telah dikeluarkan.",
  };
}

export async function updateAccountProfile(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!(await assertSameOrigin())) return { error: ORIGIN_DENIED };
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

  const user = await getVerifiedUser();
  if (!user) redirect("/masuk");

  const rate = await checkRateLimit({
    bucket: "profile:update",
    identifier: user.id,
    limit: 20,
    windowMs: 5 * 60 * 1000,
  });
  if (!rate.allowed) return { error: rate.message };

  const parsed = UpdateProfileSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    targetLevel: String(formData.get("targetLevel") ?? "N5"),
    showFurigana: formData.get("showFurigana") === "on",
    showRomaji: formData.get("showRomaji") === "on",
    jpFontScale: String(formData.get("jpFontScale") ?? "normal"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data profil tidak valid." };
  }

  const supabase = await createClient();

  const [{ error: dbErr }, { error: metaErr }] = await Promise.all([
    supabase.from("profiles").upsert(
      {
        id: user.id,
        full_name: parsed.data.fullName,
        target_level: parsed.data.targetLevel,
        show_furigana: parsed.data.showFurigana,
        show_romaji: parsed.data.showRomaji,
        jp_font_scale: parsed.data.jpFontScale,
      },
      { onConflict: "id" },
    ),
    supabase.auth.updateUser({
      data: { full_name: parsed.data.fullName },
    }),
  ]);

  if (dbErr || metaErr) {
    return {
      error:
        "Gagal menyimpan sebagian perubahan profil. Pastikan skema database terbaru (supabase/schema.sql) sudah dijalankan.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/pengaturan");

  return { success: "Profil dan preferensi belajar berhasil disimpan." };
}

export async function signOut() {
  if (!(await assertSameOrigin())) redirect("/");
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect("/");
}

export async function signOutOtherDevices(): Promise<AuthFormState> {
  if (!(await assertSameOrigin())) return { error: ORIGIN_DENIED };
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

  const user = await getVerifiedUser();
  if (!user) redirect("/masuk");

  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) return { error: "Gagal mencabut sesi perangkat lain. Silakan coba lagi." };

  return { success: "Semua sesi di perangkat/peramban lain telah berhasil dicabut." };
}

export async function signOutAllDevices() {
  if (!(await assertSameOrigin())) redirect("/");
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "global" });
  }
  redirect("/masuk?info=sesi-dicabut");
}
