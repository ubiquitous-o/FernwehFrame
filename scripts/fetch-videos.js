#!/usr/bin/env node

// fetch-videos.js — YouTube Data API v3 でライブカメラ動画を検索し、public/videos.json に書き出す。
// GitHub Actions (cron) から実行される想定。
//
// Usage: YOUTUBE_API_KEY=xxx [GEMINI_API_KEY=yyy] node scripts/fetch-videos.js

import { writeFileSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

import { extractLocationFromDict } from './lib/locations.js';
import { integrateGeocacheIntoDict } from './lib/geocode.js';
import { resolveTimezone } from './lib/timezone.js';
import { GEMINI_API_KEY, analyzeWithGemini } from './lib/gemini.js';
import {
  searchLiveVideos, fetchVideoDescriptions, filterCameraStreams, isExcluded,
  generateRegionQuery, SORT_ORDERS,
} from './lib/youtube.js';
import { decodeEntities } from './lib/entities.js';
import { REGIONS, regionOfCoords } from './lib/regions.js';
import { resolveLocation } from './lib/resolveLocation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const OUTPUT_PATH = join(__dirname, '..', 'public', 'videos.json');

const SEARCH_COUNT = 8; // 1回のcron実行で行うYouTube検索回数
const MAX_VIDEOS = 200; // videos.jsonに保存する最大件数（地域上限があるので、届かない日もある）
const REGION_CAP = 20;  // プール内で1地域が占められる最大本数（多様性の下限保証）
const MIN_VIDEOS = 120; // 地域上限で溢れた分を埋め戻してでも確保するプールの最低本数
const CHANNEL_CAP = 3;  // プール内で1チャンネルが占められる最大本数

// 動画の地域 = 映っている場所の地域（座標から逆引き）。
// 「どの地域として検索したか」ではない: 現地語+英語トピックの検索は世界中の映像を返すので、
// 検索地域で数えるとラベルの6割が実際の場所と食い違い、米国が上限の倍以上入っていた。
// 場所が未解決のものだけ、検索した地域にフォールバックする
function regionOf(v) {
  return regionOfCoords(v.location) || v.region || null;
}

// Geminiの種類判定で落とすもの。null（未判定）は落とさない:
// Geminiが止まった日にプールの更新まで止めないため、判定できない分は従来どおりNGワードだけで通す
function isRejectedKind(kind) {
  return kind === 'compilation' || kind === 'other';
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function main() {
  console.log(`Gemini API: ${GEMINI_API_KEY ? '有効' : '無効（辞書マッチのみ）'}`);

  // geocacheを辞書に統合してから検索を始める
  integrateGeocacheIntoDict();

  // 既存videos.jsonをロード（マージ用）
  let existing = [];
  try {
    existing = JSON.parse(readFileSync(OUTPUT_PATH, 'utf-8'));
  } catch {
    // 初回 or 破損 → 空から始める
  }

  // 以前の実行で保存した題名・チャンネル名には &amp; などが残っているので、元の文字に戻す
  for (const v of existing) {
    v.title = decodeEntities(v.title);
    v.channel = decodeEntities(v.channel);
  }
  // NGワード・NGチャンネルは既存プールにも毎回掛ける（NGワードを足せば次の実行でプールからも消える）
  const beforeNg = existing.length;
  existing = existing.filter((v) => !isExcluded(v.title, v.channel || ''));
  if (existing.length < beforeNg) {
    console.log(`既存プールからNGワードで除外: ${beforeNg - existing.length}件`);
  }

  const existingIds = new Set(existing.map((v) => v.videoId));
  const newCandidates = [];

  // --- Phase 1: YouTube検索で新規候補を収集（世界網羅の地域ローテーション） ---
  // プールの地域別在庫を数え、不足している地域ほど高い重みで検索対象に選ぶ。
  // 在庫は「実際に映っている場所」の地域で数える（regionOf）
  const regionTarget = Math.ceil(MAX_VIDEOS / REGIONS.length);
  const regionCounts = {};
  for (const v of existing) {
    const id = regionOf(v);
    if (id) regionCounts[id] = (regionCounts[id] || 0) + 1;
  }
  const pickRegionWeighted = () => {
    const weights = REGIONS.map((r) => Math.max(1, regionTarget - (regionCounts[r.id] || 0)));
    let t = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < REGIONS.length; i++) {
      t -= weights[i];
      if (t < 0) return REGIONS[i];
    }
    return REGIONS[REGIONS.length - 1];
  };

  for (let i = 0; i < SEARCH_COUNT; i++) {
    const region = pickRegionWeighted();
    const query = generateRegionQuery(region);
    const order = pick(SORT_ORDERS);
    try {
      const items = await searchLiveVideos(query, order, region);
      console.log(`[${i + 1}/${SEARCH_COUNT}] [${region.id}] "${query}" (${order}) -> ${items.length} results`);
      const filtered = filterCameraStreams(items);
      for (const item of filtered) {
        const videoId = item.id.videoId;
        if (!videoId || existingIds.has(videoId)) continue;
        existingIds.add(videoId);
        newCandidates.push({
          videoId,
          title: item.snippet.title,
          channel: item.snippet.channelTitle,
          thumbnail: item.snippet.thumbnails?.high?.url || '',
          query,
          region: region.id,
        });
      }
    } catch (err) {
      console.error(`Search ${i + 1} failed:`, err.message);
    }
  }

  // --- Phase 2: 説明文を新規候補 + 既存の「場所未解決 or 種類未判定」まとめて取得 ---
  // 種類未判定（kindなし）の既存分もここで拾うので、判定導入前のプールは最初の実行で掃除される
  const recheck = existing.filter((v) => !v.location || (GEMINI_API_KEY && !v.kind));
  const allVideoIds = [
    ...newCandidates.map((c) => c.videoId),
    ...recheck.map((v) => v.videoId),
  ];
  const descriptions = await fetchVideoDescriptions(allVideoIds);
  console.log(`説明文取得: ${Object.keys(descriptions).length}/${allVideoIds.length}件`);
  for (const c of newCandidates) {
    c.description = descriptions[c.videoId] || '';
  }
  if (recheck.length > 0) {
    console.log(`既存動画の再処理対象: ${recheck.length}件 (location未設定 or 種類未判定)`);
  }

  // --- Phase 3: 辞書マッチ + Gemini ---
  // 種類（固定カメラか）は題名の辞書では分からないので、新規候補は全件Geminiに送る。
  // 地名もGeminiの答えを先に使う（resolveLocation）。辞書は控え。
  // 既存分は「種類未判定」か「辞書でも場所が出ない」ものだけ送る
  const dictOf = (title, channel) => {
    const context = `${title} ${channel || ''}`;
    return extractLocationFromDict(title, context) || extractLocationFromDict(channel || '', context) || null;
  };
  const recheckDictResults = recheck.map((v) => (v.location ? null : dictOf(v.title, v.channel)));

  const geminiNew = GEMINI_API_KEY ? newCandidates.map((_, i) => i) : [];
  const geminiRecheck = GEMINI_API_KEY
    ? recheck.map((v, i) => ((!v.kind || (!v.location && !recheckDictResults[i])) ? i : -1)).filter((i) => i >= 0)
    : [];
  const geminiItems = [
    ...geminiNew.map((i) => {
      const c = newCandidates[i];
      return { title: c.title, channel: c.channel, description: c.description || '' };
    }),
    ...geminiRecheck.map((i) => {
      const v = recheck[i];
      return { title: v.title, channel: v.channel || '', description: descriptions[v.videoId] || '' };
    }),
  ];

  let geminiResults = [];
  if (geminiItems.length > 0) {
    console.log(`Gemini送信: ${geminiItems.length}件 (新規${geminiNew.length}件, 既存${geminiRecheck.length}件)`);
    geminiResults = await analyzeWithGemini(geminiItems);
  } else {
    console.log('Geminiスキップ: キーなし or 対象なし');
  }

  // Gemini結果を元のインデックスに戻す
  const newGeminiMap = new Map();
  const recheckGeminiMap = new Map();
  let gi = 0;
  for (const i of geminiNew) newGeminiMap.set(i, geminiResults[gi++] || null);
  for (const i of geminiRecheck) recheckGeminiMap.set(i, geminiResults[gi++] || null);
  const unjudged = geminiResults.filter((r) => !r || !r.kind).length;
  if (unjudged > 0) {
    console.warn(`警告: Geminiが種類を判定できなかった動画 ${unjudged}件 → NGワードだけで通す`);
  }

  // --- Phase 4: 新規動画の種類判定 → ロケーション解決 ---
  const newVideos = [];
  const rejected = [];
  for (let j = 0; j < newCandidates.length; j++) {
    const c = newCandidates[j];
    const g = newGeminiMap.get(j) || null;
    if (isRejectedKind(g?.kind)) {
      rejected.push(`[${g.kind}] ${c.title} (${c.channel})`);
      continue;
    }
    const result = await resolveLocation(g?.location || null, c.title, c.channel);
    const coords = result?.coords || null;
    newVideos.push({
      videoId: c.videoId,
      title: c.title,
      channel: c.channel,
      thumbnail: c.thumbnail,
      query: c.query,
      location: coords,
      locationName: result?.name || null,
      timezone: resolveTimezone(coords),
      region: regionOfCoords(coords) || c.region,
      kind: g?.kind || null,
      fetchedAt: new Date().toISOString(),
    });
  }

  // --- Phase 5: 既存動画の再処理結果を反映 ---
  const dropIds = new Set();
  for (let j = 0; j < recheck.length; j++) {
    const v = recheck[j];
    const g = recheckGeminiMap.get(j) || null;
    if (g?.kind) v.kind = g.kind;
    if (isRejectedKind(v.kind)) {
      rejected.push(`[${v.kind}] ${v.title} (${v.channel}) ※既存プールから`);
      dropIds.add(v.videoId);
      continue;
    }
    if (v.location) continue;
    const result = g
      ? await resolveLocation(g.location, v.title, v.channel || '')
      : recheckDictResults[j];
    if (result) {
      v.location = result.coords;
      v.locationName = result.name;
      v.timezone = resolveTimezone(result.coords);
    }
  }
  existing = existing.filter((v) => !dropIds.has(v.videoId));
  if (rejected.length > 0) {
    console.log(`Gemini判定で除外: ${rejected.length}件`);
    for (const line of rejected) console.log(`  - ${line}`);
  }

  // 既存データの後付け: location はあるが timezone がないものを補完
  for (const v of existing) {
    if (v.location && !v.timezone) {
      v.timezone = resolveTimezone(v.location);
    }
    // 地域ラベルを実際の場所に合わせ直す（検索地域で付けた古いラベルの置き換え）
    const region = regionOf(v);
    if (region) v.region = region;
  }

  // 新規を先頭にマージし、チャンネルごと・地域ごとの上限を掛けてからMAX_VIDEOS件に収める。
  // 地域上限がないと英語圏の大量流入が他地域を押し出してプールが偏る。
  // チャンネル上限で溢れた分は埋め戻さない（1クエリが同じ配信元の映像を十数本返し、
  // 同じ題名が何本も並ぶのを防ぐ）
  const kept = [];
  const overflow = [];
  const perRegion = {};
  const perChannel = {};
  for (const v of [...newVideos, ...existing]) {
    const ch = v.channel || '';
    if (ch) {
      if ((perChannel[ch] || 0) >= CHANNEL_CAP) continue;
      perChannel[ch] = (perChannel[ch] || 0) + 1;
    }
    const id = regionOf(v) || 'unknown';
    if ((perRegion[id] || 0) < REGION_CAP) {
      perRegion[id] = (perRegion[id] || 0) + 1;
      kept.push(v);
    } else {
      overflow.push(v);
    }
  }
  // 地域上限は基本的に破らない。溢れた分を全部埋め戻すと、溢れの大半を占める米国だけで
  // 空き枠が埋まり（実測で56本）、上限の意味がなくなる。ライブカメラの少ない地域が多い日は
  // プールが200本に届かないが、それでよい。
  // プールが極端に痩せたとき（MIN_VIDEOS未満）だけ、上限を1本ずつ緩めながら埋め戻す
  for (let cap = REGION_CAP + 1; kept.length < MIN_VIDEOS && overflow.length > 0; cap++) {
    for (let i = 0; i < overflow.length && kept.length < MIN_VIDEOS;) {
      const id = regionOf(overflow[i]) || 'unknown';
      if ((perRegion[id] || 0) < cap) {
        perRegion[id] = (perRegion[id] || 0) + 1;
        kept.push(overflow.splice(i, 1)[0]);
      } else {
        i++;
      }
    }
  }
  // MAX_VIDEOSを超えたぶんは、いちばん本数の多い地域の古いものから削る。
  // 末尾（古い順）を一律に切ると、しばらく検索に当たっていない地域が丸ごと消える
  // （実測で韓国16本が1回の実行で0本になった）
  while (kept.length > MAX_VIDEOS) {
    const top = Object.keys(perRegion).reduce((a, b) => (perRegion[b] > perRegion[a] ? b : a));
    let idx = kept.length - 1;
    while (idx >= 0 && (regionOf(kept[idx]) || 'unknown') !== top) idx--;
    kept.splice(idx, 1);
    perRegion[top]--;
  }
  const merged = kept;
  writeFileSync(OUTPUT_PATH, JSON.stringify(merged, null, 2));
  console.log(`\nDone: ${newVideos.length} new videos added, ${merged.length} total in videos.json`);
  const finalRegions = {};
  for (const v of merged) {
    const id = regionOf(v) || 'unknown';
    finalRegions[id] = (finalRegions[id] || 0) + 1;
  }
  console.log('地域分布:', Object.entries(finalRegions)
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `${k}=${n}`)
    .join(' '));
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
