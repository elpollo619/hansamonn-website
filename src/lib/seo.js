/**
 * Text for <meta name="description">: search engines show about 155 characters, so longer
 * texts are cut at a word boundary and end with an ellipsis instead of mid-word.
 */
export function metaDescription(text, max = 155) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.–-]+$/, '')}…`;
}
