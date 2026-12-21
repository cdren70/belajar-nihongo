export type KanjiStrokeEntry = {
  /** Path SVG (viewBox 0 0 109 109) urut sesuai aturan goresan resmi KanjiVG */
  paths: string[];
  /** Koordinat [x, y] nomor urutan goresan (opsional per goresan) */
  nums: ([number, number] | null)[];
};

export type Point2D = { x: number; y: number };

export type StrokeEvalReason =
  | "too_short"
  | "wrong_direction"
  | "wrong_start"
  | "off_path";

export type StrokeEvalResult = {
  ok: boolean;
  reason?: StrokeEvalReason;
};

let strokeCachePromise: Promise<Record<string, KanjiStrokeEntry>> | null = null;

/**
 * Lazy-load peta goresan 123 Kanji unik N5 sekali saja saat pengguna membuka latihan tulis.
 * Menjaga ukuran bundle awal halaman bab tetap 0 KB tambahan.
 */
export function loadKanjiStrokeMap(): Promise<Record<string, KanjiStrokeEntry>> {
  if (!strokeCachePromise) {
    strokeCachePromise = import("@/content/kanji-strokes.json").then(
      (mod) => mod.default as unknown as Record<string, KanjiStrokeEntry>
    );
  }
  return strokeCachePromise;
}

export async function getKanjiStrokes(char: string): Promise<KanjiStrokeEntry | null> {
  const map = await loadKanjiStrokeMap();
  return map[char] ?? null;
}

function dist(a: Point2D, b: Point2D): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function polylineLength(pts: Point2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist(pts[i - 1], pts[i]);
  }
  return len;
}

/**
 * Resample polyline menjadi N titik berjarak seragam sepanjang panjang kurva.
 */
function resamplePolyline(pts: Point2D[], count: number): Point2D[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: count }, () => ({ ...pts[0] }));

  const total = polylineLength(pts);
  if (total < 0.001) {
    return Array.from({ length: count }, () => ({ ...pts[0] }));
  }

  const out: Point2D[] = [{ ...pts[0] }];
  const step = total / (count - 1);
  let accum = 0;
  let segIdx = 0;

  for (let k = 1; k < count - 1; k++) {
    const targetDist = k * step;
    while (segIdx < pts.length - 1) {
      const segLen = dist(pts[segIdx], pts[segIdx + 1]);
      if (accum + segLen >= targetDist && segLen > 0) {
        const t = (targetDist - accum) / segLen;
        out.push({
          x: pts[segIdx].x + (pts[segIdx + 1].x - pts[segIdx].x) * t,
          y: pts[segIdx].y + (pts[segIdx + 1].y - pts[segIdx].y) * t,
        });
        break;
      }
      accum += segLen;
      segIdx++;
    }
    if (out.length <= k) {
      out.push({ ...pts[pts.length - 1] });
    }
  }
  out.push({ ...pts[pts.length - 1] });
  return out;
}

/**
 * Ambil sampel titik dari elemen SVGPathElement secara presisi menggunakan API browser.
 */
export function sampleSvgPath(pathEl: SVGPathElement, count = 24): {
  points: Point2D[];
  length: number;
} {
  const length = pathEl.getTotalLength();
  if (length <= 0) {
    return { points: [], length: 0 };
  }
  const points: Point2D[] = [];
  for (let i = 0; i < count; i++) {
    const pt = pathEl.getPointAtLength((length * i) / (count - 1));
    points.push({ x: pt.x, y: pt.y });
  }
  return { points, length };
}

function meanMinDistance(fromPts: Point2D[], toPts: Point2D[]): number {
  let sum = 0;
  for (const a of fromPts) {
    let best = Infinity;
    for (const b of toPts) {
      const d = dist(a, b);
      if (d < best) best = d;
    }
    sum += best;
  }
  return sum / fromPts.length;
}

/**
 * Evaluasi goresan pengguna terhadap path target KanjiVG (koordinat 0..109).
 * Dirancang tegas pada urutan & arah goresan, namun ramah untuk jari di layar HP.
 */
export function evaluateUserStroke(
  userPts: Point2D[],
  targetPathEl: SVGPathElement
): StrokeEvalResult {
  const SAMPLES = 24;
  const { points: targetPts, length: targetLen } = sampleSvgPath(targetPathEl, SAMPLES);
  if (targetPts.length === 0) return { ok: true };

  const userLen = polylineLength(userPts);
  const userStart = userPts[0];
  const userEnd = userPts[userPts.length - 1];
  const targetStart = targetPts[0];
  const targetEnd = targetPts[targetPts.length - 1];

  // Kasus khusus: goresan titik pendek (ten / 丶) dengan panjang < 15 unit
  if (targetLen < 15) {
    if (userLen < 1.5) return { ok: false, reason: "too_short" };
    const targetMid = targetPts[Math.floor(SAMPLES / 2)];
    const userMid = userPts[Math.floor(userPts.length / 2)];
    const midDist = dist(userMid, targetMid);
    const startDist = dist(userStart, targetStart);
    if (midDist <= 22 && startDist <= 25 && userLen <= 45) {
      return { ok: true };
    }
    if (startDist > 25) return { ok: false, reason: "wrong_start" };
    return { ok: false, reason: "off_path" };
  }

  // Goresan normal / bersudut / melengkung
  if (userLen < Math.max(5, targetLen * 0.32)) {
    return { ok: false, reason: "too_short" };
  }

  const userSampled = resamplePolyline(userPts, SAMPLES);

  // Hitung error searah vs terbalik
  let forwardPairErr = 0;
  let reversePairErr = 0;
  for (let i = 0; i < SAMPLES; i++) {
    forwardPairErr += dist(userSampled[i], targetPts[i]);
    reversePairErr += dist(userSampled[i], targetPts[SAMPLES - 1 - i]);
  }
  forwardPairErr /= SAMPLES;
  reversePairErr /= SAMPLES;

  // Cek arah terbalik (penting untuk pembelajaran urutan/arah goresan)
  if (targetLen >= 18 && reversePairErr < forwardPairErr * 0.82 && reversePairErr < 24) {
    return { ok: false, reason: "wrong_direction" };
  }

  const startDist = dist(userStart, targetStart);
  const endDist = dist(userEnd, targetEnd);
  const userToTarget = meanMinDistance(userSampled, targetPts);
  const targetToUser = meanMinDistance(targetPts, userSampled);
  const lengthRatio = userLen / targetLen;

  // Toleransi adaptif: goresan panjang sedikit lebih longgar dibanding goresan pendek
  const startTol = Math.min(26, Math.max(20, targetLen * 0.34));
  const endTol = Math.min(28, Math.max(22, targetLen * 0.36));
  const pathTol = 16.5;

  if (startDist > startTol) {
    return { ok: false, reason: "wrong_start" };
  }

  if (
    endDist <= endTol &&
    userToTarget <= pathTol &&
    targetToUser <= pathTol &&
    lengthRatio >= 0.42 &&
    lengthRatio <= 1.9
  ) {
    return { ok: true };
  }

  return { ok: false, reason: "off_path" };
}

/**
 * Mengubah daftar titik menjadi string path SVG mulus untuk garis tinta langsung.
 */
export function pointsToSvgPath(pts: Point2D[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) {
    const p = pts[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.2).toFixed(1)} ${(p.y + 0.2).toFixed(1)}`;
  }
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}
