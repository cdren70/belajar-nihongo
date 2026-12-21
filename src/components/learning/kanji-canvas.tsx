"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Eye,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { KanjiItem } from "@/content/types";
import {
  evaluateUserStroke,
  getKanjiStrokes,
  pointsToSvgPath,
  type KanjiStrokeEntry,
  type Point2D,
  type StrokeEvalReason,
} from "@/lib/kanji-strokes";
import { SpeakButton } from "@/components/speak-button";

type PracticeMode = "trace" | "hint" | "blank";

type PraiseClip = {
  src: string;
  jp: string;
  romaji: string;
  arti: string;
};

const PRAISE_CLIPS: PraiseClip[] = [
  {
    src: "/audio/sfx/kanji-yoku.mp3",
    jp: "よくできました！",
    romaji: "Yoku dekimashita!",
    arti: "Bagus sekali!",
  },
  {
    src: "/audio/sfx/kanji-sugoi.mp3",
    jp: "すごいですね！",
    romaji: "Sugoi desu ne!",
    arti: "Hebat sekali!",
  },
  {
    src: "/audio/sfx/kanji-yatta.mp3",
    jp: "やったね！",
    romaji: "Yatta ne!",
    arti: "Asyik, berhasil!",
  },
];

const SFX_MUTE_STORAGE_KEY = "bn_kanji_sfx_muted";

const FEEDBACK_BY_REASON: Record<StrokeEvalReason, string> = {
  too_short: "Goresan terlalu pendek — tarik penuh sampai ujung panduan.",
  wrong_direction: "Arah goresan terbalik — tarik mengikuti arah titik panduan.",
  wrong_start: "Titik mulai meleset — mulai dari lingkaran bernomor.",
  off_path: "Sedikit keluar jalur — coba ikuti garis panduan yang berkedip.",
};

type KanjiPracticeModalProps = {
  kanjiList: KanjiItem[];
  initialIndex: number;
  onClose: () => void;
};

/** Efek bunyi klik kaligrafi super lembut via Web Audio saat 1 goresan benar */
function playSoftStrokeChime(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, now); // D5 lembut
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.07); // A5 naik lembut

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  } catch {
    // Abaikan bila Web Audio diblokir browser
  }
}

export function KanjiPracticeModal({
  kanjiList,
  initialIndex,
  onClose,
}: KanjiPracticeModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(initialIndex);
  const [mode, setMode] = useState<PracticeMode>("trace");
  const [strokeData, setStrokeData] = useState<KanjiStrokeEntry | null>(null);
  const [loading, setLoading] = useState(true);

  const [completedStrokes, setCompletedStrokes] = useState(0);
  const [draftPoints, setDraftPoints] = useState<Point2D[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);

  const [wrongStrokePath, setWrongStrokePath] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "error" | "hint"; text: string } | null>(
    null
  );
  const [missStreak, setMissStreak] = useState(0);
  const [flashGuide, setFlashGuide] = useState(false);
  const [justSnappedIdx, setJustSnappedIdx] = useState<number | null>(null);

  const [isAnimatingOrder, setIsAnimatingOrder] = useState(false);
  const [animStep, setAnimStep] = useState(0);

  const [masteredChars, setMasteredChars] = useState<Set<string>>(() => new Set());
  const [praise, setPraise] = useState<PraiseClip | null>(null);
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(SFX_MUTE_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });

  const svgRef = useRef<SVGSVGElement | null>(null);
  const targetPathRef = useRef<SVGPathElement | null>(null);
  const draftPointsRef = useRef<Point2D[]>([]);
  const activePointerIdRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const praiseAudioRef = useRef<HTMLAudioElement | null>(null);
  const animTimerRef = useRef<number | null>(null);
  const guideTimerRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<number | null>(null);

  const activeKanji = kanjiList[selectedIdx] ?? kanjiList[0];
  const totalStrokes = strokeData?.paths.length ?? activeKanji.goresan;
  const isFinished = Boolean(strokeData && completedStrokes >= strokeData.paths.length);

  // Kunci scroll halaman latar & dukung tombol Escape untuk menutup modal
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
      if (guideTimerRef.current) window.clearTimeout(guideTimerRef.current);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      if (praiseAudioRef.current) {
        praiseAudioRef.current.pause();
        praiseAudioRef.current = null;
      }
    };
  }, [onClose]);

  // Reset state saat ganti Kanji atau klik Ulangi
  const resetBoard = useCallback(() => {
    if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
    if (guideTimerRef.current) window.clearTimeout(guideTimerRef.current);
    if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    setIsAnimatingOrder(false);
    setAnimStep(0);
    setCompletedStrokes(0);
    setDraftPoints([]);
    draftPointsRef.current = [];
    setIsDrawing(false);
    activePointerIdRef.current = null;
    setWrongStrokePath(null);
    setFeedback(null);
    setMissStreak(0);
    setFlashGuide(false);
    setJustSnappedIdx(null);
    setPraise(null);
  }, []);

  const handleSelectKanji = useCallback(
    (idx: number) => {
      if (idx === selectedIdx) return;
      setSelectedIdx(idx);
      setLoading(true);
      resetBoard();
    },
    [selectedIdx, resetBoard]
  );

  // Load data KanjiVG untuk Kanji aktif
  useEffect(() => {
    let cancelled = false;
    getKanjiStrokes(activeKanji.karakter)
      .then((entry) => {
        if (!cancelled) {
          setStrokeData(entry);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStrokeData(null);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeKanji.karakter]);

  const toggleMute = () => {
    setSfxMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SFX_MUTE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan
      }
      if (next && praiseAudioRef.current) {
        praiseAudioRef.current.pause();
      }
      return next;
    });
  };

  const playCelebration = useCallback(() => {
    const clip = PRAISE_CLIPS[Math.floor(Math.random() * PRAISE_CLIPS.length)];
    setPraise(clip);
    if (sfxMuted) return;

    try {
      if (praiseAudioRef.current) {
        praiseAudioRef.current.pause();
      }
      const audio = new Audio(clip.src);
      audio.volume = 0.92;
      praiseAudioRef.current = audio;
      void audio.play().catch(() => {
        // Abaikan bila autoplay dibatasi
      });
    } catch {
      // Abaikan
    }
  }, [sfxMuted]);

  // Putar animasi urutan goresan lengkap 1 → N
  const startOrderAnimation = useCallback(() => {
    if (!strokeData || strokeData.paths.length === 0) return;
    if (animTimerRef.current) window.clearTimeout(animTimerRef.current);

    setIsAnimatingOrder(true);
    setAnimStep(1);
    setFeedback(null);
    setWrongStrokePath(null);

    const total = strokeData.paths.length;
    let step = 1;
    const tick = () => {
      if (step < total) {
        step += 1;
        setAnimStep(step);
        animTimerRef.current = window.setTimeout(tick, 680);
      } else {
        animTimerRef.current = window.setTimeout(() => {
          setIsAnimatingOrder(false);
          setAnimStep(0);
        }, 900);
      }
    };
    animTimerRef.current = window.setTimeout(tick, 680);
  }, [strokeData]);

  // Tampilkan bantuan singkat untuk goresan saat ini
  const triggerHintFlash = useCallback(() => {
    if (guideTimerRef.current) window.clearTimeout(guideTimerRef.current);
    setFlashGuide(true);
    setFeedback({
      type: "hint",
      text: `Ikuti urutan goresan ke-${completedStrokes + 1} dari titik lingkaran biru.`,
    });
    guideTimerRef.current = window.setTimeout(() => {
      setFlashGuide(false);
    }, 2400);
  }, [completedStrokes]);

  // Konversi koordinat pointer layar ke ruang koordinat KanjiVG (0..109)
  const getSvgPoint = (e: React.PointerEvent<SVGSVGElement>): Point2D | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = ((e.clientX - rect.left) / rect.width) * 109;
    const y = ((e.clientY - rect.top) / rect.height) * 109;
    return {
      x: Math.max(0, Math.min(109, x)),
      y: Math.max(0, Math.min(109, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isFinished || isAnimatingOrder || !strokeData || loading) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();

    const pt = getSvgPoint(e);
    if (!pt) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    setIsDrawing(true);
    setWrongStrokePath(null);
    draftPointsRef.current = [pt];
    setDraftPoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawing || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();

    const pt = getSvgPoint(e);
    if (!pt) return;

    const prev = draftPointsRef.current[draftPointsRef.current.length - 1];
    if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 1.1) return;

    draftPointsRef.current = [...draftPointsRef.current, pt];
    setDraftPoints(draftPointsRef.current);
  };

  const finishDrawing = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawing || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Abaikan
    }

    const pts = draftPointsRef.current;
    activePointerIdRef.current = null;
    setIsDrawing(false);
    setDraftPoints([]);
    draftPointsRef.current = [];

    if (!strokeData || !targetPathRef.current || pts.length < 2) return;

    const result = evaluateUserStroke(pts, targetPathRef.current);
    if (result.ok) {
      const nextCount = completedStrokes + 1;
      setCompletedStrokes(nextCount);
      setJustSnappedIdx(completedStrokes);
      setMissStreak(0);
      setFeedback(null);
      setFlashGuide(false);

      if (nextCount >= strokeData.paths.length) {
        setMasteredChars((prev) => new Set(prev).add(activeKanji.karakter));
        playCelebration();
      } else if (!sfxMuted) {
        playSoftStrokeChime(audioCtxRef);
      }
    } else {
      const badPath = pointsToSvgPath(pts);
      setWrongStrokePath(badPath);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setWrongStrokePath(null), 550);

      const nextMiss = missStreak + 1;
      setMissStreak(nextMiss);
      setFeedback({
        type: "error",
        text: FEEDBACK_BY_REASON[result.reason ?? "off_path"],
      });

      // Setelah 2x keliru di mode Panduan/Blank, tampilkan kilas panduan otomatis (gaya Duolingo)
      if (nextMiss >= 2 && mode !== "trace") {
        if (guideTimerRef.current) window.clearTimeout(guideTimerRef.current);
        setFlashGuide(true);
        guideTimerRef.current = window.setTimeout(() => setFlashGuide(false), 2000);
      }
    }
  };

  // Titik awal & arah awal goresan aktif untuk indikator lingkaran bernomor
  const activeStrokeStart = useMemo(() => {
    if (!strokeData || isFinished) return null;
    const d = strokeData.paths[completedStrokes];
    if (!d) return null;
    const m = /^[Mm]\s*([\d.-]+)[\s,]+([\d.-]+)/.exec(d);
    if (!m) return null;
    return { x: Number(m[1]), y: Number(m[2]) };
  }, [strokeData, completedStrokes, isFinished]);

  const draftSvgPath = useMemo(() => pointsToSvgPath(draftPoints), [draftPoints]);
  const showFullGhost = mode === "trace" && !isAnimatingOrder && !isFinished;
  const showActiveGuide =
    !isAnimatingOrder &&
    !isFinished &&
    (mode === "trace" || flashGuide);
  const showStartDot =
    !isAnimatingOrder &&
    !isFinished &&
    (mode === "trace" || mode === "hint" || flashGuide);

  const hasNextKanji = selectedIdx < kanjiList.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Latihan Menulis Kanji ${activeKanji.karakter}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-stone-200/90 bg-[#f8f6f1] shadow-2xl dark:border-slate-800 dark:bg-[#111824] sm:rounded-3xl">
        {/* Header Studio */}
        <div className="flex items-center justify-between gap-2 border-b border-stone-200/80 px-4 py-3.5 dark:border-slate-800 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="jp flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-lg font-bold text-white dark:bg-brand-300 dark:text-slate-950">
              {activeKanji.karakter}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-950 dark:text-white sm:text-base">
                Latihan Tulis Kanji · {activeKanji.arti}
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                On: <span className="jp">{activeKanji.onyomi.join("・") || "–"}</span> · Kun:{" "}
                <span className="jp">{activeKanji.kunyomi.join("・") || "–"}</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              className="flex size-9 items-center justify-center rounded-xl border border-stone-200/90 bg-white text-slate-600 transition hover:bg-stone-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              title={sfxMuted ? "Aktifkan suara semangat Jepang" : "Bisukan suara semangat"}
              aria-label={sfxMuted ? "Aktifkan suara" : "Bisukan suara"}
            >
              {sfxMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex size-9 items-center justify-center rounded-xl border border-stone-200/90 bg-white text-slate-600 transition hover:bg-stone-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Tutup latihan menulis"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Konten Scrollable */}
        <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {/* Pemilih cepat 5 Kanji dalam bab ini */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {kanjiList.map((k, idx) => {
                const isSelected = idx === selectedIdx;
                const isDone = masteredChars.has(k.karakter);
                return (
                  <button
                    key={k.karakter}
                    type="button"
                    onClick={() => handleSelectKanji(idx)}
                    className={`jp relative flex size-10 items-center justify-center rounded-xl text-base font-bold transition ${
                      isSelected
                        ? "bg-brand-700 text-white shadow-sm ring-2 ring-brand-700/25 dark:bg-brand-300 dark:text-slate-950 dark:ring-brand-300/30"
                        : isDone
                          ? "bg-teal-100/90 text-teal-800 ring-1 ring-teal-300 dark:bg-teal-950/70 dark:text-teal-300 dark:ring-teal-800"
                          : "bg-white text-slate-700 ring-1 ring-stone-200 hover:bg-stone-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800"
                    }`}
                    title={`${k.karakter} — ${k.arti}`}
                  >
                    {k.karakter}
                    {isDone && (
                      <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-teal-600 text-white shadow-xs dark:bg-teal-400 dark:text-slate-950">
                        <Check className="size-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Pemilih 3 Mode Latihan */}
            <div
              className="inline-flex rounded-xl bg-stone-200/75 p-1 text-xs font-semibold dark:bg-slate-900"
              role="group"
              aria-label="Mode latihan kanvas"
            >
              {(
                [
                  { id: "trace", label: "Jiplak" },
                  { id: "hint", label: "Panduan" },
                  { id: "blank", label: "Uji Ingatan" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    setFlashGuide(false);
                    setFeedback(null);
                  }}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    mode === m.id
                      ? "bg-white text-brand-800 shadow-xs dark:bg-slate-800 dark:text-brand-200"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Area Kanvas Utama + Info Samping */}
          <div className="mt-4 grid items-start gap-5 sm:grid-cols-[296px_1fr]">
            {/* Kotak Genkouyoushi */}
            <div className="mx-auto w-full max-w-[296px]">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                <span>
                  {isAnimatingOrder
                    ? `Animasi goresan ${animStep} / ${totalStrokes}`
                    : isFinished
                      ? `Selesai (${totalStrokes} / ${totalStrokes} goresan)`
                      : `Goresan ${completedStrokes + 1} dari ${totalStrokes}`}
                </span>
                <span className="font-semibold text-brand-700 dark:text-brand-300">
                  {Math.round((completedStrokes / Math.max(1, totalStrokes)) * 100)}%
                </span>
              </div>

              {/* Progress Bar Goresan */}
              <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isFinished
                      ? "bg-teal-600 dark:bg-teal-400"
                      : "bg-brand-700 dark:bg-brand-400"
                  }`}
                  style={{
                    width: `${Math.min(100, (completedStrokes / Math.max(1, totalStrokes)) * 100)}%`,
                  }}
                />
              </div>

              {/* SVG Kanvas Interaktif */}
              <div
                className={`relative aspect-square w-full overflow-hidden rounded-2xl border-2 bg-[#fcfbf8] shadow-inner transition-colors dark:bg-slate-950 ${
                  isFinished
                    ? "border-teal-500/80 dark:border-teal-400/70"
                    : wrongStrokePath
                      ? "border-rose-400 dark:border-rose-500/80"
                      : "border-stone-300/90 dark:border-slate-700"
                }`}
              >
                {loading ? (
                  <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
                    Memuat data goresan…
                  </div>
                ) : !strokeData ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-xs text-slate-500">
                    <span className="jp text-5xl font-bold text-slate-300 dark:text-slate-700">
                      {activeKanji.karakter}
                    </span>
                    <p>Data urutan goresan belum tersedia untuk karakter ini.</p>
                  </div>
                ) : (
                  <svg
                    ref={svgRef}
                    viewBox="0 0 109 109"
                    className={`h-full w-full select-none touch-none ${
                      isFinished || isAnimatingOrder ? "cursor-default" : "cursor-crosshair"
                    }`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={finishDrawing}
                    onPointerCancel={finishDrawing}
                  >
                    {/* Grid Buku Tulis Jepang (Genkouyoushi 4 kuadran) */}
                    <g
                      className="stroke-stone-300/80 dark:stroke-slate-800"
                      strokeWidth="0.7"
                      strokeDasharray="2.5 2.5"
                    >
                      <line x1="54.5" y1="3" x2="54.5" y2="106" />
                      <line x1="3" y1="54.5" x2="106" y2="54.5" />
                    </g>
                    <g
                      className="stroke-stone-200/70 dark:stroke-slate-800/60"
                      strokeWidth="0.45"
                      strokeDasharray="2 3"
                    >
                      <line x1="3" y1="3" x2="106" y2="106" />
                      <line x1="106" y1="3" x2="3" y2="106" />
                    </g>

                    {/* Path target tersembunyi khusus untuk pengukuran geometri exact */}
                    {!isFinished && strokeData.paths[completedStrokes] && (
                      <path
                        ref={targetPathRef}
                        d={strokeData.paths[completedStrokes]}
                        fill="none"
                        stroke="transparent"
                        strokeWidth="1"
                      />
                    )}

                    {/* Bayangan penuh seluruh Kanji (Mode Jiplak atau saat animasi) */}
                    {(showFullGhost || isAnimatingOrder) && (
                      <g
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="stroke-stone-300/75 dark:stroke-slate-800"
                        strokeWidth="4.6"
                      >
                        {strokeData.paths.map((d, i) => (
                          <path key={`ghost-${i}`} d={d} />
                        ))}
                      </g>
                    )}

                    {/* Mode Animasi Urutan Goresan 1 → N */}
                    {isAnimatingOrder && (
                      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                        {strokeData.paths.slice(0, animStep).map((d, i) => {
                          const isLatest = i === animStep - 1;
                          return (
                            <path
                              key={`anim-${i}`}
                              d={d}
                              strokeWidth="4.8"
                              className={
                                isLatest
                                  ? "stroke-brand-600 dark:stroke-brand-400"
                                  : "stroke-slate-800 dark:stroke-slate-200"
                              }
                              pathLength={100}
                              strokeDasharray={isLatest ? "100" : undefined}
                              style={
                                isLatest
                                  ? {
                                      strokeDashoffset: 0,
                                      animation: "kanjiStrokeDraw 560ms ease-out forwards",
                                    }
                                  : undefined
                              }
                            />
                          );
                        })}
                        {/* Nomor goresan saat animasi */}
                        {strokeData.nums.slice(0, animStep).map((pos, i) =>
                          pos ? (
                            <text
                              key={`anim-num-${i}`}
                              x={pos[0]}
                              y={pos[1]}
                              fontSize="6.5"
                              fontWeight="700"
                              className={
                                i === animStep - 1
                                  ? "fill-brand-700 dark:fill-brand-300"
                                  : "fill-slate-400 dark:fill-slate-500"
                              }
                            >
                              {i + 1}
                            </text>
                          ) : null
                        )}
                      </g>
                    )}

                    {/* Mode Latihan Normal: Goresan yang Sudah Benar (Snapped) */}
                    {!isAnimatingOrder && (
                      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                        {strokeData.paths.slice(0, completedStrokes).map((d, i) => (
                          <path
                            key={`done-${i}`}
                            d={d}
                            strokeWidth="5"
                            className={
                              isFinished
                                ? "stroke-teal-700 transition-colors duration-300 dark:stroke-teal-300"
                                : justSnappedIdx === i
                                  ? "stroke-brand-700 transition-colors duration-300 dark:stroke-brand-300"
                                  : "stroke-slate-900 dark:stroke-slate-100"
                            }
                          />
                        ))}
                      </g>
                    )}

                    {/* Panduan Goresan Aktif (garis berkedip lembut + titik animasi bergerak) */}
                    {showActiveGuide && strokeData.paths[completedStrokes] && (
                      <g>
                        <path
                          d={strokeData.paths[completedStrokes]}
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="4.4"
                          strokeDasharray="3.5 3.5"
                          className="animate-pulse stroke-brand-500/80 dark:stroke-brand-400/80"
                        />
                        {/* Titik penuntun arah bergerak sepanjang kurva */}
                        <circle
                          r="2.4"
                          className="fill-brand-600 dark:fill-brand-300"
                        >
                          <animateMotion
                            dur="1.5s"
                            repeatCount="indefinite"
                            path={strokeData.paths[completedStrokes]}
                          />
                        </circle>
                      </g>
                    )}

                    {/* Titik Awal Bernomor untuk Goresan Aktif */}
                    {showStartDot && activeStrokeStart && (
                      <g>
                        <circle
                          cx={activeStrokeStart.x}
                          cy={activeStrokeStart.y}
                          r="5.2"
                          className="fill-brand-700 dark:fill-brand-300"
                        />
                        <text
                          x={activeStrokeStart.x}
                          y={activeStrokeStart.y + 2.1}
                          textAnchor="middle"
                          fontSize="6"
                          fontWeight="700"
                          className="fill-white dark:fill-slate-950"
                        >
                          {completedStrokes + 1}
                        </text>
                      </g>
                    )}

                    {/* Goresan Salah (kilas merah singkat) */}
                    {wrongStrokePath && (
                      <path
                        d={wrongStrokePath}
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="4.6"
                        className="stroke-rose-500/80 dark:stroke-rose-400/80"
                      />
                    )}

                    {/* Tinta Langsung Saat Pengguna Menggores */}
                    {draftSvgPath && (
                      <path
                        d={draftSvgPath}
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="5"
                        className="stroke-brand-700 dark:stroke-brand-300"
                      />
                    )}
                  </svg>
                )}

                {/* Overlay Badge Selesai Ringan di Sudut */}
                {isFinished && (
                  <div className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm dark:bg-teal-400 dark:text-slate-950">
                    <CheckCircle2 className="size-3.5" />
                    Tuntas!
                  </div>
                )}
              </div>

              {/* Tombol Kontrol Kanvas */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={startOrderAnimation}
                  disabled={!strokeData || isAnimatingOrder}
                  className="btn-secondary justify-center px-2 py-2 text-xs disabled:opacity-50"
                >
                  <Play className="size-3.5" />
                  Animasi
                </button>
                <button
                  type="button"
                  onClick={triggerHintFlash}
                  disabled={!strokeData || isFinished || isAnimatingOrder}
                  className="btn-secondary justify-center px-2 py-2 text-xs disabled:opacity-50"
                >
                  <Eye className="size-3.5" />
                  Petunjuk
                </button>
                <button
                  type="button"
                  onClick={resetBoard}
                  className="btn-secondary justify-center px-2 py-2 text-xs"
                >
                  <RotateCcw className="size-3.5" />
                  Ulangi
                </button>
              </div>
            </div>

            {/* Panel Samping: Umpan Balik, Perayaan Jepang, Tips & Contoh Kata */}
            <div className="space-y-3.5">
              {/* Banner Perayaan Saat Selesai */}
              {isFinished && praise ? (
                <div className="rounded-2xl border border-teal-300/90 bg-teal-50/90 p-4 dark:border-teal-800 dark:bg-teal-950/50">
                  <div className="flex items-start gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950">
                      <Sparkles className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="jp text-base font-bold text-teal-900 dark:text-teal-200">
                        {praise.jp}
                      </p>
                      <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
                        {praise.romaji} — {praise.arti}
                      </p>
                      <p className="mt-1 text-xs text-teal-800/90 dark:text-teal-200/80">
                        Seluruh {totalStrokes} goresan Kanji{" "}
                        <strong className="jp">{activeKanji.karakter}</strong> berhasil ditulis
                        dengan urutan yang tepat.
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {mode !== "blank" && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode("blank");
                          resetBoard();
                        }}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        Coba Uji Ingatan
                      </button>
                    )}
                    {hasNextKanji && (
                      <button
                        type="button"
                        onClick={() => handleSelectKanji(selectedIdx + 1)}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        Kanji Berikutnya
                        <ChevronRight className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ) : feedback ? (
                <div
                  className={`rounded-2xl border px-3.5 py-3 text-xs font-medium ${
                    feedback.type === "error"
                      ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                      : "border-brand-200 bg-brand-50 text-brand-800 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-200"
                  }`}
                >
                  {feedback.text}
                </div>
              ) : (
                <div className="rounded-2xl border border-stone-200/90 bg-white/90 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                  Goreskan jari atau kursor mengikuti urutan dari{" "}
                  <strong className="text-brand-700 dark:text-brand-300">
                    titik bernomor {completedStrokes + 1}
                  </strong>
                  . Klik <strong>Animasi</strong> kapan saja untuk melihat urutan goresan lengkap.
                </div>
              )}

              {/* Tips Mengingat */}
              {activeKanji.tips && (
                <div className="rounded-2xl border border-warm-200/90 bg-warm-50/90 p-3.5 dark:border-warm-800/60 dark:bg-warm-950/40">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-warm-800 dark:text-warm-200">
                    <Lightbulb className="size-3.5" />
                    Tips Mengingat
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {activeKanji.tips}
                  </p>
                </div>
              )}

              {/* Contoh Kosakata Terkait */}
              <div className="rounded-2xl border border-stone-200/90 bg-white/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Contoh Kata dengan Kanji <span className="jp">{activeKanji.karakter}</span>
                </p>
                <div className="mt-2 space-y-1.5">
                  {activeKanji.contohKata.map((ck) => (
                    <div
                      key={ck.kata}
                      className="flex items-center justify-between gap-2 rounded-xl bg-warm-50/80 px-2.5 py-1.5 text-xs dark:bg-slate-950/70"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="jp font-bold text-slate-900 dark:text-white">
                          {ck.kata}
                        </span>{" "}
                        <span className="jp text-slate-500">（{ck.baca}）</span>
                        <span className="ml-1 text-slate-600 dark:text-slate-300">
                          — {ck.arti}
                        </span>
                      </div>
                      <SpeakButton text={ck.baca} />
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Data urutan goresan bersumber dari KanjiVG (CC BY-SA 3.0).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
