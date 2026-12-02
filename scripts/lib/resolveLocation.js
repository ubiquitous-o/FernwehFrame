// Gemini結果 → 辞書座標 or Nominatim → タイトル/チャンネル辞書マッチ、の3段階解決。
// Geminiは説明文まで読んで答えるので先に使う。辞書は、Geminiが地名を返さなかったとき・
// 使えないときの控え。
import { LOCATION_COORDS, extractLocationFromDict } from './locations.js';
import { geocode } from './geocode.js';

/**
 * 動画の地名を解決する。
 * @param {string|null} geminiName - Gemini APIの抽出結果
 * @param {string} title
 * @param {string} channel
 * @returns {Promise<{coords: [number, number], name: string}|null>}
 */
export async function resolveLocation(geminiName, title, channel) {
  // ① Geminiが地名を返した場合
  if (geminiName) {
    // 辞書に一致すればその座標
    if (LOCATION_COORDS[geminiName]) {
      return { coords: LOCATION_COORDS[geminiName], name: geminiName };
    }
    // 辞書にない → Nominatimでジオコーディング
    const coords = await geocode(geminiName);
    if (coords) return { coords, name: geminiName };
  }

  // ② フォールバック: タイトルから辞書マッチ（自動学習語の条件は題名＋チャンネル名で見る）
  const context = `${title} ${channel || ''}`;
  const titleDict = extractLocationFromDict(title, context);
  if (titleDict) return titleDict;

  // ③ フォールバック: チャンネル名から辞書マッチ
  if (channel) {
    const chDict = extractLocationFromDict(channel, context);
    if (chDict) return chDict;
  }

  return null;
}
