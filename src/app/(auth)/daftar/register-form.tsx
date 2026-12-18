"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp, type AuthFormState } from "@/app/auth/actions";
import { FormMessage, HoneypotField, PasswordField } from "../form-fields";

const initialState: AuthFormState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(signUp, initialState);

  if (state.success) {
    return (
      <div className="space-y-5">
        <FormMessage success={state.success} />
        <Link href="/masuk" className="btn-secondary w-full py-3">
          Ke halaman masuk
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <HoneypotField />
      <FormMessage error={state.error} />

      <div>
        <label htmlFor="fullName" className="field-label">
          Nama lengkap
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          defaultValue={state.fields?.fullName}
          placeholder="Nama Anda"
          className="field-input"
        />
      </div>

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
        autoComplete="new-password"
        minLength={8}
        showStrengthMeter
        hint="Minimal 8 karakter dengan kombinasi huruf besar/simbol dan angka."
      />
      <PasswordField
        id="confirmPassword"
        name="confirmPassword"
        label="Ulangi kata sandi"
        autoComplete="new-password"
        minLength={8}
      />

      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending ? "Mendaftarkan…" : "Buat Akun"}
      </button>

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Sudah punya akun?{" "}
        <Link
          href="/masuk"
          className="font-semibold text-slate-900 underline-offset-4 hover:underline dark:text-white"
        >
          Masuk
        </Link>
      </p>
    </form>
  );
}
