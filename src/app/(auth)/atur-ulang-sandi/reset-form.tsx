"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPasswordWithSession, type AuthFormState } from "@/app/auth/actions";
import { FormMessage, PasswordField } from "../form-fields";

const initialState: AuthFormState = {};

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPasswordWithSession, initialState);

  if (state.success) {
    return (
      <div className="space-y-5">
        <FormMessage success={state.success} />
        <Link href="/dashboard" className="btn-primary w-full py-3">
          Lanjut ke Dashboard
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <FormMessage error={state.error} />

      <PasswordField
        id="password"
        name="password"
        label="Kata sandi baru"
        autoComplete="new-password"
        minLength={8}
        showStrengthMeter
        hint="Minimal 8 karakter dengan kombinasi huruf besar/simbol dan angka."
      />

      <PasswordField
        id="confirmPassword"
        name="confirmPassword"
        label="Ulangi kata sandi baru"
        autoComplete="new-password"
        minLength={8}
      />

      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending ? "Menyimpan…" : "Simpan Kata Sandi Baru"}
      </button>
    </form>
  );
}
