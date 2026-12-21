import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV_LOCAL_PATH = path.join(ROOT, ".env.local");
const SFX_OUT_DIR = path.join(ROOT, "public", "audio", "sfx");

const SFX_CLIPS = [
  {
    file: "kanji-yoku.mp3",
    text: "よくできました！",
    romaji: "Yoku dekimashita!",
    arti: "Bagus sekali!",
    voice: "ja-JP-NanamiNeural",
    style: "cheerful",
    styleDegree: "1.4",
    pitch: "+4%",
    rate: "0%",
  },
  {
    file: "kanji-sugoi.mp3",
    text: "すごいですね！",
    romaji: "Sugoi desu ne!",
    arti: "Hebat sekali!",
    voice: "ja-JP-NanamiNeural",
    style: "cheerful",
    styleDegree: "1.4",
    pitch: "+5%",
    rate: "+2%",
  },
  {
    file: "kanji-yatta.mp3",
    text: "やったね！",
    romaji: "Yatta ne!",
    arti: "Asyik, berhasil!",
    voice: "ja-JP-NanamiNeural",
    style: "cheerful",
    styleDegree: "1.5",
    pitch: "+6%",
    rate: "+3%",
  },
];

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
    // .env.local opsional
  }
}

function buildSsml(clip) {
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="ja-JP">
  <voice name="${clip.voice}">
    <mstts:express-as style="${clip.style}" styledegree="${clip.styleDegree}">
      <prosody rate="${clip.rate}" pitch="${clip.pitch}">${clip.text}</prosody>
    </mstts:express-as>
  </voice>
</speak>`;
}

async function main() {
  await loadEnvLocal();
  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const region = process.env.AZURE_SPEECH_REGION?.trim();

  if (!key || !region) {
    throw new Error("AZURE_SPEECH_KEY / AZURE_SPEECH_REGION belum diset di .env.local");
  }

  await fs.mkdir(SFX_OUT_DIR, { recursive: true });
  const endpoint = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;

  for (const clip of SFX_CLIPS) {
    const outPath = path.join(SFX_OUT_DIR, clip.file);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
        "User-Agent": "BelajarNihongo-SFX/1.0",
      },
      body: buildSsml(clip),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Azure HTTP ${res.status} untuk ${clip.file}: ${body.slice(0, 150)}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    await fs.writeFile(outPath, buf);
    console.log(`[OK] public/audio/sfx/${clip.file} (${(buf.length / 1024).toFixed(1)} KB) — ${clip.text}`);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
