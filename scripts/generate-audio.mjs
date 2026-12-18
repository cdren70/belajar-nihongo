import fs from "node:fs/promises";
import path from "node:path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const ROOT = process.cwd();
const BAB_DIR = path.join(ROOT, "src", "content", "bab");
const AUDIO_OUT_DIR = path.join(ROOT, "public", "audio");
const MANIFEST_PATH = path.join(ROOT, "src", "content", "audio-manifest.json");

const FEMALE_VOICE = "ja-JP-NanamiNeural";
const MALE_VOICE = "ja-JP-KeitaNeural";

const MALE_SPEAKERS = new Set([
  "Budi",
  "Andi",
  "Tanaka",
  "Sato",
  "Yamada",
  "Petugas",
]);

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

async function synthesizeToMp3(tts, text, outFile) {
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  try {
    const stat = await fs.stat(outFile);
    if (stat.size > 400) return "cached";
  } catch {
    // Belum ada file, lanjutkan sintesis
  }

  const spoken = cleanForSpeech(text);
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
  await fs.writeFile(outFile, buffer);
  return "generated";
}

async function collectJobs() {
  /** @type {{ key: string; text: string; voice: "female" | "male"; relUrl: string; filePath: string }[]} */
  const jobs = [];
  const seenFile = new Set();

  const addJob = (key, text, voice, folder, filename) => {
    const cleanKey = normalizeKey(key);
    if (!cleanKey || !cleanForSpeech(text)) return;
    const relUrl = `/audio/${folder}/${filename}.mp3`;
    const filePath = path.join(AUDIO_OUT_DIR, folder, `${filename}.mp3`);
    if (seenFile.has(filePath)) return;
    seenFile.add(filePath);
    jobs.push({ key: cleanKey, text, voice, relUrl, filePath });
  };

  // 1. Klip Demo Interaktif Beranda
  addJob(
    "わたしはインドネシアのがくせいです。",
    "わたしはインドネシアのがくせいです。",
    "female",
    "demo",
    "demo-sentence",
  );
  addJob(
    "はじめまして。ブディです。どうぞよろしくおねがいします。",
    "はじめまして。ブディです。どうぞよろしくおねがいします。",
    "male",
    "demo",
    "demo-k1",
  );
  addJob(
    "こちらこそ。たなかです。よろしくおねがいします。",
    "こちらこそ。たなかです。よろしくおねがいします。",
    "male",
    "demo",
    "demo-k2",
  );
  addJob(
    "わたし（　）がくせいです。",
    "わたしは、がくせいです。",
    "female",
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
      addJob(v.kana, v.kana, "female", folder, v.id);
    }

    for (const p of chapter.polaKalimat ?? []) {
      for (const c of p.contoh ?? []) {
        addJob(c.plainJp, c.plainJp, "female", folder, c.id);
      }
    }

    for (const e of chapter.contohKalimat ?? []) {
      addJob(e.plainJp, e.plainJp, "female", folder, e.id);
    }

    for (const k of chapter.percakapan?.baris ?? []) {
      const voice = MALE_SPEAKERS.has(k.speaker) ? "male" : "female";
      addJob(k.plainJp, k.plainJp, voice, folder, k.id);
    }

    for (const kj of chapter.kanji ?? []) {
      for (let i = 0; i < (kj.contohKata ?? []).length; i++) {
        const ck = kj.contohKata[i];
        addJob(ck.baca, ck.baca, "female", folder, `kanji-${kj.karakter}-${i + 1}`);
      }
    }
  }

  return jobs;
}

async function main() {
  const jobs = await collectJobs();
  console.log(`Menyiapkan ${jobs.length} klip audio Neural Jepang...`);

  const femaleTts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 30000 });
  const maleTts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 30000 });

  await femaleTts.setMetadata(FEMALE_VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  await maleTts.setMetadata(MALE_VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  const manifest = {};
  let generated = 0;
  let cached = 0;
  let failed = 0;

  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    const tts = job.voice === "male" ? maleTts : femaleTts;
    try {
      const status = await synthesizeToMp3(tts, job.text, job.filePath);
      if (status === "generated") generated++;
      else if (status === "cached") cached++;
      if (status === "generated" || status === "cached") {
        manifest[job.key] = job.relUrl;
      }
    } catch (err) {
      failed++;
      console.error(`Gagal [${job.relUrl}]:`, err?.message ?? err);
    }

    if ((i + 1) % 25 === 0 || i === jobs.length - 1) {
      console.log(`Progres: ${i + 1}/${jobs.length} (baru: ${generated}, cache: ${cached}, gagal: ${failed})`);
    }
  }

  femaleTts.close();
  maleTts.close();

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  console.log(`Selesai! Manifest tersimpan di src/content/audio-manifest.json (${Object.keys(manifest).length} entri).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
