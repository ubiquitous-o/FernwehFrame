// Gemini APIで動画タイトル/チャンネル/説明文から、配信の種類（固定カメラか）と地名を判定（バッチ処理）。
// 環境変数 GEMINI_API_KEY → config.json gemini_api_key の順で探す。
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const CONFIG_PATH = join(__dirname, '..', '..', 'config.json');

function loadGeminiApiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  try {
    const config = JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'));
    if (config.gemini_api_key) return config.gemini_api_key;
  } catch {}
  return null;
}

export const GEMINI_API_KEY = loadGeminiApiKey();

const BATCH_SIZE = 20;
const MODEL = 'gemini-3.5-flash-lite';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM_PROMPT = `You review YouTube live streams collected for a display that works as a window onto a real place.
For each input item (title, channel name, description) decide two things.

1. "kind" - what the stream shows. Exactly one of:
- "camera": a live camera pointed at ONE real place or venue. Fixed or pan-tilt webcams of a city, street, port, beach, mountain, airport, railway, waterhole, nest, zoo or aquarium all count. Still "camera" when the feed has background music, when it switches between several cameras inside the same city or venue, or when the place is not named.
- "compilation": one stream that rotates through or tiles cameras from several different cities, regions or countries. Examples: "The World Live", "Airports Around the World", "INDONESIA LIVE 24/7 | Jakarta, Bali, Surabaya", "South Korea Now (24/7 Live Cameras)", "Webcams Österreich", "Surfline TV | LIVE Surf Cams", "24/7 WEBCAMS around the world".
- "other": not a live camera of a real place. TV channels, news, talk or sports radio, drama episodes, music-only streams, ambience or sleep-sound loops, pre-recorded walks and videos, weather radar or maps, trackers (ISS, flights, Santa), animated or staged scenes such as "Santa's Workshop", event broadcasts and parades, religious service broadcasts, storm-chaser coverage, gameplay.
Judge by what the stream is, not by whether a place is named. If it is genuinely unclear, answer "camera".

2. "location" - the REAL geographic place name.
ALWAYS include the country or state: "City, Country" or "City, State" format.
Examples: "Narvik, Norway", "Galveston, Texas", "Mt. Etna, Italy", "Seoul, South Korea", "Rome, Italy", "London, England".
If only a country is identifiable, return the country alone (e.g. "Austria", "Peru").
Use the description field to find location hints such as "Located in...", "撮影地:...", GPS coordinates, or any geographic references.
IMPORTANT: Return null ONLY when NO real geographic name exists at all. Do NOT guess or infer.
These are NOT place names - return null for these:
- Camera/stream descriptions: "Ski Panorama", "City View", "Beach Cam", "Nature Live"
- Channel names that aren't places: "earthTV", "PixCams", "Birder King"
- Non-geographic content: "ISS", "Aurora Alert", "Volcano Monitoring"

Return ONLY a JSON array with one object per input item, in the same order. "i" is the item's position starting at 0. No markdown, no explanation.
Example: [{"i":0,"kind":"camera","location":"Rome, Italy"},{"i":1,"kind":"other","location":null},{"i":2,"kind":"compilation","location":"Austria"}]

Input:
`;

const KINDS = new Set(['camera', 'compilation', 'other']);

/**
 * 各itemについて、配信の種類（kind）と地名（location）を返す。
 * 判定できなかったitem（API障害・応答の欠落）は null。呼び出し側は null を「未判定」として扱う。
 * @param {Array<{title: string, channel: string, description: string}>} items
 * @returns {Promise<Array<{kind: 'camera'|'compilation'|'other'|null, location: string|null}|null>>}
 */
export async function analyzeWithGemini(items) {
  if (!GEMINI_API_KEY || items.length === 0) return items.map(() => null);

  const results = [];
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    console.log(`  Geminiバッチ ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(items.length / BATCH_SIZE)} (${batch.length}件)`);
    let batchResults = await sendBatch(batch);
    // 応答が途中で切れる等で1件も判定が取れなかったバッチは、1回だけやり直す
    if (batchResults.every((r) => !r)) {
      console.warn('  Gemini: バッチ全滅 → 1回だけ再試行');
      batchResults = await sendBatch(batch);
    }
    results.push(...batchResults);
  }
  console.log(`Gemini判定結果: ${JSON.stringify(results.map((r) => (r ? [r.kind, r.location] : null)))}`);
  return results;
}

async function sendBatch(items) {
  const payload = JSON.stringify(
    items.map(i => ({
      title: i.title,
      channel: i.channel,
      description: (i.description || '').slice(0, 1000),
    })),
  );
  const prompt = SYSTEM_PROMPT + payload;

  try {
    const res = await fetch(`${ENDPOINT}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 8192, responseMimeType: 'application/json' },
      }),
    });

    if (!res.ok) {
      console.warn(`Gemini API error: ${res.status} ${await res.text()}`);
      return items.map(() => null);
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // JSONブロックを抽出（```json ... ``` でラップされる場合に対応）
    let jsonStr = '';
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      jsonStr = jsonMatch[0];
    } else {
      // 途中切れ: [ で始まるが ] がない → 補完を試みる
      const bracketStart = text.indexOf('[');
      if (bracketStart >= 0) {
        jsonStr = text.slice(bracketStart).replace(/,\s*$/, '') + ']';
        console.warn('Gemini: 途中切れJSON → 補完を試行');
      } else {
        console.warn('Gemini: JSON配列が見つからない:', text.slice(0, 200));
        return items.map(() => null);
      }
    }

    // 応答は {i, kind, location} の配列。i で元の位置に戻す（欠番・順序ずれに備える）
    const out = items.map(() => null);
    JSON.parse(jsonStr).forEach((v, pos) => {
      if (!v || typeof v !== 'object') return;
      const idx = Number.isInteger(v.i) ? v.i : pos;
      if (idx < 0 || idx >= items.length) return;
      const loc = v.location;
      out[idx] = {
        kind: KINDS.has(v.kind) ? v.kind : null,
        location: (typeof loc === 'string' && loc !== '' && loc !== 'null') ? loc : null,
      };
    });
    return out;
  } catch (err) {
    console.warn(`Gemini API request failed: ${err.message}`);
    return items.map(() => null);
  }
}
