/**
 * Modul evaluasi kekuatan kata sandi (dapat dipakai di Client untuk meteran
 * real-time maupun di Server untuk penegakan kebijakan keamanan).
 */

const WEAK_PASSWORDS = new Set([
  "password",
  "password123",
  "12345678",
  "123456789",
  "1234567890",
  "qwerty123",
  "qwertyuiop",
  "admin123",
  "indonesia",
  "indonesia123",
  "nihongo123",
  "belajar123",
  "iloveyou",
  "welcome123",
]);

export type PasswordRuleCheck = {
  minLength: boolean;
  maxLength: boolean;
  hasLower: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  notCommonOrRepeated: boolean;
};

export type PasswordStrength = {
  /** Skor 0 (sangat lemah) hingga 4 (sangat kuat) */
  score: 0 | 1 | 2 | 3 | 4;
  label: "Sangat lemah" | "Lemah" | "Cukup kuat" | "Kuat" | "Sangat kuat";
  /** Apakah memenuhi standar minimum pendaftaran/ubah sandi */
  acceptable: boolean;
  checks: PasswordRuleCheck;
  feedback?: string;
};

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const lower = password.toLowerCase();
  const isRepeated = password.length >= 4 && /^(.)\1+$/.test(password);
  const isCommon = WEAK_PASSWORDS.has(lower);

  const checks: PasswordRuleCheck = {
    minLength: password.length >= 8,
    maxLength: password.length <= 128,
    hasLower: /[a-z]/.test(password),
    hasUpper: /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
    notCommonOrRepeated: !isCommon && !isRepeated,
  };

  if (!password) {
    return {
      score: 0,
      label: "Sangat lemah",
      acceptable: false,
      checks,
    };
  }

  if (!checks.maxLength) {
    return {
      score: 0,
      label: "Sangat lemah",
      acceptable: false,
      checks,
      feedback: "Kata sandi maksimal 128 karakter.",
    };
  }

  if (!checks.notCommonOrRepeated) {
    return {
      score: 0,
      label: "Sangat lemah",
      acceptable: false,
      checks,
      feedback: "Kata sandi terlalu umum atau mudah ditebak.",
    };
  }

  const varietyCount = [
    checks.hasLower,
    checks.hasUpper,
    checks.hasNumber,
    checks.hasSymbol,
  ].filter(Boolean).length;

  let rawScore = 0;
  if (checks.minLength) rawScore += 1;
  if (password.length >= 12) rawScore += 1;
  if (varietyCount >= 2 && checks.minLength) rawScore += 1;
  if (varietyCount >= 3 && password.length >= 10) rawScore += 1;

  const score = Math.min(4, Math.max(0, rawScore)) as 0 | 1 | 2 | 3 | 4;

  const labels: Record<0 | 1 | 2 | 3 | 4, PasswordStrength["label"]> = {
    0: "Sangat lemah",
    1: "Lemah",
    2: "Cukup kuat",
    3: "Kuat",
    4: "Sangat kuat",
  };

  const acceptable =
    checks.minLength &&
    checks.maxLength &&
    checks.notCommonOrRepeated &&
    checks.hasLower &&
    (checks.hasUpper || checks.hasSymbol) &&
    checks.hasNumber;

  let feedback: string | undefined;
  if (!checks.minLength) {
    feedback = "Gunakan minimal 8 karakter.";
  } else if (!checks.hasLower || !(checks.hasUpper || checks.hasSymbol) || !checks.hasNumber) {
    feedback = "Kombinasikan huruf kecil, huruf besar/simbol, dan angka.";
  }

  return {
    score,
    label: labels[score],
    acceptable,
    checks,
    feedback,
  };
}
