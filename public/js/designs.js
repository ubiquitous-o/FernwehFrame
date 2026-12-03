// 絵葉書のデザインバリアント。1窓=1デザインで、切替ごとにランダムに変わる
// （フォントと同じく他窓と被らないよう選ぶ）。?design=名前 で全窓固定（確認用）。
// 各デザインは designLayout()（動画・キャプションの矩形とクリップ）と
// renderDecor()（消印・罫線・テープ等の装飾DOM）の2つで定義する。
// 座標系はすべてはがき基準のmm。px化はlayout.jsのpxMm（L.pxMm）で行う。
//
// はがきサイズは可変（layout.card / L.cardMm）。各デザインは W×H から矩形を組み立て、
// 余白・文字・装飾の寸法は既定の148×100を1とするコンテンツスケール L.k で伸縮する。
// 16:9の動画は幅優先で敷くが、比率が縦長寄りでキャプション帯が潰れるときは
// 高さ側に合わせて縮め、左右中央に置く（「良い感じ」の要）。

export const DESIGNS = [
  'stamp',        // 切手ミシン目 + 丸消印
  'airmail',      // 赤青ストライプのエアメール
  'fullbleed',    // 全面写真 + 余白にキャプション
  'letters',      // 地名の極太文字マスク越しに動画が見える
  'softframe',    // 映像の上に乗る柔らかい線の色枠（色は映像の代表色から作る）
  'border',       // ひし形の縁取り + 動画の上に筆記体の地名
  'blob',         // 色地を有機的な形に切り抜いたポスター風（地色はサムネイルの反対色）
];

// 切手のミシン目 (mm, k=1)
const PERF = { r: 1, step: 3.5 };
// はがき端 → コンテンツのマージン / 動画とキャプションの間 (mm, k=1)
const PAD = 3;
const GAP = 3;
// 標準（stamp）のキャプション帯の高さ範囲 (mm, k=1)。
// 最小=タイトル+メタの2行が入る高さ。最大を超える余りは上下の余白に等分する
const CAP_MIN = 9;
const CAP_MAX = 16;
// エアメール: 縁の帯幅 / コンテンツの内寄せ / 動画上下に残す文字帯 (mm, k=1)
const AIRMAIL_BAND = 4;
const AIRMAIL_PAD = 7.5;
const AIRMAIL_TEXT = 5;
// フルブリードの紙マージン (mm, k=1)
const FULLBLEED_PAD = 4;

// ソフトフレーム (mm, k=1): 映像の上に乗る色枠。形はCSS（.design-softframe）が作り、
// ここは寸法をCSS変数で渡すだけ
const SOFT = {
  border: 4.5,   // 枠の帯幅
  hole: 7,       // 枠の内側（映像の窓）の角丸半径
  tab: 4,        // タブ（文字の乗る張り出し）の角丸と、枠との付け根のえぐりの半径
  padX: 4,       // タブ内の文字の左右余白
  padY: 2.6,     // タブ内の文字の上下余白
  under: 1,      // 動画を枠の下にもぐり込ませる量（枠の内縁から黒が覗かないように）
};
// 色が未取得のとき（通常は起きない）の枠色と文字色
const SOFT_FALLBACK = { frame: 'rgb(255, 122, 51)', ink: 'rgb(255, 255, 255)' };

const INK_BLUE = 'rgba(33, 60, 122, 0.82)';   // 消印インク

const FORCED = new URLSearchParams(location.search).get('design');

// 除外リスト（先頭=自窓の現在、以降=他窓の現在）を避けてランダムに選ぶ。
// デザインが4種以上あれば「毎回必ず変わる」かつ「3窓常にバラバラ」が両立する
// （4種ちょうどだと候補は常に1つ=空いているデザインで、動きは決定的になる。
// 5種以上に増えれば自動でランダム性が戻る）。?design=指定時は常にそれ。
// フォールバック: 候補が空（デザイン数が窓数以下）なら他窓との被り回避を優先して
// 自窓の現在を維持し、それも無理なら循環順で次へ送る。
export function pickDesign(exclude) {
  if (FORCED && DESIGNS.includes(FORCED)) return FORCED;
  const pool = DESIGNS.filter((d) => !exclude.includes(d));
  if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
  const pool2 = DESIGNS.filter((d) => !exclude.slice(1).includes(d));
  return pool2.length
    ? pool2[Math.floor(Math.random() * pool2.length)]
    : DESIGNS[(DESIGNS.indexOf(exclude[0]) + 1) % DESIGNS.length];
}

// 切手のミシン目風クリップパス: 矩形の全周に半円ノッチを等間隔で刻む
export function stampPath(w, h, r, step) {
  const f = (v) => v.toFixed(2);
  let d = `M 0 0 `;
  const edge = (len, point, arc) => {
    const n = Math.max(2, Math.round(len / step));
    const s = len / n;
    for (let k = 1; k < n; k++) {
      const c = k * s;
      d += `L ${point(c - r)} A ${f(r)} ${f(r)} 0 0 0 ${point(c + r)} `;
    }
    d += `L ${arc} `;
  };
  edge(w, (c) => `${f(c)} 0`, `${f(w)} 0`);                    // 上（左→右）
  edge(h, (c) => `${f(w)} ${f(c)}`, `${f(w)} ${f(h)}`);        // 右（上→下）
  edge(w, (c) => `${f(w - c)} ${f(h)}`, `0 ${f(h)}`);          // 下（右→左）
  edge(h, (c) => `0 ${f(h - c)}`, `0 0`);                      // 左（下→上）
  return d + 'Z';
}

const rectPx = (p, x, y, w, h) => ({ x: x * p, y: y * p, w: w * p, h: h * p });

// 16:9の動画を幅 vw に敷いたときの高さ。ただし帯 vhMax を超えるなら高さ側に合わせて
// 幅を縮める（比率が縦長寄りのはがきでキャプション帯を潰さない）
function fitVideo(vw, vhMax) {
  let vh = (vw * 9) / 16;
  if (vh > vhMax) {
    vh = Math.max(1, vhMax);
    vw = (vh * 16) / 9;
  }
  return { vw, vh };
}

// 枠(vw×vh mm)を16:9でカバーする（はみ出す側を中央クロップ）内側矩形(px)
function coverRect(p, vw, vh) {
  const s = Math.max(vw / 16, vh / 9);
  const cw = 16 * s;
  const ch = 9 * s;
  return rectPx(p, (vw - cw) / 2, (vh - ch) / 2, cw, ch);
}

// 動画メタ由来のテキスト（YouTube/パイプライン産＝非信頼）をHTMLに埋める前にエスケープする
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// 地名の行分割（lettersデザイン用）: 短めに詰めて行数を稼ぎ、縦方向も埋める。
// 1行の文字数上限と最大行数ははがきの縦横比に追従する（148×100で7文字・4行）:
// 横長なら長い行を少なく、縦長なら短い行を多く
function lettersLines(data, W, H) {
  const ratio = W / H;
  const maxChars = Math.max(3, Math.round(7 * ratio / 1.48));
  const maxLines = Math.min(8, Math.max(2, Math.round(4 * 1.48 / ratio)));
  const loc = (data?.locationName || 'Somewhere').toUpperCase().replace(/,/g, '');
  const words = loc.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (cand.length > maxChars && cur) { lines.push(cur); cur = w; } else { cur = cand; }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

// lettersデザインで使う書体。動画ごとにランダムに選ぶ
const LETTER_FONTS = ['Climate Crisis', 'Oi', 'Ultra'];

// 抽選結果はvideoIdごとに保持する
// （キャリブレーション中のre-render等で書体が変わらないように）
const letterFontChoice = new Map();
function pickLetterFont(data) {
  const id = data?.videoId || '';
  if (!letterFontChoice.has(id)) {
    letterFontChoice.set(id, LETTER_FONTS[Math.floor(Math.random() * LETTER_FONTS.length)]);
  }
  return letterFontChoice.get(id);
}

// lettersデザインのマージン (mm, k=1)。上下はfullbleedと同じ
const LETTERS_M = 4;  // 上下
const LETTERS_X = 3;  // 左右

// 地名タイポグラフィの<clipPath>定義（lettersデザイン用）。
// Webフォントを使うため、画像扱いのdata URIマスクではなく
// インラインSVGの<clipPath>＋<text>で文字の形に動画を切り抜く
// （HTML要素へのmask: url(#id)参照はChromeが未対応。clip-path参照は効く）。
//
// レイアウトは実測フィット。要件（全書体共通）:
//   1. 上下左右のマージンまでギリギリに引き伸ばす
//   2. 2行以上のとき行間は0
// canvasのmeasureText().actualBoundingBox*でインク（実際に描かれる形）の
// 実寸を測り、インクが帯（幅W-2X × 行高）にぴったり一致するtransformを計算する。
// SVGテキストのgetBBox()は書体のem枠（内部余白込み）を返してしまい行間が
// 空くため使わない。
//
// 縦は「1文字ずつ」帯の上下に合わせる。行全体のインク枠で合わせると、
// 丸い字（S・O・C・B等）のオーバーシュートぶん平らな字（E・H・I等）が帯に届かず、
// 字ごとに高さが揃わない／行間が字によって空いたり詰まったりする
// （Oiのように字ごとの高さがばらつく書体や、縦に大きく伸ばす1行のときに目立つ）。
// 横は行全体で1つの縮尺（字間・カーニングは書体のまま）。
// clipPathUnits=userSpaceOnUseなので座標は対象要素のpx（mm×p）。
const measureCtx = document.createElement('canvas').getContext('2d');

// 大文字高（H）に対してこの比以上の背がある字は、帯の上下いっぱいに伸ばす。
// 未満（ハイフン・ピリオド・アポストロフィ等）は伸ばさず、Hが帯を埋める縮尺で
// 本来の高さ位置に置く
const LETTERS_FULL_RATIO = 0.7;
// 行の継ぎ目を隣の行へこれだけ(px)重ねる。ぴったり突き合わせると
// アンチエイリアスで髪の毛ほどの紙色の線が出るため
const LETTERS_SEAM_PX = 0.5;

// 1文字ずつに分ける（結合文字やサロゲートペアを割らない）
function graphemes(s) {
  return Intl.Segmenter
    ? Array.from(new Intl.Segmenter().segment(s), (g) => g.segment)
    : Array.from(s);
}

function lettersClipDefs(L, data, seed) {
  const { pxMm: p, k } = L;
  const W = L.cardMm.w;
  const H = L.cardMm.h;
  const shown = lettersLines(data, W, H);
  const FAMILY = pickLetterFont(data);
  const M = LETTERS_M * k;
  const X = LETTERS_X * k;
  const lh = (H - 2 * M) / shown.length; // 行間0で等分
  const targetW = W - 2 * X;
  const fontAttr = `'${FAMILY}', 'Arial Black', Arial, sans-serif`;

  measureCtx.font = `100px "${FAMILY}", "Arial Black", Arial, sans-serif`;
  // 基準の大文字高（上下が平らな字）
  const ref = measureCtx.measureText('H');
  const refH = ref.actualBoundingBoxAscent + ref.actualBoundingBoxDescent;
  const texts = shown.map((t, i) => {
    const m = measureCtx.measureText(t);
    const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    if (!inkW || !refH) return '';
    // 描画はx=0,y=0（ベースライン）: インクはx∈[-left, right], y∈[-ascent, descent]
    const sx = (targetW * p) / inkW;
    const top = (M + lh * i) * p;
    const bandH = lh * p + (i < shown.length - 1 ? LETTERS_SEAM_PX : 0);
    let prefix = '';
    return graphemes(t).map((ch) => {
      prefix += ch;
      const g = measureCtx.measureText(ch);
      const gW = g.actualBoundingBoxLeft + g.actualBoundingBoxRight;
      const gH = g.actualBoundingBoxAscent + g.actualBoundingBoxDescent;
      if (!(gW > 0) || !(gH > 0)) return ''; // 空白
      // この字の原点x = ここまでの送り幅（カーニング込み） − この字単体の送り幅
      const x = measureCtx.measureText(prefix).width - g.width;
      const full = gH >= LETTERS_FULL_RATIO * refH;
      const sy = bandH / (full ? gH : refH);
      const asc = full ? g.actualBoundingBoxAscent : ref.actualBoundingBoxAscent;
      const tx = X * p + sx * (m.actualBoundingBoxLeft + x);
      const ty = top + sy * asc;
      return `<text transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})"
    font-family="${fontAttr}" font-size="100">${escapeHtml(ch)}</text>`;
    }).join('');
  }).join('');
  return `
  <svg width="0" height="0" style="position:absolute">
    <defs><clipPath id="letters-clip-${seed}" clipPathUnits="userSpaceOnUse">${texts}</clipPath></defs>
  </svg>`;
}

// デザインごとの矩形・クリップ。
// 戻り値: { video, caption (px), clip (動画ボックスのclip-path値|null),
//           videoInner (カバークロップ用の内側矩形|null),
//           vars (窓のルート要素に渡すCSS変数 {名前: 値}|null。寸法や色をCSSへ渡す) }
// lettersのclipは<clipPath>参照で、本体はrenderDecorが同じseedで埋める
export function designLayout(name, L, data, seed) {
  const { pxMm: p, k } = L;
  const W = L.cardMm.w;
  const H = L.cardMm.h;
  const base = () => {
    // 動画を上、キャプションを下に。キャプション帯はCAP_MIN〜CAP_MAXに収め、
    // 余りは上下の余白に等分（148×100ではぴったり埋まり余白はPADのまま）
    const pad = PAD * k;
    const gap = GAP * k;
    const innerW = W - 2 * pad;
    const innerH = H - 2 * pad;
    const { vw, vh } = fitVideo(innerW, innerH - gap - CAP_MIN * k);
    const capH = Math.max(1, Math.min(innerH - vh - gap, CAP_MAX * k));
    const top = pad + (innerH - (vh + gap + capH)) / 2;
    const left = (W - vw) / 2;
    return {
      video: rectPx(p, left, top, vw, vh),
      caption: rectPx(p, left, top + vh + gap, vw, capH),
      clip: null,
      videoInner: null,
      vars: null,
    };
  };

  switch (name) {
    case 'stamp': {
      const d = base();
      d.clip = `path('${stampPath(d.video.w, d.video.h, PERF.r * k * p, PERF.step * k * p)}')`;
      return d;
    }
    case 'airmail': {
      // 縁の赤青ストライプ分だけコンテンツを内側に寄せ、動画は中央に置く。
      // キャプションはコンテンツ領域全体に広げ、CSS（.design-airmail）が
      // タイトルを上余白の中央揃え・メタを下余白に振り分ける。
      // 動画の上下にはタイトル/メタ用の帯（AIRMAIL_TEXT）を必ず残す
      const pad = AIRMAIL_PAD * k;
      const innerW = W - 2 * pad;
      const innerH = H - 2 * pad;
      const { vw, vh } = fitVideo(innerW, innerH - 2 * AIRMAIL_TEXT * k);
      return {
        video: rectPx(p, (W - vw) / 2, (H - vh) / 2, vw, vh),
        caption: rectPx(p, pad, pad, innerW, innerH),
        clip: null,
        videoInner: null,
        vars: null,
      };
    }
    case 'fullbleed': {
      // 四辺同じ細い紙マージンを残して動画を大きく敷く（16:9をカバーで中央クロップ）。
      // キャプションは余白の帯に書く: タイトル=左上、時刻=右上、地名=右下。
      // 文字の配置はCSS（.design-fullbleed）が帯の高さ（--band = pad）に合わせて行う
      const pad = FULLBLEED_PAD * k;
      const vw = W - 2 * pad;
      const vh = H - 2 * pad;
      return {
        video: rectPx(p, pad, pad, vw, vh),
        caption: rectPx(p, pad, 0, vw, H),
        clip: null,
        videoInner: coverRect(p, vw, vh),
        vars: { '--band': `${pad * p}px` },
      };
    }
    case 'letters': {
      // 動画をはがき全面に敷き、地名の文字マスク越しにだけ見せる。
      // 地名だけが主役で、タイトル/時刻は出さない（CSS .design-letters がキャプションを隠す）
      return {
        video: rectPx(p, 0, 0, W, H),
        caption: rectPx(p, 0, 0, W, H),
        videoInner: coverRect(p, W, H),
        clip: `url(#letters-clip-${seed})`,
        vars: null,
      };
    }
    case 'border': {
      // ひし形の縁の内側いっぱいに角丸の動画を敷く（カバークロップ）。すき間はあけず、
      // ひし形の内側の頂点が動画の縁に接する。
      // 地名は装飾層（borderSvg）が動画の上に筆記体で斜めに書く。
      // タイトル/時刻は出さない（CSS .design-border がキャプションを隠す）
      const g = borderGeom(L);
      const x = g.sx;
      const y = g.sy;
      const vw = W - 2 * x;
      const vh = Math.max(1, H - 2 * y);
      return {
        video: rectPx(p, x, y, vw, vh),
        caption: rectPx(p, x, y, vw, vh),
        clip: `inset(0 round ${(BORDER_RADIUS * k * p).toFixed(1)}px)`,
        videoInner: coverRect(p, vw, vh),
        vars: null,
      };
    }
    case 'blob': {
      // はがき全面が色地（CSS .design-blob が --poster-bg を紙に乗せる）。
      // 動画は、はがきいっぱいの有機的な形（動画ごとにランダム。blobPath）でだけ見せる:
      // 動画ボックス=余白を除いた全面、クリップ=その中に描いた閉曲線。
      // 文字は左上の角（時刻+タイトル、CSS）と右下の角（地名、blobSvg）に置き、
      // 形のほうがそれをよける
      const m = BLOB_M * k;
      const vw = Math.max(1, W - 2 * m);
      const vh = Math.max(1, H - 2 * m);
      const tx = BLOB_TEXT_X * k;
      const ty = BLOB_TEXT_Y * k;
      return {
        video: rectPx(p, m, m, vw, vh),
        caption: rectPx(p, tx, ty, W - 2 * tx, H - 2 * ty),
        clip: `path('${blobPath(L, data)}')`,
        videoInner: coverRect(p, vw, vh),
        vars: null,
      };
    }
    case 'softframe': {
      // 動画をはがきほぼ全面に敷き、その上に色枠を乗せる。枠・タブの形はCSSが
      // 文字の実寸なりに作る（タイトル=左上のタブ、地名と時刻=右下のタブ）ので、
      // ここは帯幅・角丸の寸法と色を渡すだけ。色はframeWindowが映像の代表色から
      // 作って data.colors に入れる（frameColor.js）
      const mm = (v) => `${v * k * p}px`;
      const inset = Math.max(0, SOFT.border - SOFT.under) * k;
      const vw = W - 2 * inset;
      const vh = H - 2 * inset;
      const colors = data?.colors || SOFT_FALLBACK;
      return {
        video: rectPx(p, inset, inset, vw, vh),
        caption: rectPx(p, 0, 0, W, H),
        clip: null,
        videoInner: coverRect(p, vw, vh),
        vars: {
          '--sf-b': mm(SOFT.border),
          '--sf-hole': mm(SOFT.hole),
          '--sf-r': mm(SOFT.tab),
          '--sf-px': mm(SOFT.padX),
          '--sf-py': mm(SOFT.padY),
          '--sf-color': colors.frame,
          '--sf-ink': colors.ink,
        },
      };
    }
    default:
      return base();
  }
}

// --- border / blob 共通 ---

// 地名を「主役の1語」と「残り」に分ける: "Dubai, United Arab Emirates"
// → ["Dubai", "United Arab Emirates"]。カンマがなければ全体が主役
function splitPlace(data) {
  const parts = (data?.locationName || '').split(',').map((s) => s.trim()).filter(Boolean);
  return [parts[0] || 'Somewhere', parts.slice(1).join(', ')];
}

function hashStr(s) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

// 動画ごとに決定的な抽選（re-renderで変わらない）。saltで用途ごとに独立させる
function pickBy(list, data, salt) {
  return list[hashStr(`${data?.videoId || ''}${salt}`) % list.length];
}

// --- border: ひし形の縁取り + 筆記体の地名 ---
// 縁の帯幅の目標 / 動画の角丸 (mm, k=1)
const BORDER_BAND = 5;
const BORDER_RADIUS = 2.5;
// 縁の色はblobの地色と同じ --poster-bg（サムネイルの代表色の反対色。frameWindow.jsが設定）。
// これはサムネイルが読めなかったときの代わりの色で、動画ごとに1色
const BORDER_COLORS = ['#d9482b', '#2c5aa0', '#2f7d5b', '#d7a11e', '#c2456e'];
// 地名の筆記体。SCRIPT_FONTS_EXT はアクセント付きラテン文字（ę, ī 等）も持つ書体で、
// ASCII以外を含む地名はこちらだけから選ぶ（字が欠けて別書体が混ざるのを避ける）
const SCRIPT_FONTS = [
  { family: 'Damion', weight: 400 },
  { family: 'Dancing Script', weight: 700 },
  { family: 'Pacifico', weight: 400 },
];
const SCRIPT_FONTS_EXT = SCRIPT_FONTS; // 今の3書体はどれもlatin-extを持つ
// 地名は動画枠から左右に少しはみ出す大きさにする（インクの実寸で合わせる）:
// はみ出し量 (片側 mm, k=1。ひし形の間の紙の切れ込み（深さ=帯幅の半分）に収まる程度) /
// 傾き (度) / 動画の高さに対する文字の中心位置（ベースラインより上のインクの中心。
// 文字が大きくて上下に収まらないときは収まる位置まで中央へ寄せる）。
// 歯止めは2つ: 「傾けた文字の箱が動画の高さを超えない」と、下の SCRIPT_XH。
// どちらかに当たる短い地名は左右にはみ出さない。
// 文字はひし形の下の層に描く: 動画枠の外へ出た分は紙の切れ込みにだけ見え、
// ひし形の上には乗らない
const SCRIPT_OVER = 2;
const SCRIPT_TILT = -7;
const SCRIPT_CY = 0.68;
// 小文字の背の高さ（x-height）の上限。動画の高さに対する割合。
// 短い地名（"Taipei"）を枠幅まで広げると字が巨大になって映像が隠れるので、ここで頭打ちにする
// （そのぶん短い地名は枠まで届かない）
const SCRIPT_XH = 0.17;
const SCRIPT_INK = '#f1e7d0'; // 生成り（真っ白だと映像から浮く）

// blob: 動画の形が使える範囲の四辺の余白 (mm, k=1)
const BLOB_M = 3;
// blob: 文字ブロックの左右・上下の余白 (mm, k=1)
const BLOB_TEXT_X = 6;
const BLOB_TEXT_Y = 5;
// blob: 左上の文字ブロック（時刻1行 + タイトル最大2行）の幅（文字領域の幅に対する比）と
// 高さ (mm, k=1)。CSS .design-blob の .win-title の幅・行数と対で管理
const BLOB_TITLE_W = 0.44;
const BLOB_TITLE_H = 11.5;
// blob: 地名の書体・太さ / 文字サイズ上限 (mm, k=1) / 地名に使える幅（はがき幅に対する比）/
// 小文字の背の高さ（文字サイズに対する比。形がよける範囲の計算用）
const BLOB_FONT = 'Poppins';
const BLOB_WEIGHT = 600;
const BLOB_HERO_MAX = 13.5;
const BLOB_HERO_W = 0.48;
const BLOB_ASCENT = 0.78;
// blob: 地名の残り（国名など）の小さな行の文字サイズ / 字間（文字サイズ比）/
// 主役との行送り (mm, k=1)
const BLOB_REST = 2.3;
const BLOB_REST_SPACING = 0.18;
const BLOB_REST_LEAD = 6.5;
// blob: 動画の形（blobPath）。
// 形と文字のあいだにあける余白 (mm, k=1) / 輪郭の制御点の数 /
// 土台のスーパー楕円の指数の範囲（2=楕円、大きいほど角ばって面積が増える）/
// 土台に対する半径の比の中心値と上限 / 半径をうねらせる波 [1周あたりの山の数, 振幅]
const BLOB_GAP = 2;
const BLOB_POINTS = 20;
const BLOB_EXP = [2.6, 3.6];
const BLOB_FILL = 0.93;
const BLOB_FILL_MAX = 0.985;
const BLOB_WAVES = [[2, 0.05], [3, 0.035], [5, 0.015]];
// 文字をよけた結果でも、土台の半径のこの比より内側には凹ませない（形が潰れるのを防ぐ）
const BLOB_MIN = 0.25;

// デザイン専用の書体（キャプションのローテには入れない）。
// main.jsがここから<link>を組み立て、初回の実測に間に合うよう先読みする
export const DESIGN_FONTS = [
  ...LETTER_FONTS.map((family) => ({ family, weight: 400 })),
  ...SCRIPT_FONTS,
  { family: BLOB_FONT, weight: BLOB_WEIGHT },
];

// 縁のひし形のマス目: 帯幅 BORDER_BAND に最も近い整数個で各辺にぴったり収める。
// 縦横でマスの大きさ (sx, sy) がわずかに異なりうるが、角のマスは両辺で共有する
function borderGeom(L) {
  const b = BORDER_BAND * L.k;
  const nx = Math.max(4, Math.round(L.cardMm.w / b));
  const ny = Math.max(4, Math.round(L.cardMm.h / b));
  return { nx, ny, sx: L.cardMm.w / nx, sy: L.cardMm.h / ny };
}

// 縁のひし形（頂点どうしが接する1列）と、動画の上に斜めに書く筆記体の地名。
// video = designLayoutのborderの動画矩形(px)。座標=mm
function borderSvg(L, data, video) {
  const { pxMm: p, k } = L;
  const W = L.cardMm.w;
  const H = L.cardMm.h;
  const { nx, ny, sx, sy } = borderGeom(L);
  const f = (v) => v.toFixed(2);
  const cells = [];
  for (let i = 0; i < nx; i++) cells.push([i, 0], [i, ny - 1]);
  for (let j = 1; j < ny - 1; j++) cells.push([0, j], [nx - 1, j]);
  const d = cells.map(([i, j]) => {
    const cx = (i + 0.5) * sx;
    const cy = (j + 0.5) * sy;
    return `M ${f(cx)} ${f(cy - sy / 2)} L ${f(cx + sx / 2)} ${f(cy)} `
      + `L ${f(cx)} ${f(cy + sy / 2)} L ${f(cx - sx / 2)} ${f(cy)} Z`;
  }).join(' ');

  // 全部大文字の地名（"CANARY ISLANDS"）は筆記体だと字がつながらず読みにくいので、
  // 単語の頭だけ大文字に直す
  let [name] = splitPlace(data);
  if (name === name.toUpperCase() && name !== name.toLowerCase()) {
    name = name.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());
  }
  const { family, weight } = pickBy(/^[\x20-\x7e]*$/.test(name) ? SCRIPT_FONTS : SCRIPT_FONTS_EXT, data, 'script');
  measureCtx.font = `${weight} 100px "${family}", cursive`;
  // インクの実寸 (em)。送り幅だと筆記体の入り/抜きの余白のぶん、はみ出し量が字によって変わる
  const m = measureCtx.measureText(name);
  const inkL = m.actualBoundingBoxLeft / 100;
  const inkR = m.actualBoundingBoxRight / 100;
  const inkUp = m.actualBoundingBoxAscent / 100;
  const inkDown = m.actualBoundingBoxDescent / 100;
  const inkW = inkL + inkR;
  const inkH = inkUp + inkDown;
  const xh = measureCtx.measureText('x').actualBoundingBoxAscent / 100;
  const vw = video.w / p;
  const vh = video.h / p;
  const tilt = (Math.abs(SCRIPT_TILT) * Math.PI) / 180;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  // 傾けると水平方向の幅が cos 倍に縮むので、そのぶん大きくしておく
  const targetW = (vw + 2 * SCRIPT_OVER * k) / cos;
  // 傾けたインクの箱の高さ (em)。これが動画の高さを超えない大きさまで
  const boxH = inkH * cos + inkW * sin;
  const maxFs = boxH > 0 ? vh / boxH : vh / 2;
  const capFs = xh > 0 ? (vh * SCRIPT_XH) / xh : maxFs;
  const fs = Math.min(maxFs, capFs, inkW > 0 ? targetW / inkW : maxFs);
  // 縦位置はベースラインより上のインクだけで決める（その中心を (cx, cy) に置き、そこを軸に傾ける）。
  // 下に伸びる字（p, j, g）の足まで含めて中心を取ると、足のある地名だけ全体が上にずれる。
  // cy は好みの位置から、傾けた箱（足も含む）が動画の上下に収まる範囲へ寄せる
  const up = ((inkUp / 2) * cos + (inkW / 2) * sin) * fs;
  const down = ((inkUp / 2 + inkDown) * cos + (inkW / 2) * sin) * fs;
  const cx = (video.x + video.w / 2) / p;
  const cy = video.y / p + Math.min(Math.max(vh * SCRIPT_CY, up), vh - down);
  const x0 = cx - ((inkR - inkL) / 2) * fs;
  const y0 = cy + (inkUp / 2) * fs;
  const size = `width="${W * p}" height="${H * p}" viewBox="0 0 ${W} ${H}"`;
  // 筆記体は生成りのベタ塗り。影はつけない（フラットな印刷物の見た目にする）。
  // 文字 → ひし形の順に描く（ひし形が上）
  return `
  <svg style="position:absolute; inset:0" ${size}>
    <text x="${f(x0)}" y="${f(y0)}"
          transform="rotate(${SCRIPT_TILT} ${f(cx)} ${f(cy)})"
          font-family="'${family}', cursive" font-weight="${weight}" font-size="${f(fs)}"
          fill="${SCRIPT_INK}">${escapeHtml(name)}</text>
    <path d="${d}" style="fill:var(--poster-bg, ${pickBy(BORDER_COLORS, data, 'border')})"/>
  </svg>`;
}

// blobの地名の組み（mm）: 右下に主役の1語を大きく小文字で、その下に残り（国名など）を
// 小さな字間広めの大文字で。右端揃え。主役は使える幅に収まるよう文字サイズを実測で決める。
// 描画（blobSvg）と、動画の形がよける範囲（blobPath）の両方がこれを使う
function blobText(L, data) {
  const { k } = L;
  const W = L.cardMm.w;
  const H = L.cardMm.h;
  const [name, rest] = splitPlace(data);
  const hero = name.toLowerCase();
  const restText = rest.toUpperCase();
  measureCtx.font = `${BLOB_WEIGHT} 100px "${BLOB_FONT}", "Hiragino Sans", sans-serif`;
  const adv = measureCtx.measureText(hero).width / 100; // 送り幅 (em)
  const fs = Math.min(BLOB_HERO_MAX * k, adv ? (BLOB_HERO_W * W) / adv : BLOB_HERO_MAX * k);
  const restFs = BLOB_REST * k;
  const restW = restText
    ? (measureCtx.measureText(restText).width / 100 + BLOB_REST_SPACING * restText.length) * restFs
    : 0;
  const base = H - (BLOB_TEXT_Y + 1) * k; // いちばん下の行のベースライン
  return {
    hero,
    restText,
    fs,
    restFs,
    heroW: adv * fs,
    restW,
    right: W - BLOB_TEXT_X * k,
    base,
    heroBase: base - (restText ? BLOB_REST_LEAD * k : 0),
  };
}

// 文字色は--poster-ink（frameWindow.jsが設定）。座標=mm
function blobSvg(L, data) {
  const { pxMm: p } = L;
  const W = L.cardMm.w;
  const H = L.cardMm.h;
  const t = blobText(L, data);
  const fontAttr = `'${BLOB_FONT}', 'Hiragino Sans', sans-serif`;
  const f = (v) => v.toFixed(2);
  const ink = 'style="fill:var(--poster-ink, #f4efe4)"';
  return `
  <svg style="position:absolute; inset:0" width="${W * p}" height="${H * p}"
       viewBox="0 0 ${W} ${H}" text-anchor="end" font-family="${fontAttr}"
       font-weight="${BLOB_WEIGHT}">
    <text x="${f(t.right)}" y="${f(t.heroBase)}"
          font-size="${f(t.fs)}" ${ink}>${escapeHtml(t.hero)}</text>
    ${t.restText ? `
    <text x="${f(t.right)}" y="${f(t.base)}" font-size="${f(t.restFs)}"
          letter-spacing="${f(BLOB_REST_SPACING * t.restFs)}" ${ink}>${escapeHtml(t.restText)}</text>` : ''}
  </svg>`;
}

// 種つきの擬似乱数（mulberry32）。同じ種なら同じ列 → 同じ動画はいつも同じ形
function seededRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 点(cx,cy)から方向(dx,dy)へ伸ばした半直線が矩形[x0,y0,x1,y1]に入るまでの距離。
// 当たらなければInfinity
function rayEnter(cx, cy, dx, dy, [x0, y0, x1, y1]) {
  let t0 = 0;
  let t1 = Infinity;
  for (const [o, d, lo, hi] of [[cx, dx, x0, x1], [cy, dy, y0, y1]]) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return Infinity;
      continue;
    }
    const a = (lo - o) / d;
    const b = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) return Infinity;
  }
  return t0;
}

// blobの動画の形: 有機的な閉曲線のパス（動画ボックス基準のpx）。動画ごとに決定的なランダム。
// 作り方:
//   1. 土台 = 動画ボックスに内接するスーパー楕円（指数をランダムに。角の張り具合が変わる）
//   2. 中心からの半径を、周波数の低い波の重ね合わせ（位相ランダム）でゆるくうねらせる
//   3. 文字の矩形（左上の時刻+タイトル、右下の地名）に入る向きは、その手前まで半径を縮める
//   4. 等角度に並べた制御点をCatmull-Romスプラインでなめらかにつなぐ
function blobPath(L, data) {
  const { pxMm: p, k } = L;
  const W = L.cardMm.w;
  const H = L.cardMm.h;
  const m = BLOB_M * k;
  const cx = W / 2;
  const cy = H / 2;
  const rx = Math.max(1, W / 2 - m);
  const ry = Math.max(1, H / 2 - m);
  const rnd = seededRandom(hashStr(`${data?.videoId || ''}blob`));
  const exp = BLOB_EXP[0] + rnd() * (BLOB_EXP[1] - BLOB_EXP[0]);
  const waves = BLOB_WAVES.map(([freq, amp]) => [freq, amp, rnd() * 2 * Math.PI]);
  const step = (2 * Math.PI) / BLOB_POINTS;
  const rot = rnd() * step;

  // 形がよける矩形 (mm, はがき基準)。余白 BLOB_GAP ぶん広げておく
  const t = blobText(L, data);
  const tx = BLOB_TEXT_X * k;
  const ty = BLOB_TEXT_Y * k;
  const keep = [
    [tx, ty, tx + BLOB_TITLE_W * (W - 2 * tx), ty + BLOB_TITLE_H * k],
    [t.right - t.heroW, t.heroBase - BLOB_ASCENT * t.fs, t.right, H],
    ...(t.restText ? [[t.right - t.restW, t.base - t.restFs, t.right, H]] : []),
  ].map(([x0, y0, x1, y1]) => {
    const g = BLOB_GAP * k;
    return [x0 - g, y0 - g, x1 + g, y1 + g];
  });
  const allowed = (th) => Math.min(
    ...keep.map((r) => rayEnter(cx, cy, Math.cos(th), Math.sin(th), r)),
  );

  const pts = [];
  for (let i = 0; i < BLOB_POINTS; i++) {
    const th = rot + i * step;
    const c = Math.abs(Math.cos(th)) / rx;
    const s = Math.abs(Math.sin(th)) / ry;
    const base = (c ** exp + s ** exp) ** (-1 / exp);
    const fill = Math.min(
      BLOB_FILL_MAX,
      BLOB_FILL + waves.reduce((sum, [freq, amp, ph]) => sum + amp * Math.sin(freq * th + ph), 0),
    );
    // 制御点のあいだで曲線が矩形にかからないよう、両隣との中間の向きも確かめる
    const r = Math.max(
      BLOB_MIN * base,
      Math.min(base * fill, allowed(th), allowed(th - step / 2), allowed(th + step / 2)),
    );
    pts.push([(cx + r * Math.cos(th) - m) * p, (cy + r * Math.sin(th) - m) * p]);
  }

  // 閉じたCatmull-Rom → 3次ベジェ
  const f = (v) => v.toFixed(1);
  const at = (i) => pts[(i + BLOB_POINTS) % BLOB_POINTS];
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < BLOB_POINTS; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += ` C ${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)}`
      + ` ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)}`
      + ` ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d} Z`;
}

// 丸消印 + 波線（切手デザイン用）。data からカメラ現地の地名・日付を入れる。
// 動画の右上角に少し重ねて置く（video = designLayoutのstampの動画矩形px）
function postmarkSvg(L, data, seed, video) {
  const { pxMm: p, k } = L;
  // 弧は下側30°を除く330°（全長約45mm）。フォント2.1mm固定で28文字まで入る。
  // textPathは弧からあふれた文字を描かないため、上限は弧長に合わせる
  const loc = escapeHtml((data?.locationName || 'Somewhere').toUpperCase().slice(0, 28));
  let day = '';
  let year = '';
  if (data?.timezone) {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric', timeZone: data.timezone,
      }).format(new Date());
      const m = parts.match(/^(\d+ \w+) (\d+)$/);
      day = (m?.[1] || '').toUpperCase();
      year = m?.[2] || '';
    } catch {}
  }
  const arcId = `pm-arc-${seed}`;
  // 148×100では動画右端145mm・上端3mmに対して left=108, top=2 だった配置を相対化
  const left = video.x + video.w - 37 * k * p;
  const top = video.y - 1 * k * p;
  // viewBox座標=mm。左に円形消印、右へ波線3本（はがき端でクリップされる）
  return `
  <svg style="position:absolute; left:${left}px; top:${top}px;
              transform:rotate(-6deg); overflow:visible;
              filter:drop-shadow(0 0 ${0.1 * k * p}px rgba(249,244,244,0.55))"
       width="${45 * k * p}" height="${26 * k * p}" viewBox="0 0 45 26">
    <g fill="none" stroke="${INK_BLUE}" stroke-width="0.55">
      <circle cx="21" cy="13" r="10"/>
      <circle cx="21" cy="13" r="7"/>
      <path d="M31.5 9.5 c2.5 -1.2 5 1.2 7.5 0 s5 1.2 8 0"/>
      <path d="M31.8 13 c2.5 -1.2 5 1.2 7.5 0 s5 1.2 8 0"/>
      <path d="M31.5 16.5 c2.5 -1.2 5 1.2 7.5 0 s5 1.2 8 0"/>
    </g>
    <defs><path id="${arcId}" d="M 18.99 20.49 A 7.75 7.75 0 1 1 23.01 20.49"/></defs>
    <text font-size="2.1" font-weight="bold" fill="${INK_BLUE}"
          font-family="Helvetica, Arial, sans-serif" letter-spacing="0.2">
      <textPath href="#${arcId}" startOffset="50%" text-anchor="middle">${loc}</textPath>
    </text>
    ${day ? `
    <text x="21" y="12.6" text-anchor="middle" font-size="2.5" font-weight="bold" fill="${INK_BLUE}"
          font-family="Helvetica, Arial, sans-serif">${day}</text>
    <text x="21" y="15.8" text-anchor="middle" font-size="2.5" font-weight="bold" fill="${INK_BLUE}"
          font-family="Helvetica, Arial, sans-serif">${year}</text>` : `
    <g fill="none" stroke="${INK_BLUE}" stroke-width="0.55">
      <rect x="17.6" y="10.6" width="6.8" height="4.8" rx="0.4"/>
      <path d="M 17.8 10.9 L 21 13.3 L 24.2 10.9"/>
    </g>`}
  </svg>`;
}

// エアメールの縁の赤青ストライプ（W×H mmのはがき用）。
// すべての平行四辺形を完全な形で描く（端で切れない）。座標=mm。
// 帯幅 b、縞:余白=1:1。ブロック幅は目標 f0 に最も近い奇数個で各辺にぴったり収める:
// 縦帯は端の余白なし（(2n-1)f + b = H - b）、横帯は両端に余白 mH を持たせて
// 左右の端にぴったりはめない。148×100では f=92/9、縦5個・横7個・mH≈3.6mm で
// 従来の配置と一致する。縦横で f がわずかに異なりうるが同一辺内では均一。
// 帯は実物の封筒と同じ風車配置（上=左上角、右=右上角、下=右下角、左=左下角）。
// 下帯・左帯は上帯・右帯の180°回転。縦帯の傾きは左肩上がり。
// 個数がどちらも奇数なので、横帯=赤始まり・縦帯=青始まりで角をまたいで赤青が
// 完全に交互になる（180°回転側もそのまま成立）。
// パターンではなく明示的なpathなので位相合わせ不要・アンチエイリアスも効く。
function airmailSvg(L) {
  const { pxMm: p, k } = L;
  const W = L.cardMm.w;
  const H = L.cardMm.h;
  const b = AIRMAIL_BAND * k;
  const f0 = (92 / 9) * k;
  const mH = 0.35 * f0;
  // 長さ len に (2n-1) 個のブロック幅 f を奇数個 n でぴったり収める
  const fit = (len) => {
    // 目標個数 x=(len/f0+1)/2 に最も近い奇数 n=2m-1（m=round((x+1)/2)）
    const m = Math.max(1, Math.round((len / f0 + 3) / 4));
    const n = 2 * m - 1;
    return { n, f: len / (2 * n - 1) };
  };
  const v = fit(H - 2 * b);           // 縦帯（余白なし）
  const h = fit(W - 2 * b - 2 * mH);  // 横帯（両端に mH）
  const RED = '#de4430';
  const BLUE = '#2c3f7d';
  const blocks = [];
  for (let i = 0; i < h.n; i++) {
    const x = mH + i * 2 * h.f;
    const c = i % 2 ? BLUE : RED;
    const f = h.f;
    // 上帯（左端→右端-帯幅）と、その180°回転の下帯
    blocks.push(`<path d="M ${x} ${b} L ${x + b} 0 L ${x + b + f} 0 L ${x + f} ${b} Z" fill="${c}"/>`);
    blocks.push(`<path d="M ${W - x} ${H - b} L ${W - x - b} ${H} L ${W - x - b - f} ${H} L ${W - x - f} ${H - b} Z" fill="${c}"/>`);
  }
  for (let i = 0; i < v.n; i++) {
    const y = i * 2 * v.f;
    const c = i % 2 ? RED : BLUE;
    const f = v.f;
    // 右帯（上端→下端-帯幅）と、その180°回転の左帯。傾きは左肩上がり
    blocks.push(`<path d="M ${W - b} ${y} L ${W} ${y + b} L ${W} ${y + b + f} L ${W - b} ${y + f} Z" fill="${c}"/>`);
    blocks.push(`<path d="M ${b} ${H - y} L 0 ${H - y - b} L 0 ${H - y - b - f} L ${b} ${H - y - f} Z" fill="${c}"/>`);
  }
  return `
  <svg style="position:absolute; inset:0" width="${W * p}" height="${H * p}"
       viewBox="0 0 ${W} ${H}">${blocks.join('')}
  </svg>`;
}

// デザインごとの装飾DOM（.win-decorのinnerHTML）。座標はmm→px。
// D は同じデザインの designLayout() の結果（動画矩形に相対配置する装飾用）
export function renderDecor(name, L, data, seed, D) {
  switch (name) {
    case 'stamp':
      return postmarkSvg(L, data, seed, D.video);
    case 'letters':
      return lettersClipDefs(L, data, seed);
    case 'airmail':
      return airmailSvg(L);
    case 'softframe':
      // 枠の輪（内側が角丸の窓）。タブはキャプション側の要素が担う（styles.css）
      return '<div class="sf-ring"></div>';
    case 'border':
      return borderSvg(L, data, D.video);
    case 'blob':
      return blobSvg(L, data);
    default:
      return '';
  }
}
