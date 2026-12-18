import type { Metadata } from "next";
import { Suspense } from "react";
import { requireVerifiedUser } from "@/lib/auth";
import { ResetPasswordForm } from "./reset-form";

export const metadata: Metadata = { title: "Atur Ulang Kata Sandi" };

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        Buat kata sandi baru
      </h1>
      <p className="mt-1.5 mb-7 text-sm text-slate-600 dark:text-slate-400">
        Gunakan kata sandi baru yang kuat dan belum pernah Anda gunakan di layanan lain.
      </p>
      <Suspense
        fallback={<div className="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />}
      >
        <VerifiedResetGate />
      </Suspense>
    </>
  );
}

async function VerifiedResetGate() {
  await requireVerifiedUser();
  return <ResetPasswordForm />;
}
