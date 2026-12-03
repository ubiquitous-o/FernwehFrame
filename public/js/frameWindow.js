// 1窓 = 1コントローラ。プレイヤー生成・プリロード・すりガラス遷移・リトライ・キャプション表示を担当。
// 動画スロットは表裏2枚: 定時切替の少し前にmain.jsがpreloadNext()を呼び、
// 裏スロットで次の動画をPLAYINGまで持っていく → 切替時はswapだけ（曇り時間が最短になる）。
// mm→px のレイアウト計算は layout.js（postcardLayout）に集約されており、
// ここでは返ってきた矩形をスタイルに流すだけ。
// 3窓それぞれが独立に動き、切替タイミングはmain.jsがスタガーさせる。
import { createPlayer, destroyPlayer } from './player.js';
import { fetchNext } from './videoPool.js';
import { setRectPx, postcardLayout } from './layout.js';
import { pickDesign, designLayout, renderDecor } from './designs.js';
import { frameColors } from './frameColor.js';
import { posterColors } from './thumbColor.js';

// YT embedが切替時に出すタイトル/ロゴ等のintro UIが消えるまで曇りで覆う時間
const POST_LOAD_HOLD_MS = 3700;
// ガラスが曇り切る/晴れるまでの時間。CSS変数 --frost-ms が唯一のソース。
const FROST_MS = parseFloat(
  getComputedStyle(document.documentElement).getPropertyValue('--frost-ms'),
) || 900;
const MAX_ATTEMPTS = 4;       // 1回の切替で試す動画数
// 定時切替前のプリロードで試す動画数。1本は広告込みで最長45秒（player.js）待つので、
// main.jsのPRELOAD_LEAD_MS（切替の何秒前に始めるか）に収まる回数にする
const PRELOAD_ATTEMPTS = 2;
const RETRY_DELAY_MS = 500;
const FAIL_RETRY_MS = 15000;  // 全滅時に再挑戦するまでの待ち
const CLOCK_TICK_MS = 30000;
// サムネイルの色解析（blobの地色・borderのひし形の色）を曇りの下で待つ上限。
// 普段はintro UI待ちの間に終わっている。超えたら既定色で晴らす
const POSTER_WAIT_MS = 1200;
const DEBUG_MAX_LINES = 18;   // Dキーのデバッグ表示に残す行数（窓ごと）

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (ms) => `${(ms / 1000).toFixed(1)}s`;

// YouTube API由来のタイトル等はHTMLエンティティ（&amp; &#39; 等）を含むことがある。
// textareaのinnerHTML→valueでデコードする（スクリプトは実行されない）
const entityDecoder = document.createElement('textarea');
function decodeEntities(s) {
  entityDecoder.innerHTML = s;
  return entityDecoder.value;
}

// キャプション用フォント（Google Fonts）。ポストカード1枚 = 1書体、切替ごとにランダム。
// このリストとDIGITAL_FONTSが唯一のソース：main.jsがここからcss2 URLを組み立てて<link>を注入する。
// Latin専用書体が多いため、日本語タイトルはフォールバック（Hiragino）で描画される。
export const FONTS = [
  // Expressive / Innovative
  'Sonsie One',
  // Expressive / Happy
  'Slackey',
  // Expressive / Business
  'Merriweather',
  'Roboto Flex',
  // Expressive / Fancy
  'Lobster',
  // Expressive / Artistic
  'Bitcount',
  'Permanent Marker',
  // Serif / Transitional
  'Newsreader',
  'Gilda Display',
  'Gupter',
  // Theme / Brush
  'Knewave',
  'Margarine',
  'Coming Soon',
  'Vampiro One',
  // Theme / Art Deco
  'Ribeye',
  // Theme / Tuscan
  'Sancreek',
  // Theme / Techno
  'Audiowide',
];

// softframeデザイン専用の書体: ドット・LCD・テクノ系の「デジタルっぽい」ものだけ。
// FONTSと重なってよい（Bitcount / Audiowide）。main.jsがFONTSと合わせてロードする。
// 3窓ともsoftframeでも被らず毎回変えられるよう、4書体以上を保つ
export const DIGITAL_FONTS = [
  'Bitcount',
  'Audiowide',
  'Orbitron',
  'Oxanium',
  'Share Tech Mono',
  'VT323',
  'Pixelify Sans',
  'DotGothic16', // 日本語も入っているドット書体（日本語タイトルもドットで出る）
];

// デザインごとの書体リスト。ここにないデザインはFONTSから選ぶ
const DESIGN_FONTS = { softframe: DIGITAL_FONTS };

// デザインの書体リストから、除外リスト（自窓の直前の書体＋他窓の現在の書体）を避けて選ぶ
function pickFont(design, exclude) {
  const list = DESIGN_FONTS[design] || FONTS;
  const pool = list.filter((f) => !exclude.includes(f));
  const from = pool.length ? pool : list;
  return from[Math.floor(Math.random() * from.length)];
}

export class FrameWindow {
  constructor(index, rootEl, getExcludeIds, getExcludeFonts, getExcludeDesigns) {
    this.index = index;
    this.rootEl = rootEl;
    this.cardEl = rootEl.querySelector('.win-card');
    this.apertureEl = rootEl.querySelector('.cal-aperture');
    this.videoBoxEl = rootEl.querySelector('.win-video-box');
    this.videoEls = [...rootEl.querySelectorAll('.win-video')];
    this.frontIdx = 0; // videoElsのうち今表になっているスロット
    this.titleEl = rootEl.querySelector('.win-title');
    this.titleTextEl = rootEl.querySelector('.win-title-text');
    this.locationEl = rootEl.querySelector('.win-location');
    this.timeEl = rootEl.querySelector('.win-time');
    this.metaEl = rootEl.querySelector('.win-meta');
    this.captionEl = rootEl.querySelector('.win-caption');
    this.decorEl = rootEl.querySelector('.win-decor');
    this.frostEl = rootEl.querySelector('.win-frost');
    this.debugEl = rootEl.querySelector('.win-debug');
    this.debugLines = [];
    this.getExcludeIds = getExcludeIds;
    this.getExcludeFonts = getExcludeFonts;
    this.getExcludeDesigns = getExcludeDesigns;

    this.player = null;
    this.current = null;      // 再生中の動画メタデータ
    this.preload = null;      // 裏スロットで待機中の { player, data, playingAt }
    this.preloadPromise = null; // 進行中のプリロード（切替時に完了を待つ）
    this.currentFont = null;  // このポストカードの現在の書体
    this.design = 'stamp';    // このポストカードの現在のデザイン
    this.decorData = null;    // 装飾用の動画メタ（地名・タイムゾーン）
    this.isSwitching = false;
    this.clockTimer = null;
    this.retryTimer = null;
    this.frostOffTimer = null;
    this.designKey = null;    // クリップ/装飾の再生成を省くためのキー
    this.designVars = [];     // 現在のデザインがルートに設定したCSS変数名
    this.lastL = null;        // 直近のpostcardLayout結果（デザイン切替時の再適用用）
  }

  // 画面px矩形とはがきサイズ(mm)を適用。内部レイアウトはlayout.jsが導出した矩形を流し込むだけ。
  applyRect(rect, cardMm) {
    setRectPx(this.rootEl, rect);
    const L = postcardLayout(rect, cardMm);
    this.lastL = L;
    setRectPx(this.cardEl, L.card);
    setRectPx(this.apertureEl, L.aperture);
    // デバッグ表示は額縁の開口の内側（左上）に収める。大きさは中身なり
    this.debugEl.style.left = `${L.aperture.x}px`;
    this.debugEl.style.top = `${L.aperture.y}px`;
    this.debugEl.style.maxWidth = `${L.aperture.w}px`;
    this.debugEl.style.maxHeight = `${L.aperture.h}px`;
    this.titleEl.style.fontSize = `${L.fontTitle}px`;
    this.metaEl.style.fontSize = `${L.fontMeta}px`;
    this.applyDesign();
  }

  // 現在のデザインの矩形・クリップ・装飾を適用。
  // クリップパスと装飾DOMはデザイン/サイズ/動画が変わったときだけ再生成
  // （キャリブレーションの移動連打対策）。
  applyDesign() {
    const L = this.lastL;
    if (!L) return;
    const D = designLayout(this.design, L, this.decorData, this.index);
    setRectPx(this.videoBoxEl, D.video);
    setRectPx(this.captionEl, D.caption);
    this.videoEls.forEach((el) => {
      if (D.videoInner) {
        setRectPx(el, D.videoInner);
      } else {
        ['left', 'top', 'width', 'height'].forEach((k) => el.style.removeProperty(k));
      }
    });

    // デザインがCSSへ渡す変数（fullbleed/lettersの帯高さ、softframeの寸法と色）。
    // 前のデザインの変数は残さない
    this.designVars.forEach((name) => this.rootEl.style.removeProperty(name));
    this.designVars = Object.keys(D.vars || {});
    this.designVars.forEach((name) => this.rootEl.style.setProperty(name, D.vars[name]));

    const key = `${this.design}|${L.card.w.toFixed(2)}x${L.card.h.toFixed(2)}|${this.current?.videoId || ''}`;
    if (key !== this.designKey) {
      this.designKey = key;
      // D.clipはclip-path値そのもの（stamp=path(...) / letters=url(#clipPath参照)）
      this.videoBoxEl.style.clipPath = D.clip || 'none';
      this.decorEl.innerHTML = renderDecor(this.design, L, this.decorData, this.index, D);
    }
  }

  // サムネイル由来の色（thumbColor.jsの結果）をCSS変数に流す:
  // --poster-bg = blobの地色 / borderのひし形の色、--poster-ink = blobの文字色。
  // nullなら外して各デザインの既定色に戻す
  setPoster(colors) {
    if (colors) {
      this.rootEl.style.setProperty('--poster-bg', colors.bg);
      this.rootEl.style.setProperty('--poster-ink', colors.ink);
    } else {
      this.rootEl.style.removeProperty('--poster-bg');
      this.rootEl.style.removeProperty('--poster-ink');
    }
  }

  // デザインを切り替えてrootElのクラスと矩形・装飾を更新
  setDesign(name) {
    this.rootEl.classList.remove(`design-${this.design}`);
    this.design = name;
    this.rootEl.classList.add(`design-${name}`);
    this.applyDesign();
  }

  // --- デバッグ表示（Dキー） ---
  // ロードの経過を窓ごとに記録する。常時記録しておき（textContentの更新だけで安い）、
  // 「遅い」と気づいてからDを押しても直近の経過が読めるようにする。
  // キオスク機ではDevToolsを開きにくいので、画面上で原因（タイムアウト連発/エラー/単に遅い）を見分ける用
  debug(msg) {
    this.debugLines.push(msg);
    if (this.debugLines.length > DEBUG_MAX_LINES) this.debugLines.shift();
    this.debugEl.textContent = this.debugLines.join('\n');
    console.debug(`[win${this.index}] ${msg}`);
  }

  // createPlayerのonEvent用: プレイヤー生成からの経過つきで1行ずつ記録
  playerEvent = (name, ms) => this.debug(`    ${secs(ms).padStart(5)} ${name}`);

  // --- すりガラス ---
  // アイドル時はbackdrop-filterを完全に外す（常時GPUコスト回避）。
  // 遷移中のみ .frost-on でblur(0)を持たせ、.active への変化をtransitionさせる。

  showFrost() {
    clearTimeout(this.frostOffTimer);
    this.frostEl.classList.add('frost-on');
    // blur(0)が適用されたフレームを挟んでからactiveにしないとtransitionが発火しない
    requestAnimationFrame(() => requestAnimationFrame(() => {
      this.frostEl.classList.add('active');
    }));
  }

  hideFrost() {
    this.frostEl.classList.remove('active');
    this.frostOffTimer = setTimeout(() => {
      this.frostEl.classList.remove('frost-on');
    }, FROST_MS + 100);
  }

  // --- キャプション ---

  stopClock() {
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
  }

  clearCaption() {
    this.stopClock();
    this.titleTextEl.textContent = '';
    this.locationEl.textContent = '';
    this.timeEl.textContent = '';
  }

  setCaption(data) {
    const exclude = [this.currentFont, ...this.getExcludeFonts()].filter(Boolean);
    this.currentFont = pickFont(this.design, exclude);
    console.log(`[win${this.index}] font: ${this.currentFont}`);
    this.captionEl.style.fontFamily = `'${this.currentFont}', 'Hiragino Sans', sans-serif`;
    this.titleTextEl.textContent = data.title || '';
    this.titleEl.title = data.title || '';
    this.locationEl.textContent = data.locationName || 'Somewhere';
    this.startClock(data.timezone);
  }

  startClock(timezone) {
    this.stopClock();
    if (!timezone) { this.timeEl.textContent = ''; return; }
    let fmt;
    try {
      // 消印風: "04 Aug 2026, 19:15"（カメラ現地の日付・時刻）
      fmt = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: false, timeZone: timezone,
      });
    } catch {
      this.timeEl.textContent = '';
      return;
    }
    const tick = () => { this.timeEl.textContent = fmt.format(new Date()); };
    tick();
    this.clockTimer = setInterval(tick, CLOCK_TICK_MS);
  }

  // --- 切替 ---

  frontEl() { return this.videoEls[this.frontIdx]; }
  backEl() { return this.videoEls[1 - this.frontIdx]; }

  // 裏スロットのプレイヤーを表に昇格し、旧表スロットを破棄する
  swapToBack(newPlayer) {
    destroyPlayer(this.player, this.frontEl());
    this.frontEl().classList.remove('win-front');
    this.frontIdx = 1 - this.frontIdx;
    this.frontEl().classList.add('win-front');
    this.player = newPlayer;
  }

  // 次の動画を裏スロットに事前ロードしてPLAYINGで待機させる。
  // main.jsが定時切替の少し前に呼ぶ。失敗したら別の動画でPRELOAD_ATTEMPTS回まで試し、
  // それでもだめならswitchNext側のインラインロードにフォールバックする。
  // 切替が始まったら（switchNextがこのPromiseを待っている）追加の試行はせず、
  // 残りはswitchNextのリトライに任せる
  preloadNext() {
    if (this.preload || this.preloadPromise || this.isSwitching) return;
    this.preloadPromise = (async () => {
      try {
        for (let attempt = 1; attempt <= PRELOAD_ATTEMPTS && !this.isSwitching; attempt++) {
          const data = await fetchNext(this.getExcludeIds());
          posterColors(data.videoId); // 色解析を先に走らせておく（結果はキャッシュされる）
          this.debug(`── ${new Date().toLocaleTimeString('en-GB')} preload ${attempt}/${PRELOAD_ATTEMPTS} ${data.videoId}`);
          try {
            const player = await createPlayer(this.backEl(), data.videoId, this.playerEvent);
            this.preload = { player, data, playingAt: performance.now() };
            frameColors(data.videoId); // softframe用の枠色を先に取っておく（結果はキャッシュされる）
            console.log(`[win${this.index}] preloaded "${data.title}"`);
            return;
          } catch (err) {
            console.warn(`[win${this.index}] preload attempt ${attempt} failed:`, err?.message || err);
          }
        }
        this.debug('  preload failed');
      } catch (err) {
        console.error(`[win${this.index}] preload fetchNext failed:`, err?.message || err);
      } finally {
        this.preloadPromise = null;
      }
    })();
  }

  // 次の動画へ切替。プリロード済みならswapだけ（曇り最短）、なければ曇りの下で
  // インラインロード。失敗したら別の動画でリトライ、全滅ならFAIL_RETRY_MS後に再挑戦。
  async switchNext() {
    if (this.isSwitching) return;
    this.isSwitching = true;
    clearTimeout(this.retryTimer);
    const t0 = performance.now();
    const at = () => `+${secs(performance.now() - t0)}`; // 切替開始からの経過
    this.debug(`── ${new Date().toLocaleTimeString('en-GB')} switch`);

    // ガラスが曇り切るのを待つ（曇りの途中は旧映像が透けている）
    this.showFrost();
    await sleep(FROST_MS + 100);
    this.clearCaption();

    // 進行中のプリロードがあれば完了を待って使う
    if (this.preloadPromise) await this.preloadPromise;

    let data;
    let holdMs; // intro UI（タイトル/ロゴ）が消えるまで曇ったまま待つ残り時間
    if (this.preload) {
      ({ data } = this.preload);
      holdMs = Math.max(0, POST_LOAD_HOLD_MS - (performance.now() - this.preload.playingAt));
      this.debug(`${at()} use preload ${data.videoId}`);
      this.swapToBack(this.preload.player);
      this.preload = null;
    } else {
      // インラインロード: 裏スロットに作って成功したらswap。
      // 旧映像は成功まで残す（失敗時は曇りの下で生き続け、再挑戦に持ち越す）
      let player = null;
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
          data = await fetchNext(this.getExcludeIds());
        } catch (err) {
          console.error(`[win${this.index}] fetchNext failed:`, err?.message || err);
          break;
        }
        this.debug(`${at()} try ${attempt}/${MAX_ATTEMPTS} ${data.videoId}`);
        try {
          player = await createPlayer(this.backEl(), data.videoId, this.playerEvent);
          break;
        } catch (err) {
          console.warn(`[win${this.index}] attempt ${attempt} failed:`, err?.message || err);
          await sleep(RETRY_DELAY_MS);
        }
      }
      if (!player) {
        this.debug(`${at()} ALL FAILED, retry in ${secs(FAIL_RETRY_MS)}`);
        this.isSwitching = false;
        this.retryTimer = setTimeout(() => this.switchNext(), FAIL_RETRY_MS);
        return;
      }
      holdMs = POST_LOAD_HOLD_MS;
      this.swapToBack(player);
    }

    data.title = decodeEntities(data.title || '');
    data.locationName = decodeEntities(data.locationName || '');
    this.current = data;
    console.log(`[win${this.index}] ▶ "${data.title}" (${data.channel})`);

    // intro UIが消えるまで曇ったまま待ち、デザインとキャプションを整えてからゆっくり晴らす。
    // 待つあいだにsoftframe用の枠色をサムネイルから作る（失敗しても必ず何かの色で返る）
    const poster = posterColors(data.videoId);
    const [colors] = await Promise.all([frameColors(data.videoId), sleep(holdMs)]);
    this.setPoster(await Promise.race([poster, sleep(POSTER_WAIT_MS).then(() => null)]));
    this.decorData = {
      locationName: data.locationName,
      timezone: data.timezone,
      videoId: data.videoId, // lettersの書体選択（動画ごとに決定的）に使う
      colors,                // softframeの枠色と文字色
    };
    this.setDesign(pickDesign([this.design, ...this.getExcludeDesigns()]));
    this.setCaption(data);
    this.hideFrost();
    this.debug(`${at()} shown`);
    this.isSwitching = false;
  }
}
