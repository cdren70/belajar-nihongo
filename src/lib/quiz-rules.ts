/**
 * Aturan terpusat sistem Final Quiz, Mini-Tryout Unit, & Mode Ketat (Mastery Learning).
 * Ubah konstanta di sini bila di kemudian hari ingin menyesuaikan standar kelulusan.
 */
export const FINAL_QUIZ_QUESTION_COUNT = 15;
export const UNIT_TRYOUT_QUESTION_COUNT = 20;
export const N5_GRAND_EXAM_QUESTION_COUNT = 50;
export const N5_GRAND_EXAM_CHAPTER_MARKER = 25;
export const PASSING_SCORE_PERCENT = 90;

export function isN5GrandExamAttempt(chapter: number, total: number): boolean {
  return (
    chapter === N5_GRAND_EXAM_CHAPTER_MARKER &&
    total === N5_GRAND_EXAM_QUESTION_COUNT
  );
}

/**
 * Ujian Akbar JLPT N5 terbuka apabila peserta telah lulus seluruh 25 bab N5
 * (Bab 1–25) DAN seluruh 5 Mini-Tryout Checkpoint Unit (Unit 1–5).
 */
export function isN5GrandExamUnlocked(
  passedChapters: ReadonlySet<number>,
  passedUnits: ReadonlySet<number>,
): boolean {
  for (let b = 1; b <= 25; b++) {
    if (!passedChapters.has(b)) return false;
  }
  for (let u = 1; u <= 5; u++) {
    if (!passedUnits.has(u)) return false;
  }
  return true;
}

export function getN5GrandExamReadiness(
  passedChapters: ReadonlySet<number>,
  passedUnits: ReadonlySet<number>,
): {
  passedN5ChaptersCount: number;
  passedN5UnitsCount: number;
  nextActionHref: string;
  nextActionLabel: string;
  units: {
    unitId: number;
    startBab: number;
    endBab: number;
    passedChaptersCount: number;
    tryoutPassed: boolean;
  }[];
} {
  let passedN5ChaptersCount = 0;
  let passedN5UnitsCount = 0;
  let nextActionHref = "/bab/1";
  let nextActionLabel = "Lanjutkan Bab 1";
  let foundNext = false;

  const units = [];
  for (let u = 1; u <= 5; u++) {
    const startBab = (u - 1) * 5 + 1;
    const endBab = u * 5;
    let count = 0;
    for (let b = startBab; b <= endBab; b++) {
      if (passedChapters.has(b)) {
        count++;
        passedN5ChaptersCount++;
      } else if (!foundNext) {
        foundNext = true;
        nextActionHref = `/bab/${b}`;
        nextActionLabel = `Lanjutkan Bab ${b}`;
      }
    }
    const tryoutPassed = passedUnits.has(u);
    if (tryoutPassed) {
      passedN5UnitsCount++;
    } else if (!foundNext) {
      foundNext = true;
      nextActionHref = `/bab/tryout/${u}`;
      nextActionLabel = `Kerjakan Mini-Tryout Unit ${u}`;
    }

    units.push({
      unitId: u,
      startBab,
      endBab,
      passedChaptersCount: count,
      tryoutPassed,
    });
  }

  return {
    passedN5ChaptersCount,
    passedN5UnitsCount,
    nextActionHref,
    nextActionLabel,
    units,
  };
}

export function getMinCorrectToPass(totalQuestions: number): number {
  if (totalQuestions <= 0) return 0;
  return Math.ceil((totalQuestions * PASSING_SCORE_PERCENT) / 100);
}

export function isQuizPassing(score: number, totalQuestions: number): boolean {
  if (totalQuestions <= 0) return false;
  return score >= getMinCorrectToPass(totalQuestions);
}

export function getUnitIdForChapter(chapter: number): number {
  return Math.ceil(chapter / 5);
}

export function getUnitEndChapter(unitId: number): number {
  return unitId * 5;
}

/**
 * Mengembalikan nomor Unit yang Mini-Tryout-nya wajib lulus sebelum membuka `chapter`,
 * yaitu pada setiap bab awal Unit 2..10 (Bab 6, 11, 16, 21, 26, 31, 36, 41, 46).
 */
export function getRequiredUnitTryoutBeforeChapter(chapter: number): number | null {
  if (chapter > 1 && chapter % 5 === 1) {
    return (chapter - 1) / 5;
  }
  return null;
}

/**
 * Mini-Tryout Unit U terbuka HANYA apabila seluruh 5 bab dalam Unit U
 * telah lulus Final Quiz (>= 90%).
 */
export function isUnitTryoutUnlocked(
  unitId: number,
  passedChapters: ReadonlySet<number>,
): boolean {
  if (!Number.isInteger(unitId) || unitId < 1 || unitId > 10) return false;
  const startBab = (unitId - 1) * 5 + 1;
  const endBab = unitId * 5;
  for (let b = startBab; b <= endBab; b++) {
    if (!passedChapters.has(b)) return false;
  }
  return true;
}

export function getMissingChaptersForUnit(
  unitId: number,
  passedChapters: ReadonlySet<number>,
): number[] {
  const startBab = (unitId - 1) * 5 + 1;
  const endBab = unitId * 5;
  const missing: number[] = [];
  for (let b = startBab; b <= endBab; b++) {
    if (!passedChapters.has(b)) missing.push(b);
  }
  return missing;
}

export type ChapterLockReason =
  | { locked: false }
  | { locked: true; kind: "chapter"; requiredChapter: number }
  | { locked: true; kind: "unit_tryout"; requiredUnitId: number };

/**
 * Mode Ketat + Gerbang Checkpoint Unit:
 * - Bab 1 selalu terbuka.
 * - Bab N (N > 1) wajib lulus Final Quiz Bab N-1 (>= 90%).
 * - Khusus Bab awal Unit baru (Bab 6, 11, 16, ...), WAJIB pula lulus
 *   Mini-Tryout Unit sebelumnya (>= 90%, min. 18/20).
 */
export function getChapterLockReason(
  chapter: number,
  passedChapters: ReadonlySet<number>,
  passedUnits: ReadonlySet<number>,
): ChapterLockReason {
  if (chapter <= 1) return { locked: false };
  if (!passedChapters.has(chapter - 1)) {
    return { locked: true, kind: "chapter", requiredChapter: chapter - 1 };
  }
  const reqUnit = getRequiredUnitTryoutBeforeChapter(chapter);
  if (reqUnit !== null && !passedUnits.has(reqUnit)) {
    return { locked: true, kind: "unit_tryout", requiredUnitId: reqUnit };
  }
  return { locked: false };
}

export function isChapterUnlocked(
  chapter: number,
  passedChapters: ReadonlySet<number>,
  passedUnits: ReadonlySet<number> = new Set(),
): boolean {
  return !getChapterLockReason(chapter, passedChapters, passedUnits).locked;
}
