"use client";

import { useActionState, useState } from "react";
import { KeyRound, Laptop, LogOut, ShieldAlert, SlidersHorizontal } from "lucide-react";
import {
  changeAccountPassword,
  signOutAllDevices,
  signOutOtherDevices,
  updateAccountProfile,
  type AuthFormState,
} from "@/app/auth/actions";
import type { UserProfile } from "@/lib/data/user-data";
import { FormMessage, PasswordField } from "@/app/(auth)/form-fields";
import { useReadingPreferences } from "@/components/preferences-provider";

const initialState: AuthFormState = {};

export function ProfileSettingsForm({
  profile,
  email,
}: {
  profile: UserProfile;
  email: string;
}) {
  const { prefs, updatePrefs } = useReadingPreferences();
  const [state, formAction, pending] = useActionState(updateAccountProfile, initialState);
  const [furigana, setFurigana] = useState(profile.showFurigana);
  const [romaji, setRomaji] = useState(profile.showRomaji);
  const [fontScale, setFontScale] = useState<"normal" | "large" | "xlarge">(
    prefs.jpFontScale ?? profile.jpFontScale,
  );

  return (
    <section className="card p-6 sm:p-8" aria-labelledby="profil-heading">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-200">
          <SlidersHorizontal className="size-5" />
        </span>
        <div>
          <h2 id="profil-heading" className="text-lg font-bold text-slate-900 dark:text-white">
            Profil &amp; Preferensi Belajar
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Atur target ujian JLPT dan tampilan teks bahasa Jepang saat membuka materi.
          </p>
        </div>
      </div>

      {/* Menggunakan action={formAction} secara langsung sesuai aturan transition React 19 */}
      <form
        action={formAction}
        onSubmit={() => {
          updatePrefs({
            showFurigana: furigana,
            showRomaji: romaji,
            jpFontScale: fontScale,
          });
        }}
        className="mt-6 space-y-5"
      >
        <FormMessage error={state.error} success={state.success} />

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="fullName" className="field-label">
              Nama lengkap
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              required
              minLength={2}
              maxLength={80}
              defaultValue={profile.fullName}
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="accountEmail" className="field-label">
              Email terdaftar
            </label>
            <input
              id="accountEmail"
              type="email"
              value={email}
              disabled
              className="field-input cursor-not-allowed bg-stone-50 text-slate-500 dark:bg-slate-900 dark:text-slate-400"
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="targetLevel" className="field-label">
              Target ujian JLPT
            </label>
            <select
              id="targetLevel"
              name="targetLevel"
              defaultValue={profile.targetLevel}
              className="field-input"
            >
              <option value="N5">JLPT N5 (Dasar · Bab 1–25)</option>
              <option value="N4">JLPT N4 (Dasar Lanjutan · Bab 26–50)</option>
            </select>
          </div>

          <div>
            <label htmlFor="jpFontScale" className="field-label">
              Ukuran huruf Jepang
            </label>
            <select
              id="jpFontScale"
              name="jpFontScale"
              value={fontScale}
              onChange={(e) =>
                setFontScale(e.target.value as "normal" | "large" | "xlarge")
              }
              className="field-input"
            >
              <option value="normal">Normal (Standar)</option>
              <option value="large">Besar (Nyaman untuk Kanji)</option>
              <option value="xlarge">Sangat Besar (Fokus Goresan)</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 pt-1 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 p-4 transition-colors hover:bg-warm-50 dark:border-slate-800 dark:hover:bg-slate-800/50">
            <input
              type="checkbox"
              name="showFurigana"
              checked={furigana}
              onChange={(e) => setFurigana(e.target.checked)}
              className="mt-1 size-4 rounded border-stone-300 accent-brand-700 dark:accent-brand-300"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                Tampilkan Furigana
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Menampilkan cara baca kana kecil di atas huruf Kanji.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 p-4 transition-colors hover:bg-warm-50 dark:border-slate-800 dark:hover:bg-slate-800/50">
            <input
              type="checkbox"
              name="showRomaji"
              checked={romaji}
              onChange={(e) => setRomaji(e.target.checked)}
              className="mt-1 size-4 rounded border-stone-300 accent-brand-700 dark:accent-brand-300"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                Tampilkan Romaji
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Bantuan huruf Latin (disarankan dimatikan setelah hafal kana).
              </span>
            </span>
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? "Menyimpan…" : "Simpan Profil & Preferensi"}
          </button>
        </div>
      </form>
    </section>
  );
}

export function PasswordSecurityForm() {
  const [state, formAction, pending] = useActionState(changeAccountPassword, initialState);

  return (
    <section className="card p-6 sm:p-8" aria-labelledby="sandi-heading">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-200">
          <KeyRound className="size-5" />
        </span>
        <div>
          <h2 id="sandi-heading" className="text-lg font-bold text-slate-900 dark:text-white">
            Ubah Kata Sandi
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Wajib memverifikasi kata sandi saat ini. Mengubah kata sandi otomatis mencabut sesi di
            perangkat lain.
          </p>
        </div>
      </div>

      <form action={formAction} className="mt-6 max-w-lg space-y-5" noValidate>
        <FormMessage error={state.error} success={state.success} />

        <PasswordField
          id="currentPassword"
          name="currentPassword"
          label="Kata sandi saat ini"
          autoComplete="current-password"
        />

        <PasswordField
          id="newPassword"
          name="newPassword"
          label="Kata sandi baru"
          autoComplete="new-password"
          minLength={8}
          showStrengthMeter
        />

        <PasswordField
          id="confirmPassword"
          name="confirmPassword"
          label="Ulangi kata sandi baru"
          autoComplete="new-password"
          minLength={8}
        />

        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Memverifikasi & Memperbarui…" : "Perbarui Kata Sandi"}
        </button>
      </form>
    </section>
  );
}

export function SessionSecurityPanel() {
  const [otherState, otherAction, otherPending] = useActionState(
    signOutOtherDevices,
    initialState,
  );

  return (
    <section className="card p-6 sm:p-8" aria-labelledby="sesi-heading">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warm-100 text-warm-700 dark:bg-warm-950 dark:text-warm-300">
          <ShieldAlert className="size-5" />
        </span>
        <div>
          <h2 id="sesi-heading" className="text-lg font-bold text-slate-900 dark:text-white">
            Manajemen Sesi &amp; Perangkat
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Jika Anda pernah masuk dari komputer umum atau mencurigai akses tidak sah, segera cabut
            seluruh sesi aktif.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <FormMessage error={otherState.error} success={otherState.success} />

        <div className="flex flex-col justify-between gap-4 rounded-xl border border-stone-200 bg-warm-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <Laptop className="size-5 text-teal-600 dark:text-teal-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Perangkat ini sedang aktif
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Token sesi terenkripsi dalam cookie HTTP-only &amp; diperbarui otomatis
              </p>
            </div>
          </div>
          <span className="badge bg-teal-50 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
            Sesi Terverifikasi
          </span>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <form action={otherAction}>
            <button type="submit" disabled={otherPending} className="btn-secondary">
              {otherPending ? "Mencabut sesi…" : "Keluar dari Perangkat Lain"}
            </button>
          </form>

          <form action={signOutAllDevices}>
            <button
              type="submit"
              className="btn border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950"
            >
              <LogOut className="size-4" />
              Keluar dari Semua Perangkat
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
