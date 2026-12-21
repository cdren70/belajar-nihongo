import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BAB_DIR = path.join(ROOT, "src", "content", "bab");
const OUT_PATH = path.join(ROOT, "src", "content", "kanji-strokes.json");

const KANJIVG_BASE =
  "https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji";

async function collectKanjiFromChapters() {
  const files = (await fs.readdir(BAB_DIR))
    .filter((f) => /^bab-\d+\.json$/.test(f))
    .sort();

  const kanjiMap = new Map(); // char -> { bab, goresan }
  for (const file of files) {
    const raw = await fs.readFile(path.join(BAB_DIR, file), "utf8");
    const data = JSON.parse(raw);
    for (const k of data.kanji ?? []) {
      const ch = String(k.karakter ?? "").trim();
      if (ch && !kanjiMap.has(ch)) {
        kanjiMap.set(ch, { bab: data.bab, goresan: k.goresan });
      }
    }
  }
  return kanjiMap;
}

function parseKanjiVgSvg(svgText) {
  // Ekstrak semua stroke <path ... id="kvg:XXXXX-sN" ... d="...">
  const pathRegex = /<path\b[^>]*\bid="kvg:[^"]*-s(\d+)"[^>]*>/g;
  const strokes = [];
  let match;
  while ((match = pathRegex.exec(svgText)) !== null) {
    const tag = match[0];
    const order = Number(match[1]);
    const dMatch = /\bd="([^"]+)"/.exec(tag);
    if (dMatch) {
      strokes.push({ order, d: dMatch[1].trim() });
    }
  }
  strokes.sort((a, b) => a.order - b.order);

  // Ekstrak posisi nomor goresan <text transform="matrix(1 0 0 1 X Y)">N</text>
  const numRegex =
    /<text\b[^>]*transform="matrix\(\s*1\s+0\s+0\s+1\s+([\d.-]+)\s+([\d.-]+)\s*\)"[^>]*>(\d+)<\/text>/g;
  const numMap = new Map();
  while ((match = numRegex.exec(svgText)) !== null) {
    const x = Math.round(Number(match[1]) * 10) / 10;
    const y = Math.round(Number(match[2]) * 10) / 10;
    const order = Number(match[3]);
    numMap.set(order, [x, y]);
  }

  const paths = strokes.map((s) => s.d);
  const nums = strokes.map((s) => numMap.get(s.order) ?? null);
  return { paths, nums };
}

async function fetchOneKanji(char) {
  const hex = char.codePointAt(0).toString(16).padStart(5, "0");
  const url = `${KANJIVG_BASE}/${hex}.svg`;

  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "BelajarNihongo-KanjiVG-Fetcher/1.0" },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} untuk ${char} (${hex}.svg)`);
      }
      const svgText = await res.text();
      const parsed = parseKanjiVgSvg(svgText);
      if (parsed.paths.length === 0) {
        throw new Error(`Tidak ditemukan path goresan untuk ${char} (${hex}.svg)`);
      }
      return parsed;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastErr;
}

async function main() {
  const kanjiMap = await collectKanjiFromChapters();
  const chars = [...kanjiMap.keys()];
  console.log(`Mengambil data KanjiVG untuk ${chars.length} Kanji unik...`);

  const result = {};
  const mismatches = [];
  const failed = [];

  const CONCURRENCY = 8;
  let index = 0;

  async function worker() {
    while (index < chars.length) {
      const current = index++;
      const ch = chars[current];
      const meta = kanjiMap.get(ch);
      try {
        const parsed = await fetchOneKanji(ch);
        result[ch] = parsed;
        if (meta.goresan !== parsed.paths.length) {
          mismatches.push({
            char: ch,
            bab: meta.bab,
            jsonGoresan: meta.goresan,
            kanjiVgGoresan: parsed.paths.length,
          });
        }
      } catch (err) {
        failed.push({ char: ch, error: err.message });
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  if (failed.length > 0) {
    console.error(`GAGAL mengambil ${failed.length} Kanji:`);
    for (const f of failed) console.error(`  - ${f.char}: ${f.error}`);
    process.exit(1);
  }

  // Simpan dalam urutan konsisten
  const ordered = {};
  for (const ch of chars) ordered[ch] = result[ch];

  await fs.writeFile(OUT_PATH, JSON.stringify(ordered), "utf8");
  const stat = await fs.stat(OUT_PATH);

  console.log(
    `Selesai! ${chars.length}/${chars.length} Kanji tersimpan di src/content/kanji-strokes.json (${(stat.size / 1024).toFixed(1)} KB).`
  );
  if (mismatches.length > 0) {
    console.log(`Perbedaan jumlah goresan (JSON vs KanjiVG): ${mismatches.length}`);
    for (const m of mismatches) {
      console.log(
        `  - Bab ${m.bab} ${m.char}: JSON=${m.jsonGoresan}, KanjiVG=${m.kanjiVgGoresan}`
      );
    }
  } else {
    console.log("Semua jumlah goresan di JSON 100% cocok dengan KanjiVG!");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
