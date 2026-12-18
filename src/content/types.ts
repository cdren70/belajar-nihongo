import type { JpSegment } from "@/components/learning/japanese-text";
import type { Level } from "./chapters";

export type ChapterSectionId =
  | "kosakata"
  | "pola"
  | "contoh"
  | "kaiwa"
  | "kanji"
  | "kuis";

export type VocabItem = {
  id: string;
  kana: string;
  kanji?: string;
  romaji: string;
  arti: string;
  jenis: string;
  catatan?: string;
  /**
   * Posisi turunnya nada aksen Tokyo (高低アクセント):
   * 0 = Heiban (datar/naik tanpa turun), 1 = Atamadaka (turun setelah mora ke-1),
   * 2+ = Nakadaka/Odaka (turun setelah mora ke-N).
   */
  pitch?: number;
};

export type ExampleSentence = {
  id: string;
  segments: JpSegment[];
  plainJp: string;
  romaji: string;
  arti: string;
};

export type GrammarPattern = {
  id: string;
  pola: string;
  artiSingkat: string;
  penjelasan: string;
  catatan?: string;
  contoh: ExampleSentence[];
};

export type KaiwaLine = {
  id: string;
  speaker: string;
  peran?: string;
  side: "left" | "right";
  segments: JpSegment[];
  plainJp: string;
  romaji: string;
  arti: string;
};

export type KaiwaDialogue = {
  judul: string;
  konteks: string;
  baris: KaiwaLine[];
};

export type KanjiItem = {
  karakter: string;
  arti: string;
  onyomi: string[];
  kunyomi: string[];
  goresan: number;
  tips?: string;
  contohKata: {
    kata: string;
    baca: string;
    arti: string;
  }[];
};

export type ServerQuizQuestion =
  | {
      id: string;
      type: "multiple_choice";
      prompt: string;
      promptJp?: string;
      options: string[];
      /** Hanya disimpan di server, TIDAK dikirim ke browser sebelum kuis dinilai */
      correctIndex: number;
      pembahasan: string;
    }
  | {
      id: string;
      type: "sentence_order";
      prompt: string;
      /** Daftar potongan kata/partikel dalam urutan acak untuk disusun pengguna */
      tokens: string[];
      /** Urutan benar di server, TIDAK dikirim ke browser sebelum kuis dinilai */
      correctOrder: string[];
      pembahasan: string;
    };

export type PublicQuizOption = {
  /** Indeks asli di server agar opsi dapat diacak tanpa membocorkan kunci jawaban */
  origIndex: number;
  text: string;
};

export type PublicQuizQuestion =
  | {
      id: string;
      type: "multiple_choice";
      prompt: string;
      promptJp?: string;
      options: PublicQuizOption[];
    }
  | {
      id: string;
      type: "sentence_order";
      prompt: string;
      tokens: string[];
    };

export type QuizQuestionResult = {
  questionId: string;
  correct: boolean;
  correctAnswerText: string;
  pembahasan: string;
};

export type UnitExamBreakdown = {
  unitId: number;
  judul: string;
  startBab: number;
  endBab: number;
  score: number;
  total: number;
  percent: number;
};

export type QuizGradingResponse = {
  error?: string;
  score?: number;
  total?: number;
  percent?: number;
  passed?: boolean;
  passingScorePercent?: number;
  minCorrectNeeded?: number;
  nextChapterUnlocked?: boolean;
  results?: QuizQuestionResult[];
  unitBreakdown?: UnitExamBreakdown[];
};

export type CheatSheetItem = {
  judul: string;
  rumus: string;
  tips: string;
};

export type ServerChapterContent = {
  bab: number;
  judul: string;
  level: Level;
  ringkasan: string;
  ringkasanCepat?: CheatSheetItem[];
  kosakata: VocabItem[];
  polaKalimat: GrammarPattern[];
  contohKalimat: ExampleSentence[];
  percakapan: KaiwaDialogue;
  kanji: KanjiItem[];
  kuis: ServerQuizQuestion[];
};

export type PublicChapterContent = Omit<ServerChapterContent, "kuis"> & {
  /** Jumlah total soal di bank soal bab ini (mis. 30 soal) */
  quizBankSize: number;
  /** 15 soal acak yang dipilih server untuk sesi kuis saat ini */
  kuis: PublicQuizQuestion[];
};
