/**
 * Short key of a German page text, e.g. textKey('Unterkunft finden') -> '1x2k9qa'. The language
 * files are keyed by the German text (src/i18n/texts/<language>.json); the build replaces those
 * keys with these short ones, so a visitor downloads each translation without its German text.
 * Line breaks and double spaces in the German text do not matter.
 */
export const normalizeText = (s) => s.replace(/\s+/g, ' ').trim();

export function textKey(text) {
  const s = normalizeText(text);
  let h = 0x811c9dc5; // FNV-1a, 32 bit
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
