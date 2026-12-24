import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BAB_DIR = path.join(ROOT, "src", "content", "bab");
const KANA_TS_PATH = path.join(ROOT, "src", "content", "kana.ts");
const REF_TS_PATH = path.join(ROOT, "src", "content", "reference-n5.ts");
const AUDIO_OUT_DIR = path.join(ROOT, "public", "audio");
const MANIFEST_PATH = path.join(ROOT, "src", "content", "audio-manifest.json");
const ENV_LOCAL_PATH = path.join(ROOT, ".env.local");

/**
 * Casting 6 suara penutur asli Jepang (Azure Neural HD, 24kHz 96kbps) terkalibrasi penuh:
 * - nanami : wanita hangat & jernih (utama Kosakata/Contoh/Kana/Referensi + Sari, Mika — tanpa style="chat" agar volume tegas & merata)
 * - aoi    : wanita muda cerah (Rina, Yuki)
 * - mayu   : wanita sopan & berwibawa (Staf Toko — berbeda total dari Aoi di Bab 3)
 * - keita  : pria muda ramah (Budi)
 * - naoki  : pria dewasa tegas (Andi — berbeda total dari Keita di Bab 20)
 * - daichi : pria matang & tenang (Tanaka, Sato, Yamada, Petugas)
 */
const VOICES = {
  nanami: "ja-JP-NanamiNeural",
  aoi: "ja-JP-AoiNeural",
  mayu: "ja-JP-MayuNeural",
  keita: "ja-JP-KeitaNeural",
  naoki: "ja-JP-NaokiNeural",
  daichi: "ja-JP-DaichiNeural",
};

const SPEAKER_VOICE_MAP = {
  Budi: { voice: "keita", style: null, pitch: "+4%", rate: "-2%", volume: "+8%" },
  Andi: { voice: "naoki", style: null, pitch: "-2%", rate: "-2%", volume: "+10%" },
  Tanaka: { voice: "daichi", style: null, pitch: "-7%", rate: "-3%", volume: "+10%" },
  Sato: { voice: "daichi", style: null, pitch: "-7%", rate: "-3%", volume: "+10%" },
  Yamada: { voice: "daichi", style: null, pitch: "-7%", rate: "-3%", volume: "+10%" },
  Petugas: { voice: "daichi", style: null, pitch: "-7%", rate: "-3%", volume: "+10%" },
  Sari: { voice: "nanami", style: null, pitch: "0%", rate: "-2%", volume: "+8%" },
  Mika: { voice: "nanami", style: null, pitch: "-1%", rate: "-2%", volume: "+8%" },
  Rina: { voice: "aoi", style: null, pitch: "+3%", rate: "-2%", volume: "+10%" },
  Yuki: { voice: "aoi", style: null, pitch: "+3%", rate: "-2%", volume: "+10%" },
  "Staf Toko": { voice: "mayu", style: null, pitch: "-2%", rate: "-3%", volume: "+10%" },
};

/**
 * Kata tunggal ber-Kanji yang memiliki >1 bacaan umum bila berdiri sendiri tanpa konteks kalimat.
 * Untuk kata-kata ini, kita kirim kana-nya agar tidak pernah salah baca (mis. 辛い: からい vs つらい).
 */
const AMBIGUOUS_ISOLATED_KANJI = new Set([
  "何",
  "辛い",
  "中",
  "一日",
  "開きます",
  "方",
  "表",
]);

async function loadEnvLocal() {
  try {
    const raw = await fs.readFile(ENV_LOCAL_PATH, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // .env.local opsional bila env sudah diset di shell
  }
}

function parseCliArgs() {
  const args = process.argv.slice(2);
  let force = false;
  let onlyFolders = null;
  let onlyKaiwa = false;
  let provider = "auto";
  let delayMs = 0;

  for (const arg of args) {
    if (arg === "--force") {
      force = true;
    } else if (arg === "--only-kaiwa") {
      onlyKaiwa = true;
    } else if (arg.startsWith("--only=")) {
      const list = arg
        .slice("--only=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (list.length > 0) onlyFolders = new Set(list);
    } else if (arg.startsWith("--provider=")) {
      provider = arg.slice("--provider=".length).trim().toLowerCase();
    } else if (arg.startsWith("--delay=")) {
      delayMs = Math.max(0, Number(arg.slice("--delay=".length)) || 0);
    }
  }

  return { force, onlyFolders, onlyKaiwa, provider, delayMs };
}

function normalizeKey(text) {
  return String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanForSpeech(text) {
  return String(text ?? "")
    .replace(/（[^）]*）/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[～〜［］＋・]/g, " ")
    .replace(/[&<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeXml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildKanjiFromSegments(segments, fallbackPlainJp) {
  if (!Array.isArray(segments) || segments.length === 0) {
    return fallbackPlainJp;
  }
  const joined = segments.map((s) => (typeof s?.t === "string" ? s.t : "")).join("");
  return joined.trim() || fallbackPlainJp;
}

function pickVocabSpeechText(v) {
  const kanji = typeof v.kanji === "string" ? v.kanji.trim() : "";
  if (
    !kanji ||
    kanji.includes("～") ||
    kanji.includes("〜") ||
    kanji.includes("（") ||
    kanji.includes("(") ||
    AMBIGUOUS_ISOLATED_KANJI.has(kanji)
  ) {
    return v.kana;
  }
  return kanji;
}

function pickKanjiExampleSpeechText(ck) {
  const kata = typeof ck.kata === "string" ? ck.kata.trim() : "";
  if (!kata || kata.includes("～") || AMBIGUOUS_ISOLATED_KANJI.has(kata)) {
    return ck.baca;
  }
  return kata;
}

function buildSsml(text, { voiceName, style, rate, pitch, volume }) {
  const escaped = escapeXml(text);
  const prosodyAttrs = [];
  if (rate) prosodyAttrs.push(`rate="${rate}"`);
  if (pitch && pitch !== "0%") prosodyAttrs.push(`pitch="${pitch}"`);
  if (volume) prosodyAttrs.push(`volume="${volume}"`);
  const prosody =
    prosodyAttrs.length > 0
      ? `<prosody ${prosodyAttrs.join(" ")}>${escaped}</prosody>`
      : escaped;
  const inner = style
    ? `<mstts:express-as style="${style}">${prosody}</mstts:express-as>`
    : prosody;

  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="ja-JP"><voice name="${voiceName}">${inner}</voice></speak>`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function synthesizeWithAzure(job, { key, region }) {
  const spoken = cleanForSpeech(job.speechText);
  if (!spoken) return "skipped";

  const ssml = buildSsml(spoken, {
    voiceName: VOICES[job.voiceKey] ?? VOICES.nanami,
    style: job.style,
    rate: job.rate,
    pitch: job.pitch,
    volume: job.volume ?? "+8%",
  });

  const endpoint = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const maxAttempts = 6;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
        "User-Agent": "BelajarNihongo-AudioPipeline/3.0",
      },
      body: ssml,
    });

    if (res.ok) {
      const arrayBuf = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      if (buffer.length < 300) {
        throw new Error(`Audio Azure kosong untuk teks: ${spoken}`);
      }
      await fs.mkdir(path.dirname(job.filePath), { recursive: true });
      await fs.writeFile(job.filePath, buffer);
      return "generated";
    }

    if ((res.status === 429 || res.status >= 500) && attempt < maxAttempts) {
      const retryAfterSec = Number(res.headers.get("retry-after"));
      const waitMs =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? retryAfterSec * 1000 + 300
          : Math.min(12000, 1800 * attempt);
      await sleep(waitMs);
      continue;
    }

    const errText = await res.text().catch(() => "");
    throw new Error(`Azure HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  throw new Error(`Melewati batas percobaan Azure TTS untuk: ${spoken}`);
}

async function synthesizeWithEdgeFallback(tts, job) {
  const spoken = cleanForSpeech(job.speechText);
  if (!spoken) return "skipped";

  const { audioStream } = tts.toStream(spoken);
  const chunks = [];

  await new Promise((resolve, reject) => {
    audioStream.on("data", (chunk) => chunks.push(chunk));
    audioStream.on("end", resolve);
    audioStream.on("close", resolve);
    audioStream.on("error", reject);
  });

  const buffer = Buffer.concat(chunks);
  if (buffer.length < 200) {
    throw new Error(`Audio kosong untuk teks: ${spoken}`);
  }
  await fs.mkdir(path.dirname(job.filePath), { recursive: true });
  await fs.writeFile(job.filePath, buffer);
  return "generated";
}

/** Ekstrak semua 104 huruf Kana & contoh katanya dari src/content/kana.ts */
async function extractKanaEntries() {
  const raw = await fs.readFile(KANA_TS_PATH, "utf8");
  const cellRe = /\{\s*h:\s*"([^"]+)",\s*k:\s*"([^"]+)",\s*r:\s*"([^"]+)",\s*wordJp:\s*"([^"]+)"/g;
  const cells = [];
  let m;
  while ((m = cellRe.exec(raw)) !== null) {
    cells.push({ h: m[1], k: m[2], r: m[3], wordJp: m[4] });
  }
  return cells;
}

/** Ekstrak seluruh teks audio dari src/content/reference-n5.ts */
async function extractReferenceEntries() {
  const raw = await fs.readFile(REF_TS_PATH, "utf8");
  const keys = new Set();

  const patterns = [
    /masuKana:\s*"([^"]+)"/g,
    /\bkana:\s*"([^"]+)"/g,
    /sendiriKana:\s*"([^"]+)"/g,
    /orangLainKana:\s*"([^"]+)"/g,
  ];

  for (const re of patterns) {
    let m;
    while ((m = re.exec(raw)) !== null) {
      const first = m[1].split("/")[0]?.trim();
      if (first) keys.add(first);
    }
  }
  return [...keys];
}

async function collectJobs(onlyFolders, onlyKaiwa) {
  /** @type {{ keys: string[]; speechText: string; voiceKey: keyof typeof VOICES; style: string | null; rate: string; pitch: string | null; volume: string; relUrl: string; filePath: string; folder: string; isKaiwa: boolean }[]} */
  const jobs = [];
  const seenFile = new Set();
  const coveredKeys = new Set();

  const addJob = (keysInput, speechText, opts, folder, filename, isKaiwa = false) => {
    const keys = (Array.isArray(keysInput) ? keysInput : [keysInput])
      .map(normalizeKey)
      .filter(Boolean);
    if (keys.length === 0 || !cleanForSpeech(speechText)) return;

    for (const k of keys) coveredKeys.add(k);

    if (onlyKaiwa && !isKaiwa) return;
    if (onlyFolders && !onlyFolders.has(folder)) return;

    const relUrl = `/audio/${folder}/${filename}.mp3`;
    const filePath = path.join(AUDIO_OUT_DIR, folder, `${filename}.mp3`);
    if (seenFile.has(filePath)) return;
    seenFile.add(filePath);

    jobs.push({
      keys,
      speechText,
      voiceKey: opts.voiceKey,
      style: opts.style ?? null,
      rate: opts.rate ?? "-5%",
      pitch: opts.pitch ?? null,
      volume: opts.volume ?? "+8%",
      relUrl,
      filePath,
      folder,
      isKaiwa,
    });
  };

  // 1. Klip Demo Interaktif Beranda
  addJob(
    "わたしはインドネシアのがくせいです。",
    "私はインドネシアの学生です。",
    { voiceKey: "nanami", style: null, rate: "-4%", pitch: null, volume: "+8%" },
    "demo",
    "demo-sentence",
  );
  addJob(
    "はじめまして。ブディです。どうぞよろしくおねがいします。",
    "はじめまして。ブディです。どうぞよろしくお願いします。",
    { voiceKey: "keita", style: null, rate: "-2%", pitch: "+4%", volume: "+8%" },
    "demo",
    "demo-k1",
    true,
  );
  addJob(
    "こちらこそ。たなかです。よろしくおねがいします。",
    "こちらこそ。田中です。よろしくお願いします。",
    { voiceKey: "daichi", style: null, rate: "-3%", pitch: "-7%", volume: "+10%" },
    "demo",
    "demo-k2",
    true,
  );
  addJob(
    "わたし（　）がくせいです。",
    "私は、学生です。",
    { voiceKey: "nanami", style: null, rate: "-5%", pitch: null, volume: "+8%" },
    "demo",
    "demo-q1",
  );

  // 2. Semua file bab JSON (src/content/bab/bab-XX.json)
  const files = (await fs.readdir(BAB_DIR)).filter((f) => f.endsWith(".json")).sort();
  for (const file of files) {
    const raw = await fs.readFile(path.join(BAB_DIR, file), "utf8");
    const chapter = JSON.parse(raw);
    const folder = `bab-${String(chapter.bab).padStart(2, "0")}`;

    for (const v of chapter.kosakata ?? []) {
      addJob(
        v.kana,
        pickVocabSpeechText(v),
        { voiceKey: "nanami", style: null, rate: "-5%", volume: "+8%" },
        folder,
        v.id,
      );
    }

    for (const p of chapter.polaKalimat ?? []) {
      for (const c of p.contoh ?? []) {
        const kanjiSentence = buildKanjiFromSegments(c.segments, c.plainJp);
        addJob(
          c.plainJp,
          kanjiSentence,
          { voiceKey: "nanami", style: null, rate: "-4%", volume: "+8%" },
          folder,
          c.id,
        );
      }
    }

    for (const e of chapter.contohKalimat ?? []) {
      const kanjiSentence = buildKanjiFromSegments(e.segments, e.plainJp);
      addJob(
        e.plainJp,
        kanjiSentence,
        { voiceKey: "nanami", style: null, rate: "-4%", volume: "+8%" },
        folder,
        e.id,
      );
    }

    for (const k of chapter.percakapan?.baris ?? []) {
      const cast = SPEAKER_VOICE_MAP[k.speaker] ?? {
        voice: "aoi",
        style: null,
        pitch: "+3%",
        rate: "-2%",
        volume: "+10%",
      };
      const kanjiSentence = buildKanjiFromSegments(k.segments, k.plainJp);
      addJob(
        k.plainJp,
        kanjiSentence,
        {
          voiceKey: cast.voice,
          style: cast.style,
          rate: cast.rate,
          pitch: cast.pitch,
          volume: cast.volume,
        },
        folder,
        k.id,
        true,
      );
    }

    for (const kj of chapter.kanji ?? []) {
      for (let i = 0; i < (kj.contohKata ?? []).length; i++) {
        const ck = kj.contohKata[i];
        addJob(
          ck.baca,
          pickKanjiExampleSpeechText(ck),
          { voiceKey: "nanami", style: null, rate: "-5%", volume: "+8%" },
          folder,
          `kanji-${kj.karakter}-${i + 1}`,
        );
      }
    }
  }

  // 3. Dojo Huruf Kana (104 suku kata + contoh kata unik)
  // Memakai Katakana (cell.k) untuk sintesis suku kata tunggal agar は/へ/を tidak pernah dibaca sebagai partikel!
  const toSafeSlug = (r) =>
    String(r)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const kanaCells = await extractKanaEntries();
  for (let i = 0; i < kanaCells.length; i++) {
    const cell = kanaCells[i];
    const slug = `${String(i + 1).padStart(3, "0")}-${toSafeSlug(cell.r)}`;
    addJob(
      [cell.h, cell.k],
      cell.k,
      { voiceKey: "nanami", style: null, rate: "-8%", pitch: "+1%", volume: "+12%" },
      "kana",
      `s-${slug}`,
    );
  }
  const seenKanaWords = new Set();
  for (let i = 0; i < kanaCells.length; i++) {
    const cell = kanaCells[i];
    const wordKey = normalizeKey(cell.wordJp);
    if (!wordKey || coveredKeys.has(wordKey) || seenKanaWords.has(wordKey)) continue;
    seenKanaWords.add(wordKey);
    const slug = `${String(i + 1).padStart(3, "0")}-${toSafeSlug(cell.r)}`;
    addJob(
      wordKey,
      wordKey,
      { voiceKey: "nanami", style: null, rate: "-5%", volume: "+10%" },
      "kana",
      `w-${slug}`,
    );
  }

  // 4. Buku Saku Referensi Wajib JLPT N5 (semua bacaan unik yang belum ada di bab 1-25)
  const refKeys = await extractReferenceEntries();
  let refIdx = 0;
  for (const rawKey of refKeys) {
    const cleanKey = normalizeKey(rawKey);
    if (!cleanKey || coveredKeys.has(cleanKey)) continue;
    refIdx++;
    addJob(
      cleanKey,
      cleanKey,
      { voiceKey: "nanami", style: null, rate: "-5%", volume: "+10%" },
      "ref",
      `r-${String(refIdx).padStart(3, "0")}`,
    );
  }

  return jobs;
}

async function main() {
  await loadEnvLocal();
  const { force, onlyFolders, onlyKaiwa, provider, delayMs } = parseCliArgs();

  const azureKey = process.env.AZURE_SPEECH_KEY?.trim() ?? "";
  const azureRegion = process.env.AZURE_SPEECH_REGION?.trim() ?? "";
  const useAzure =
    provider === "azure" || (provider !== "edge" && Boolean(azureKey && azureRegion));

  if (provider === "azure" && (!azureKey || !azureRegion)) {
    throw new Error("AZURE_SPEECH_KEY dan AZURE_SPEECH_REGION wajib diisi di .env.local");
  }

  const jobs = await collectJobs(onlyFolders, onlyKaiwa);
  const scopeLabel = onlyKaiwa
    ? " [khusus Kaiwa]"
    : onlyFolders
      ? ` [${[...onlyFolders].join(", ")}]`
      : " [semua bab + kana + referensi]";
  console.log(
    `Menyiapkan ${jobs.length} klip audio${scopeLabel} · Engine: ${
      useAzure
        ? `Azure AI Speech (${azureRegion}, 24kHz 96kbps MP3, 6-Voice Calibrated SSML)`
        : "Edge TTS Fallback (48kbps)"
    }${force ? " · MODE FORCE OVERWRITE" : ""}`,
  );

  // Muat manifest lama bila berjalan dalam mode parsial (--only atau --only-kaiwa)
  let manifest = {};
  if (onlyFolders || onlyKaiwa) {
    try {
      manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, "utf8"));
    } catch {
      manifest = {};
    }
  }

  let femaleTts = null;
  let maleTts = null;
  if (!useAzure) {
    femaleTts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 30000 });
    maleTts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 30000 });
    await femaleTts.setMetadata(VOICES.nanami, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    await maleTts.setMetadata(VOICES.keita, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  }

  let generated = 0;
  let cached = 0;
  let failed = 0;
  let totalChars = 0;

  const effectiveDelay = useAzure ? (delayMs || 140) : delayMs;

  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    try {
      let status = "generated";
      if (!force) {
        try {
          const stat = await fs.stat(job.filePath);
          if (stat.size > 400) status = "cached";
        } catch {
          // Belum ada file
        }
      }

      if (status !== "cached") {
        if (useAzure) {
          status = await synthesizeWithAzure(job, { key: azureKey, region: azureRegion });
          totalChars += cleanForSpeech(job.speechText).length;
          if (effectiveDelay > 0 && i < jobs.length - 1) {
            await sleep(effectiveDelay);
          }
        } else {
          const tts =
            job.voiceKey === "keita" || job.voiceKey === "daichi" || job.voiceKey === "naoki"
              ? maleTts
              : femaleTts;
          status = await synthesizeWithEdgeFallback(tts, job);
        }
      }

      if (status === "generated") generated++;
      else if (status === "cached") cached++;

      if (status === "generated" || status === "cached") {
        for (const k of job.keys) {
          manifest[k] = job.relUrl;
        }
      }
    } catch (err) {
      failed++;
      console.error(`Gagal [${job.relUrl}]:`, err?.message ?? err);
    }

    if ((i + 1) % 25 === 0 || i === jobs.length - 1) {
      console.log(
        `Progres: ${i + 1}/${jobs.length} (baru: ${generated}, cache: ${cached}, gagal: ${failed})`,
      );
    }
  }

  if (femaleTts) femaleTts.close();
  if (maleTts) maleTts.close();

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  console.log(
    `Selesai! Manifest tersimpan di src/content/audio-manifest.json (${Object.keys(manifest).length} entri, karakter disintesis: ${totalChars}).`,
  );
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
