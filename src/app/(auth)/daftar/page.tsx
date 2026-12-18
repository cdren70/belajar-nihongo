import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Daftar" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        Buat akun belajar gratis
      </h1>
      <p className="mt-1.5 mb-7 text-sm text-slate-600 dark:text-slate-400">
        Buka akses 50 bab kurikulum JLPT N5–N4 dan simpan progres Anda secara aman di semua
        perangkat.
      </p>
      <RegisterForm />
    </>
  );
}
