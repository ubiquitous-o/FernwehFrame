// サムネイルの代表色 → その反対色（ポスターの地色）と、読みやすい文字色を求める。
// blob（地色・文字色）、border（ひし形の色）、softframe（枠の色）で使う。
//
// 代表色: 平均色だと濁った灰色になりがちなので、彩度（クロマ）で重み付けした
// 色相ヒストグラムの最頻ビンを「代表的な色相」とする。
// 反対色: 色相を180°回し、明るさも反転する（暗い夜景→明るい地、明るい昼景→濃い地）。
// 彩度と明るさはポスターの地色として成立する範囲に丸める。
// 文字色: 淡い白 / 少しグレーがかった黒のうち、地色とのコントラスト比が高いほう。

export const INK_LIGHT = '#f4efe4';
export const INK_DARK = '#2b2a28';

// mqdefault(320×180)は16:9で黒帯がなく、Access-Control-Allow-Origin: * が付く
// （hqdefaultは4:3で上下に黒帯が入り、代表色が黒に引っ張られる）
const thumbUrl = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
// 再生中の映像（YouTubeのiframe）は別オリジンなので画素を読めない。いちばん近いのが
// このサムネイルで、ライブ配信ではYouTubeが配信中の映像から作り直している。
// ただし max-age=7200 で返るため、そのまま読むと最大2時間前の絵になる。URLに毎回ちがう
// 印（?t=）を付けて取り直す（それでも200とCORSヘッダが返ることは確認済み）。
// 切替の少し前の先読みで取った色は、表示のときにそのまま使う
const FRESH_MS = 5 * 60 * 1000;

const SAMPLE_W = 32;
const SAMPLE_H = 18;
const HUE_BINS = 12;
// 平均クロマがこれ未満なら無彩色とみなし、色相はvideoIdから決める
const MIN_CHROMA = 0.05;
// 地色の彩度と、明るさの範囲
const BG_SAT = 0.58;
const BG_L_MIN = 0.34;
const BG_L_MAX = 0.66;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0]
    : h < 120 ? [x, c, 0]
    : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c]
    : h < 300 ? [x, 0, c]
    : [c, 0, x];
  return [r + m, g + m, b + m].map((v) => Math.round(v * 255));
}

// WCAGの相対輝度とコントラスト比
function luminance([r, g, b]) {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function hashHue(id) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 360;
}

// 画像 → { hue: 代表色相(度)|null（無彩色）, meanL: 平均の明るさ(0-1) }
function analyze(img) {
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_W;
  canvas.height = SAMPLE_H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, SAMPLE_W, SAMPLE_H);
  const { data } = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H);
  const bins = Array.from({ length: HUE_BINS }, () => ({ w: 0, x: 0, y: 0 }));
  let sumL = 0;
  let sumC = 0;
  const n = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const [h, , l] = rgbToHsl(r, g, b);
    const c = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    sumL += l;
    sumC += c;
    const bin = bins[Math.floor(h / (360 / HUE_BINS)) % HUE_BINS];
    const rad = (h * Math.PI) / 180;
    bin.w += c;
    bin.x += c * Math.cos(rad);
    bin.y += c * Math.sin(rad);
  }
  const meanL = sumL / n;
  if (sumC / n < MIN_CHROMA) return { hue: null, meanL };
  const top = bins.reduce((a, b) => (b.w > a.w ? b : a));
  const hue = ((Math.atan2(top.y, top.x) * 180) / Math.PI + 360) % 360;
  return { hue, meanL };
}

function colorsFrom({ hue, meanL }, videoId) {
  const bgHue = hue == null ? hashHue(videoId) : (hue + 180) % 360;
  const rgb = hslToRgb(bgHue, BG_SAT, clamp(1 - meanL, BG_L_MIN, BG_L_MAX));
  const ink = contrast(rgb, hexToRgb(INK_LIGHT)) >= contrast(rgb, hexToRgb(INK_DARK))
    ? INK_LIGHT
    : INK_DARK;
  return { bg: `rgb(${rgb.join(', ')})`, ink };
}

const recent = new Map();   // videoId → { at, promise }（FRESH_MS以内の計算を使い回す）
const lastGood = new Map(); // videoId → { bg, ink }（取り直しに失敗したときの控え）

// 表示のたびに、できたてのサムネイルから色を作り直す。同じカメラでも昼と夜で映像の色は
// 変わるので、前に出たときの色は使わない（FRESH_MS以内の先読みぶんだけ使い回す）。
// 取り直しに失敗したら（ロード失敗・CORS不可）前回の色、それもなければnull。
// nullのときは呼び側が既定色にフォールバックする
export function posterColors(videoId) {
  if (!videoId) return Promise.resolve(null);
  const now = Date.now();
  const hit = recent.get(videoId);
  if (hit && now - hit.at < FRESH_MS) return hit.promise;
  const promise = new Promise((resolve) => {
    const fallback = () => resolve(lastGood.get(videoId) || null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const colors = colorsFrom(analyze(img), videoId);
        lastGood.set(videoId, colors);
        resolve(colors);
      } catch {
        fallback();
      }
    };
    img.onerror = fallback;
    img.src = `${thumbUrl(videoId)}?t=${now}`;
  });
  recent.set(videoId, { at: now, promise });
  return promise;
}
