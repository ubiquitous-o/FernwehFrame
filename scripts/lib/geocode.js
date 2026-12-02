// Nominatimでのジオコーディング + キャッシュ（geocache.json）。
// キャッシュエントリは locations.js の LOCATION_COORDS / LABELS にも統合される（auto-learning）。
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import {
  LOCATION_COORDS, LOCATION_LABELS, LOCATION_QUALIFIERS, isBlockedLocationKey, buildDictCache,
} from './locations.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const GEOCACHE_PATH = join(__dirname, '..', 'geocache.json');

let geocache = {};
try {
  if (existsSync(GEOCACHE_PATH)) {
    geocache = JSON.parse(readFileSync(GEOCACHE_PATH, 'utf-8'));
  }
} catch {
  geocache = {};
}

// geocache のエントリを辞書マッチにも活用（Geminiが使えないときの控え）。
// 「City, Region, Country」の先頭だけを語として登録し、残りは「いっしょに書かれているべき語」
// として覚える（locations.js の LOCATION_QUALIFIERS）
export function integrateGeocacheIntoDict() {
  for (const [name, coords] of Object.entries(geocache)) {
    if (!coords) continue;
    const parts = name.split(',').map((p) => p.trim()).filter(Boolean);
    const dictKey = parts[0] || '';
    const qualifiers = parts.slice(1).filter((q) => q.length >= 2);
    if (dictKey.length < 3) continue;
    if (isBlockedLocationKey(dictKey)) continue;
    if (qualifiers.some((q) => q.toLowerCase() === 'unknown')) continue;
    if (LOCATION_COORDS[dictKey]) continue;
    LOCATION_COORDS[dictKey] = coords;
    LOCATION_LABELS[dictKey] = name;
    if (qualifiers.length > 0) LOCATION_QUALIFIERS[dictKey] = qualifiers;
  }
  buildDictCache();
}

function saveGeocache() {
  writeFileSync(GEOCACHE_PATH, JSON.stringify(geocache, null, 2) + '\n');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function geocode(placeName) {
  // キャッシュチェック（nullもキャッシュ＝見つからなかった場所）
  if (geocache[placeName] !== undefined) {
    return geocache[placeName];
  }
  const params = new URLSearchParams({
    q: placeName,
    format: 'json',
    limit: '1',
  });
  try {
    await sleep(1100); // Nominatim レート制限: 1req/秒
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: { 'User-Agent': 'Fernweh-LiveCam-Globe/1.0 (https://github.com/fernweh)' },
    });
    if (!res.ok) {
      console.warn(`Nominatim error: ${res.status}`);
      return null;
    }
    const data = await res.json();
    if (data.length > 0) {
      const coords = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
      geocache[placeName] = coords;
      saveGeocache();
      return coords;
    }
    geocache[placeName] = null;
    saveGeocache();
    return null;
  } catch (err) {
    console.warn(`Nominatim request failed: ${err.message}`);
    return null;
  }
}
