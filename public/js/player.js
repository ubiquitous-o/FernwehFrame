// YouTube IFrame Player API のラッパー（3窓・スロット汎用版）。
// 窓ごとのスロット要素に新規 YT.Player を作成し、PLAYING になったら resolve。
// 単一player + loadVideoById方式はbot検知に引っかかりやすいため毎回作り直す。

// onReadyが来るまでの上限。これを超えたら埋め込み自体が立ち上がっていない
// （モバイル/低速回線で正常動画を巻き込まない程度に余裕）
const READY_TIMEOUT = 12000;
// 生成からPLAYINGまでの上限。再生前広告のあいだプレイヤーはready後もUNSTARTEDのまま
// 動かない（広告は操作できないのでスキップ不可、15〜30秒）。ここで打ち切って別の動画に
// 行くと、次もまた広告で打ち切り…を繰り返して逆に遅くなる（実機で確認）。
// 広告が終わるまで待てる長さにする
const PLAYBACK_TIMEOUT = 45000;
// 状態イベントを取りこぼしたときの保険: この間隔でgetPlayerStateも見る
const STATE_POLL_MS = 1000;

const STATE_NAMES = {
  '-1': 'unstarted', 0: 'ended', 1: 'PLAYING', 2: 'paused', 3: 'buffering', 5: 'cued',
};

// スロット要素に新規 YT.Player を作る。PLAYING に遷移したら player を resolve。
// 失敗・タイムアウト時は内部で破棄してから reject。
// onEvent(name, ms) は診断用: 決着するまでの経過（ready / 状態遷移 / TIMEOUT / ERROR）を
// 生成開始からの経過msつきで通知する（Dキーのデバッグ表示が使う）
export function createPlayer(slotEl, videoId, onEvent = () => {}) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let player = null;
    let pollId = null;
    const t0 = performance.now();
    const emit = (name) => onEvent(name, performance.now() - t0);

    // 決着を1回だけ通す。タイマー類はここで必ず止める
    const settle = () => {
      if (settled) return false;
      settled = true;
      clearTimeout(readyTimeoutId);
      clearTimeout(playbackTimeoutId);
      clearInterval(pollId);
      return true;
    };

    const succeed = (eventName) => {
      if (!settle()) return;
      if (eventName) emit(eventName);
      resolve(player);
    };

    const fail = (eventName, message) => {
      if (!settle()) return;
      emit(eventName);
      console.warn(`${message}: ${videoId}`);
      destroyPlayer(player, slotEl);
      player = null;
      reject(new Error(message));
    };

    const readyTimeoutId = setTimeout(
      () => fail('TIMEOUT (no ready)', 'Player ready timeout'),
      READY_TIMEOUT,
    );
    const playbackTimeoutId = setTimeout(
      () => fail('TIMEOUT', 'Playback timeout'),
      PLAYBACK_TIMEOUT,
    );

    // プレーヤー用divを再生成（YT.Playerがこのdivをiframeに置換する）
    slotEl.innerHTML = '';
    const target = document.createElement('div');
    slotEl.appendChild(target);

    player = new YT.Player(target, {
      videoId,
      playerVars: {
        autoplay: 1,
        mute: 1,
        controls: 0,
        showinfo: 0,
        rel: 0,
        modestbranding: 1,
        iv_load_policy: 3,
        loop: 1,
        playlist: videoId,
        enablejsapi: 1,
        origin: location.origin,
        playsinline: 1,
        disablekb: 1,
        cc_load_policy: 0,
        fs: 0,
      },
      events: {
        onReady: (e) => {
          if (!settled) {
            emit('ready');
            clearTimeout(readyTimeoutId);
            // 映像は流れているのにPLAYINGのイベントが届かない場合の保険
            pollId = setInterval(() => {
              let state;
              try { state = e.target.getPlayerState(); } catch { return; }
              if (state === 1) succeed('PLAYING (poll)');
            }, STATE_POLL_MS);
          }
          e.target.mute();
          e.target.playVideo();
        },
        onStateChange: (e) => {
          // UNSTARTED=-1, ENDED=0, PLAYING=1, PAUSED=2, BUFFERING=3, CUED=5
          if (!settled) emit(STATE_NAMES[e.data] || `state ${e.data}`);
          if (e.data === 1) succeed();
          // 謎の自動pauseを検出したら即座に再開
          if (e.data === 2) {
            try { e.target.playVideo(); } catch {}
          }
        },
        onError: (e) => fail(`ERROR ${e.data}`, `Player error (code ${e.data})`),
      },
    });
  });
}

// playerを破棄してスロットを空に戻す。
export function destroyPlayer(player, slotEl) {
  if (player) {
    try { player.destroy(); } catch {}
  }
  slotEl.innerHTML = '';
}
