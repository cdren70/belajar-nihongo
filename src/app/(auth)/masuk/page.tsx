import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        Selamat datang kembali
      </h1>
      <p className="mt-1.5 mb-7 text-sm text-slate-600 dark:text-slate-400">
        Masuk untuk mengakses seluruh materi bab, kuis interaktif, dan progres belajar Anda.
      </p>
      <Suspense
        fallback={<div className="h-72 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />}
      >
        <LoginForm />
      </Suspense>
    </>
  );
}
