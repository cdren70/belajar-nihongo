"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, type AuthFormState } from "@/app/auth/actions";
import { FormMessage, HoneypotField, PasswordField } from "../form-fields";

const initialState: AuthFormState = {};

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/dashboard";
  const callbackError =
    searchParams.get("error") === "konfirmasi"
      ? "Tautan verifikasi tidak valid atau sudah kedaluwarsa. Silakan masuk atau minta tautan baru."
      : undefined;
  const sessionInfo =
    searchParams.get("info") === "sesi-dicabut"
      ? "Seluruh sesi aktif Anda telah dikeluarkan dari semua perangkat. Silakan masuk kembali."
      : undefined;

  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <HoneypotField />
      <FormMessage error={state.error ?? callbackError} info={sessionInfo} />

      <div>
        <label htmlFor="email" className="field-label">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          defaultValue={state.fields?.email}
          placeholder="nama@email.com"
          className="field-input"
        />
      </div>

      <PasswordField
        id="password"
        name="password"
        label="Kata sandi"
        autoComplete="current-password"
        labelAction={
          <Link
            href="/lupa-sandi"
            className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
          >
            Lupa kata sandi?
          </Link>
        }
      />

      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending ? "Memverifikasi…" : "Masuk ke Akun"}
      </button>

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Belum punya akun?{" "}
        <Link
          href="/daftar"
          className="font-semibold text-slate-900 underline-offset-4 hover:underline dark:text-white"
        >
          Daftar gratis
        </Link>
      </p>
    </form>
  );
}
