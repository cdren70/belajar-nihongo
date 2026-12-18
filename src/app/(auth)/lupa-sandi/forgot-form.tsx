"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, type AuthFormState } from "@/app/auth/actions";
import { FormMessage, HoneypotField } from "../form-fields";

const initialState: AuthFormState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialState);

  if (state.success) {
    return (
      <div className="space-y-5">
        <FormMessage success={state.success} />
        <Link href="/masuk" className="btn-secondary w-full py-3">
          Kembali ke halaman masuk
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <HoneypotField />
      <FormMessage error={state.error} />

      <div>
        <label htmlFor="email" className="field-label">
          Email akun Anda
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

      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending ? "Mengirim tautan…" : "Kirim Tautan Pemulihan"}
      </button>

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Sudah ingat kata sandi Anda?{" "}
        <Link
          href="/masuk"
          className="font-semibold text-slate-900 underline-offset-4 hover:underline dark:text-white"
        >
          Kembali masuk
        </Link>
      </p>
    </form>
  );
}
