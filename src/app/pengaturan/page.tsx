import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { requireVerifiedUser } from "@/lib/auth";
import { getUserProfile } from "@/lib/data/user-data";
import {
  PasswordSecurityForm,
  ProfileSettingsForm,
  SessionSecurityPanel,
} from "./settings-forms";

export const metadata: Metadata = { title: "Pengaturan & Keamanan Akun" };

export default function SettingsPage() {
  return (
    <div className="container-page max-w-4xl py-10 md:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="size-4" />
            Kembali ke Dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Pengaturan & Keamanan Akun
          </h1>
        </div>
        <span className="badge gap-1.5 bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800">
          <ShieldCheck className="size-3.5" />
          Keamanan Aktif
        </span>
      </div>

      <div className="mt-8 space-y-6">
        <Suspense
          fallback={
            <div className="space-y-6">
              <div className="h-80 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800/70" />
              <div className="h-72 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800/70" />
            </div>
          }
        >
          <SettingsSections />
        </Suspense>
      </div>
    </div>
  );
}

async function SettingsSections() {
  const user = await requireVerifiedUser();
  const profile = await getUserProfile(user.id, user.name);

  return (
    <>
      <ProfileSettingsForm profile={profile} email={user.email} />
      <PasswordSecurityForm />
      <SessionSecurityPanel />
    </>
  );
}
