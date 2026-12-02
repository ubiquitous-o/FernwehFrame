// HTMLの文字参照（&amp; &#39; &quot; など）を元の文字に戻す。
// YouTube Data API の search は、題名とチャンネル名をHTMLエスケープ済みで返すため。
// 収集側（Node）専用。NGワード判定・地名の辞書マッチ・Gemini・videos.json への保存を
// すべて戻した文字で行うために使う（本家 Fernweh の public/js/entities.js と同じ処理）。
const NAMED = new Map([
  ['amp', '&'], ['lt', '<'], ['gt', '>'], ['quot', '"'], ['apos', "'"],
]);

// 1回だけ戻す（"&amp;lt;" は "&lt;" になり、"<" までは戻さない）。知らない名前はそのまま残す
export function decodeEntities(text) {
  if (typeof text !== 'string' || !text.includes('&')) return text;
  return text.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-z]+));/g, (match, dec, hex, name) => {
    if (name) return NAMED.get(name) ?? match;
    const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}
