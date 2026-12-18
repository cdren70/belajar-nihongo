import "server-only";
import { headers } from "next/headers";

type BucketEntry = {
  timestamps: number[];
  expiresAt: number;
};

const MAX_TRACKED_KEYS = 5_000;
const store = new Map<string, BucketEntry>();

export type RateLimitOptions = {
  /** Nama aksi, misalnya 'auth:signin' */
  bucket: string;
  /** Identitas tambahan seperti email atau user.id */
  identifier?: string;
  /** Maksimum percobaan dalam jendela waktu */
  limit: number;
  /** Jendela waktu dalam milidetik */
  windowMs: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  message?: string;
};

function pruneExpired(now: number) {
  if (store.size < MAX_TRACKED_KEYS) return;
  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) {
      store.delete(key);
    }
  }
  // Jika masih penuh (serangan flood IP acak), buang entri paling lama (FIFO/LRU)
  while (store.size >= MAX_TRACKED_KEYS) {
    const oldestKey = store.keys().next().value;
    if (!oldestKey) break;
    store.delete(oldestKey);
  }
}

export async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const realIp = hdrs.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);

  const forwardedFor = hdrs.get("x-forwarded-for");
  if (forwardedFor) {
    const firstHop = forwardedFor.split(",")[0]?.trim();
    if (firstHop) return firstHop.slice(0, 64);
  }

  return "local";
}

/**
 * Sliding-window rate limiter dengan batas memori aman terhadap serangan DoS.
 */
export async function checkRateLimit({
  bucket,
  identifier,
  limit,
  windowMs,
}: RateLimitOptions): Promise<RateLimitResult> {
  const now = Date.now();
  pruneExpired(now);

  const ip = await getClientIp();
  const normalizedId = identifier ? identifier.toLowerCase().trim().slice(0, 120) : "";
  const key = `${bucket}:${ip}:${normalizedId}`;

  const cutoff = now - windowMs;
  const existing = store.get(key);
  const recent = existing ? existing.timestamps.filter((t) => t > cutoff) : [];

  if (recent.length >= limit) {
    const earliest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((earliest + windowMs - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
      message: `Terlalu banyak percobaan. Silakan tunggu ${retryAfterSeconds} detik sebelum mencoba kembali.`,
    };
  }

  recent.push(now);
  // Perbarui posisi key untuk sifat LRU
  store.delete(key);
  store.set(key, {
    timestamps: recent,
    expiresAt: now + windowMs,
  });

  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSeconds: 0,
  };
}
