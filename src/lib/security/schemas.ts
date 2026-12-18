import { z } from "zod";
import { evaluatePasswordStrength } from "./password";

/** Membersihkan karakter kontrol tak terlihat dari input teks. */
function cleanText(val: string): string {
  return val.replace(/[\u0000-\u001F\u007F]/g, "").trim();
}

export const EmailField = z
  .string()
  .transform((v) => cleanText(v).toLowerCase())
  .pipe(
    z
      .string()
      .min(5, "Format email tidak valid.")
      .max(254, "Email terlalu panjang.")
      .email("Format email tidak valid."),
  );

export const FullNameField = z
  .string()
  .transform(cleanText)
  .pipe(
    z
      .string()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(80, "Nama lengkap maksimal 80 karakter.")
      .refine((v) => !/[<>]/.test(v), "Nama mengandung karakter yang tidak diizinkan."),
  );

export const StrongPasswordField = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .max(128, "Kata sandi maksimal 128 karakter.")
  .superRefine((val, ctx) => {
    const strength = evaluatePasswordStrength(val);
    if (!strength.acceptable) {
      ctx.addIssue({
        code: "custom",
        message:
          strength.feedback ??
          "Kata sandi belum cukup kuat. Kombinasikan huruf kecil, huruf besar/simbol, dan angka.",
      });
    }
  });

/** Honeypot anti-bot: harus selalu kosong untuk pengguna manusia. */
const HoneypotField = z
  .string()
  .optional()
  .default("")
  .refine((v) => v.length === 0, "Permintaan ditolak oleh sistem keamanan.");

export const SignInSchema = z.object({
  email: EmailField,
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .max(128, "Kata sandi tidak valid."),
  honeypot: HoneypotField,
});

export const SignUpSchema = z
  .object({
    fullName: FullNameField,
    email: EmailField,
    password: StrongPasswordField,
    confirmPassword: z.string().max(128, "Konfirmasi kata sandi tidak valid."),
    honeypot: HoneypotField,
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi kata sandi tidak cocok.",
  });

export const ForgotPasswordSchema = z.object({
  email: EmailField,
  honeypot: HoneypotField,
});

export const ResetPasswordSchema = z
  .object({
    password: StrongPasswordField,
    confirmPassword: z.string().max(128, "Konfirmasi kata sandi tidak valid."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi kata sandi tidak cocok.",
  });

export const ChangePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Kata sandi saat ini wajib diisi.")
      .max(128, "Kata sandi tidak valid."),
    newPassword: StrongPasswordField,
    confirmPassword: z.string().max(128, "Konfirmasi kata sandi tidak valid."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi kata sandi baru tidak cocok.",
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ["newPassword"],
    message: "Kata sandi baru harus berbeda dari kata sandi saat ini.",
  });

export const UpdateProfileSchema = z.object({
  fullName: FullNameField,
  targetLevel: z.enum(["N5", "N4"]),
  showFurigana: z.boolean(),
  showRomaji: z.boolean(),
  jpFontScale: z.enum(["normal", "large", "xlarge"]),
});

export const ChapterSectionSchema = z.enum([
  "kosakata",
  "pola",
  "contoh",
  "kaiwa",
  "kanji",
  "kuis",
]);

export const MarkSectionCompleteSchema = z.object({
  chapter: z.number().int().min(1).max(50),
  section: ChapterSectionSchema,
});

export const QuizAnswerItemSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("multiple_choice"),
    questionId: z.string().min(1).max(64),
    selectedIndex: z.number().int().min(0).max(10),
  }),
  z.object({
    type: z.literal("sentence_order"),
    questionId: z.string().min(1).max(64),
    orderedTokens: z.array(z.string().min(1).max(64)).min(1).max(20),
  }),
]);

export const SubmitQuizSchema = z.object({
  chapter: z.number().int().min(1).max(50),
  answers: z.array(QuizAnswerItemSchema).min(1).max(30),
});
