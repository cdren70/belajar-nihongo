import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-form";

export const metadata: Metadata = { title: "Lupa Kata Sandi" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        Pulihkan kata sandi
      </h1>
      <p className="mt-1.5 mb-7 text-sm text-slate-600 dark:text-slate-400">
        Masukkan email yang terdaftar. Kami akan mengirimkan tautan aman sekali pakai untuk mengatur
        ulang kata sandi Anda.
      </p>
      <ForgotPasswordForm />
    </>
  );
}
