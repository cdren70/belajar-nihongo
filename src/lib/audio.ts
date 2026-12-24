/**
 * Mesin audio bahasa Jepang hibrida:
 * 1. Prioritas utama: memutar file Neural TTS MP3 (NanamiNeural wanita & KeitaNeural pria)
 *    dari `public/audio/` dengan pitch-preserved playbackRate (0.72x untuk mode lambat).
 * 2. Fallback otomatis: Web Speech API (`ja-JP`) untuk teks yang belum memiliki file MP3.
 *
 * Manifest audio (~950+ entri) dimuat secara lazy & di-cache di memori agar tidak
 * membebani bundle JavaScript awal saat halaman pertama kali dibuka (mempercepat LCP).
 */

let manifestCache: Record<string, string> | null = null;
let manifestPromise: Promise<Record<string, string>> | null = null;

export function loadAudioManifest(): Promise<Record<string, string>> {
  if (manifestCache) return Promise.resolve(manifestCache);
  if (!manifestPromise) {
    manifestPromise = import("@/content/audio-manifest.json")
      .then((mod) => {
        manifestCache = (mod.default ?? mod) as Record<string, string>;
        return manifestCache;
      })
      .catch(() => {
        manifestCache = {};
        return manifestCache;
      });
  }
  return manifestPromise;
}

/**
 * Memuat manifest audio secara halus di waktu idle agar klik tombol audio
 * tetap 100% sinkron (menjaga kompatibilitas kebijakan autoplay iOS Safari).
 */
export function preloadAudioManifest() {
  if (typeof window === "undefined" || manifestCache || manifestPromise) return;
  const run = () => {
    void loadAudioManifest();
  };
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void;
  };
  if (typeof win.requestIdleCallback === "function") {
    win.requestIdleCallback(run, { timeout: 1500 });
  } else {
    globalThis.setTimeout(run, 250);
  }
}

const PREFERRED_VOICE_KEYWORDS = [
  "Google 日本語",
  "Nanami",
  "Keita",
  "Kyoko",
  "O-Ren",
  "Haruka",
  "Ichiro",
  "Sayaka",
];

let cachedVoices: SpeechSynthesisVoice[] = [];
let pendingTimer: number | null = null;
let safetyTimer: number | null = null;
let activeAudio: HTMLAudioElement | null = null;
let activeSourceNode: MediaElementAudioSourceNode | null = null;
let studioCtx: AudioContext | null = null;
let studioInputNode: AudioNode | null = null;

/**
 * Rantai audio studio ringan (High-pass 80Hz → DynamicsCompressor → Makeup Gain +2.4dB)
 * agar seluruh klip (suku kata pendek Kana, kosakata, Buku Saku, hingga 6 suara Kaiwa)
 * memiliki tingkat kekerasan (loudness) yang konsisten, lantang, dan jernih tanpa distorsi.
 */
function ensureStudioChain(): { ctx: AudioContext; input: AudioNode } | null {
  if (typeof window === "undefined") return null;
  try {
    if (!studioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const highpass = ctx.createBiquadFilter();
      highpass.type = "highpass";
      highpass.frequency.value = 80;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -24;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.16;

      const makeupGain = ctx.createGain();
      makeupGain.gain.value = 1.32;

      highpass.connect(compressor);
      compressor.connect(makeupGain);
      makeupGain.connect(ctx.destination);

      studioCtx = ctx;
      studioInputNode = highpass;
    }

    if (studioCtx.state === "suspended") {
      void studioCtx.resume();
    }
    if (!studioInputNode) return null;
    return { ctx: studioCtx, input: studioInputNode };
  } catch {
    return null;
  }
}

function disconnectActiveSource() {
  if (activeSourceNode) {
    try {
      activeSourceNode.disconnect();
    } catch {
      // Abaikan bila sudah terputus
    }
    activeSourceNode = null;
  }
}

function normalizeTextKey(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function clearTimers() {
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  if (safetyTimer !== null) {
    window.clearTimeout(safetyTimer);
    safetyTimer = null;
  }
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    ("Audio" in window || "speechSynthesis" in window)
  );
}

export function resolveNeuralAudioUrl(
  text: string,
  explicitUrl?: string,
): string | null {
  if (explicitUrl) return explicitUrl;
  if (!manifestCache) return null;
  const key = normalizeTextKey(text);
  return manifestCache[key] ?? null;
}

export function hasNeuralAudio(text: string): boolean {
  return resolveNeuralAudioUrl(text) !== null;
}

function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
    return voices;
  }
  return cachedVoices;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.addEventListener?.("voiceschanged", () => {
    cachedVoices = window.speechSynthesis.getVoices();
  });
}

function selectJapaneseVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const jpVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("ja"));
  if (jpVoices.length === 0) return null;

  for (const keyword of PREFERRED_VOICE_KEYWORDS) {
    const match = jpVoices.find((v) => v.name.includes(keyword));
    if (match) return match;
  }

  return jpVoices.find((v) => v.localService) ?? jpVoices[0] ?? null;
}

export function stopJapaneseSpeech() {
  if (typeof window === "undefined") return;
  clearTimers();

  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Abaikan
    }
    activeAudio = null;
  }
  disconnectActiveSource();

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithWebSpeechFallback(
  clean: string,
  options?: {
    slow?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  },
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    options?.onError?.();
    return false;
  }

  const synth = window.speechSynthesis;
  const wasActive = synth.speaking || synth.pending;
  clearTimers();
  if (wasActive) synth.cancel();

  let settled = false;
  const finish = (cb?: () => void) => {
    if (settled) return;
    settled = true;
    clearTimers();
    cb?.();
  };

  const runSpeak = () => {
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "ja-JP";
    utterance.rate = options?.slow ? 0.68 : 0.92;
    utterance.pitch = 1;

    const voice = selectJapaneseVoice(getAvailableVoices());
    if (voice) utterance.voice = voice;

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => finish(options?.onEnd);
    utterance.onerror = () => finish(options?.onError);

    const maxDurationMs = Math.max(4500, clean.length * 320);
    safetyTimer = window.setTimeout(() => finish(options?.onEnd), maxDurationMs);

    try {
      synth.speak(utterance);
      if (synth.paused) synth.resume();
    } catch {
      finish(options?.onError);
    }
  };

  if (wasActive) {
    pendingTimer = window.setTimeout(runSpeak, 45);
  } else {
    runSpeak();
  }

  return true;
}

function playNeuralAudioUrl(
  neuralUrl: string,
  clean: string,
  options?: {
    slow?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  },
): boolean {
  const audio = new Audio(neuralUrl);
  audio.preload = "auto";
  audio.playbackRate = options?.slow ? 0.72 : 1.0;

  // Pertahankan tinggi nada asli saat diperlambat agar suara tidak menjadi berat/distorsi
  const pitched = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  if ("preservesPitch" in pitched) pitched.preservesPitch = true;
  if ("webkitPreservesPitch" in pitched) pitched.webkitPreservesPitch = true;

  activeAudio = audio;

  // Hubungkan melalui Studio Loudness Leveler (Web Audio) bila didukung browser
  try {
    const chain = ensureStudioChain();
    if (chain) {
      disconnectActiveSource();
      const source = chain.ctx.createMediaElementSource(audio);
      source.connect(chain.input);
      activeSourceNode = source;
    }
  } catch {
    // Fallback mulus ke pemutaran HTMLAudioElement langsung
  }

  audio.onplay = () => options?.onStart?.();
  audio.onended = () => {
    if (activeAudio === audio) {
      activeAudio = null;
      disconnectActiveSource();
    }
    options?.onEnd?.();
  };
  audio.onerror = () => {
    if (activeAudio === audio) {
      activeAudio = null;
      disconnectActiveSource();
    }
    // Fallback mulus ke Web Speech API jika file MP3 gagal dimuat
    speakWithWebSpeechFallback(clean, options);
  };

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {
      if (activeAudio === audio) {
        activeAudio = null;
        disconnectActiveSource();
      }
      speakWithWebSpeechFallback(clean, options);
    });
  }
  return true;
}

export function speakJapanese(
  text: string,
  options?: {
    slow?: boolean;
    audioSrc?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  },
): boolean {
  const clean = normalizeTextKey(text);
  if (typeof window === "undefined" || !clean) {
    options?.onError?.();
    return false;
  }

  stopJapaneseSpeech();

  // Jalur cepat sinkron jika explicitUrl tersedia atau manifest sudah selesai di-preload
  const directUrl = resolveNeuralAudioUrl(clean, options?.audioSrc);
  if (directUrl && "Audio" in window) {
    return playNeuralAudioUrl(directUrl, clean, options);
  }

  if (!manifestCache && "Audio" in window) {
    void loadAudioManifest().then((manifest) => {
      const url = manifest[clean] ?? null;
      if (url) {
        playNeuralAudioUrl(url, clean, options);
      } else {
        speakWithWebSpeechFallback(clean, options);
      }
    });
    return true;
  }

  return speakWithWebSpeechFallback(clean, options);
}

/**
 * Versi Promise untuk pemutaran dialog (Kaiwa) secara berurutan baris demi baris.
 */
export function speakJapaneseAsync(
  text: string,
  options?: { slow?: boolean; audioSrc?: string },
): Promise<boolean> {
  return new Promise((resolve) => {
    const started = speakJapanese(text, {
      slow: options?.slow,
      audioSrc: options?.audioSrc,
      onEnd: () => resolve(true),
      onError: () => resolve(false),
    });
    if (!started) resolve(false);
  });
}
