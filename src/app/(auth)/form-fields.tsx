"use client";

import { useState, type ReactNode } from "react";
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, Info } from "lucide-react";
import { evaluatePasswordStrength } from "@/lib/security/password";

type PasswordFieldProps = {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  minLength?: number;
  hint?: string;
  showStrengthMeter?: boolean;
  labelAction?: ReactNode;
};

const SCORE_COLORS = [
  "bg-slate-200 dark:bg-slate-800",
  "bg-red-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-emerald-600",
];

export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  minLength,
  hint,
  showStrengthMeter = false,
  labelAction,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");

  const strength = showStrengthMeter ? evaluatePasswordStrength(value) : null;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={128}
          required
          value={showStrengthMeter ? value : undefined}
          onChange={showStrengthMeter ? (e) => setValue(e.target.value) : undefined}
          className="field-input pr-11"
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-slate-200"
          aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>

      {showStrengthMeter && strength && value.length > 0 && (
        <div className="mt-2.5 space-y-2" aria-live="polite">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Kekuatan kata sandi</span>
            <span
              className={`font-semibold ${
                strength.acceptable
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {strength.label}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((level) => (
              <div
                key={level}
                className={`h-1.5 rounded-full transition-colors ${
                  strength.score >= level
                    ? SCORE_COLORS[strength.score]
                    : "bg-slate-200 dark:bg-slate-800"
                }`}
              />
            ))}
          </div>
          <ul className="grid grid-cols-1 gap-1 pt-0.5 text-xs text-slate-500 sm:grid-cols-2 dark:text-slate-400">
            <RuleItem ok={strength.checks.minLength} text="Minimal 8 karakter" />
            <RuleItem ok={strength.checks.hasLower} text="Huruf kecil (a–z)" />
            <RuleItem
              ok={strength.checks.hasUpper || strength.checks.hasSymbol}
              text="Huruf besar / simbol"
            />
            <RuleItem ok={strength.checks.hasNumber} text="Angka (0–9)" />
          </ul>
        </div>
      )}

      {hint && (!showStrengthMeter || value.length === 0) && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}

function RuleItem({ ok, text }: { ok: boolean; text: string }) {
  return (
    <li
      className={`flex items-center gap-1.5 ${
        ok ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"
      }`}
    >
      <Check className={`size-3.5 shrink-0 ${ok ? "opacity-100" : "opacity-35"}`} />
      <span>{text}</span>
    </li>
  );
}

/** Field jebakan anti-bot yang tidak terlihat dan dilewati pembaca layar. */
export function HoneypotField() {
  return (
    <div className="sr-only" aria-hidden="true">
      <label htmlFor="website-hp">Jangan isi kolom ini</label>
      <input
        id="website-hp"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        defaultValue=""
        className="w-0 max-w-0"
      />
    </div>
  );
}

export function FormMessage({
  error,
  success,
  info,
}: {
  error?: string;
  success?: string;
  info?: string;
}) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
      >
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" />
        <span>{error}</span>
      </div>
    );
  }
  if (success) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200"
      >
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>{success}</span>
      </div>
    );
  }
  if (info) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-200"
      >
        <Info className="mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400" />
        <span>{info}</span>
      </div>
    );
  }
  return null;
}
