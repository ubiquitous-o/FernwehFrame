// softframeデザインの枠色: ライブ配信のサムネイルから代表色を取り出し、
// その「反対色」か「同系色を少しビビッドにした色」を作る。
//
// 再生中の映像そのもの（YouTubeのiframe）は別オリジンなのでピクセルを読めない。
// 代わりにサムネイル（i.ytimg.com/vi/<id>/mqdefault.jpg、16:9で黒帯なし）を使う。
// ライブ配信ではこの画像自体がYouTube側で定期的に現在の映像へ更新される。
// なお mqdefault_live.jpg はCORSヘッダが付かずcanvasで読めない（中身は同じ画像）。
//
// 色の計算はOKLCH（知覚的に均等な色空間）で行う。HSLの色相回転だと色相ごとに
// 明るさ・鮮やかさの見え方がばらつく（黄は明るく青は暗い）ため、枠の「強さ」が
// 動画によって揃わない。OKLCHなら明度と彩度を直接狙える。

const THUMB_URL = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const LOAD_TIMEOUT_MS = 4000;
const CACHE_MAX = 12;

// 枠色の作り方。?tone=opposite|similar で固定（確認用）。未指定なら動画ごとにランダム
const TONES = ['opposite', 'similar'];
const FORCED_TONE = new URLSearchParams(location.search).get('tone');

// 枠の明度の範囲と狙う彩度（OKLCH）。この帯に収めることで、どの色相でも
// 「映像の上に乗るポップな色面」になり、濃いインクの文字が読める
const L_MIN = 0.62;
const L_MAX = 0.84;
const L_PREF = 0.74;       // 反対色のときの好みの明度
const C_VIVID = 0.19;      // 反対色の彩度
const C_SIMILAR = { min: 0.15, max: 0.19, boost: 1.8 }; // 同系色: 元の彩度×boostを範囲に収める
// 平均彩度がこれ未満の画像（夜景・雪・霧）は色相が信用できないので動画IDから決める
const ACHROMATIC = 0.012;
const HUE_BINS = 24;

// --- sRGB <-> OKLab ---

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklab(r8, g8, b8) {
  const r = toLinear(r8 / 255);
  const g = toLinear(g8 / 255);
  const b = toLinear(b8 / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

// OKLCH → リニアsRGB（色域外なら0..1をはみ出す）。h は度
function oklchToLinear(L, C, h) {
  const rad = (h * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ];
}

const inGamut = (rgb) => rgb.every((c) => c >= -0.0005 && c <= 1.0005);

// 明度L・色相hでsRGBに収まる最大の彩度（上限 cap）
function maxChroma(L, h, cap) {
  if (inGamut(oklchToLinear(L, cap, h))) return cap;
  let lo = 0;
  let hi = cap;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToLinear(L, mid, h))) lo = mid; else hi = mid;
  }
  return lo;
}

// OKLCH → sRGB 0..255（色域外は彩度を落として収める。色相と明度は保つ）
function oklchToRgb(L, C, h) {
  return oklchToLinear(L, maxChroma(L, h, C), h)
    .map((c) => Math.round(255 * toGamma(Math.min(1, Math.max(0, c)))));
}

const css = (rgb) => `rgb(${rgb.join(', ')})`;

// WCAGの相対輝度とコントラスト比（文字インクの選択用）
function luminance(rgb) {
  const [r, g, b] = rgb.map((c) => toLinear(c / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// --- 代表色 ---

// 画像の代表色（OKLCH）。色相ヒストグラムを彩度で重み付けし、最も厚い山を取る。
// 単純平均だと空の青と街の橙が混ざって灰色になるため、山を1つ選ぶ。
// 戻り値: { L, C, h } / 無彩色に近い画像は null
function dominantColor(img) {
  const W = 32;
  const H = 18;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);

  const bins = new Float64Array(HUE_BINS);
  const px = [];
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [L, a, b] = rgbToOklab(data[i], data[i + 1], data[i + 2]);
    const C = Math.hypot(a, b);
    total += C;
    // ほぼ黒・ほぼ白・ほぼ灰色は色相がノイズなので数えない
    if (C < 0.03 || L < 0.12 || L > 0.97) continue;
    const h = (Math.atan2(b, a) * 180) / Math.PI + 360;
    const bin = Math.floor((h % 360) / (360 / HUE_BINS));
    bins[bin] += C;
    px.push({ L, a, b, C, bin });
  }
  if (!px.length || total / (W * H) < ACHROMATIC) return null;

  // 隣の区間とならしてから最大の山を選ぶ（区間の境目で山が割れるのを防ぐ）
  let best = 0;
  let bestScore = -1;
  for (let i = 0; i < HUE_BINS; i++) {
    const score = bins[i]
      + 0.5 * (bins[(i + 1) % HUE_BINS] + bins[(i + HUE_BINS - 1) % HUE_BINS]);
    if (score > bestScore) { bestScore = score; best = i; }
  }

  // 山（±1区間）に入る画素の彩度重み付き平均。色相はa/bベクトルの和で求める
  let sa = 0; let sb = 0; let sL = 0; let sC = 0; let sw = 0;
  for (const q of px) {
    const d = Math.abs(q.bin - best);
    if (Math.min(d, HUE_BINS - d) > 1) continue;
    sa += q.a * q.C; sb += q.b * q.C; sL += q.L * q.C; sC += q.C * q.C; sw += q.C;
  }
  return {
    L: sL / sw,
    C: sC / sw,
    h: ((Math.atan2(sb, sa) * 180) / Math.PI + 360) % 360,
  };
}

// --- 枠色 ---

// 色相h・狙いの彩度Cで、好みの明度prefLに近い枠色を作る。
// 青や紫は明るいと彩度が出ないので、狙いの彩度が出る明度までprefLから離れて探す
function vividColor(h, C, prefL) {
  let bestL = prefL;
  let bestC = -1;
  for (let step = 0; step <= 12; step++) {
    for (const L of step ? [prefL - step * 0.02, prefL + step * 0.02] : [prefL]) {
      if (L < L_MIN - 1e-9 || L > L_MAX + 1e-9) continue;
      const c = maxChroma(L, h, C);
      if (c >= C - 1e-4) return { L, C, h };
      if (c > bestC) { bestC = c; bestL = L; }
    }
  }
  return { L: bestL, C: bestC, h };
}

function hashHue(id) {
  let x = 0;
  for (const ch of id) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
  return x % 360;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// 代表色 dom（nullなら無彩色）と作り方 tone から { frame, ink } のCSS色を作る
function buildColors(dom, tone, videoId) {
  let color;
  if (!dom) {
    color = vividColor(hashHue(videoId), C_VIVID, L_PREF);
  } else if (tone === 'similar') {
    const C = clamp(dom.C * C_SIMILAR.boost, C_SIMILAR.min, C_SIMILAR.max);
    color = vividColor(dom.h, C, clamp(dom.L, L_MIN, L_MAX));
  } else {
    color = vividColor((dom.h + 180) % 360, C_VIVID, L_PREF);
  }
  const frame = oklchToRgb(color.L, color.C, color.h);
  // 文字は枠と同じ色相に寄せた濃色か淡色の、コントラストが高いほう
  const dark = oklchToRgb(0.22, 0.05, color.h);
  const light = oklchToRgb(0.985, 0.015, color.h);
  const ink = contrast(frame, dark) >= contrast(frame, light) ? dark : light;
  return { frame: css(frame), ink: css(ink) };
}

function loadThumb(videoId) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // canvasで読むためCORSで取得する
    const timer = setTimeout(() => reject(new Error('thumbnail timeout')), LOAD_TIMEOUT_MS);
    img.onload = () => {
      clearTimeout(timer);
      // 存在しないサムネイルは120×90の灰色プレースホルダが返る
      if (img.naturalWidth <= 120) reject(new Error('thumbnail placeholder'));
      else resolve(img);
    };
    img.onerror = () => { clearTimeout(timer); reject(new Error('thumbnail load failed')); };
    img.src = THUMB_URL(videoId);
  });
}

// videoIdごとに結果を保持する（キャリブレーション中の再描画やプリロードの先読みで
// 色・作り方が変わらないように）。失敗しても必ず何かの色で解決する
const cache = new Map();

export function frameColors(videoId) {
  if (cache.has(videoId)) return cache.get(videoId);
  const tone = TONES.includes(FORCED_TONE)
    ? FORCED_TONE
    : TONES[Math.floor(Math.random() * TONES.length)];
  const promise = loadThumb(videoId)
    .then((img) => dominantColor(img))
    .catch((err) => {
      console.warn(`[frameColor] ${videoId}: ${err?.message || err}`);
      return null;
    })
    .then((dom) => buildColors(dom, tone, videoId));
  cache.set(videoId, promise);
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return promise;
}
