/** 1150 -> "$ 1.150" (formato uruguayo, sin decimales) */
export function formatUYU(value) {
  const n = Math.round(Number(value) || 0);
  return '$ ' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Normaliza texto para búsquedas: minúsculas y sin tildes. */
export function normalize(text = '') {
  return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function slugify(text = '') {
  return normalize(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** "500 ml" -> 500, "1,5 L" -> 1500 (para ordenar presentaciones). */
export function sizeToMl(presentation = '') {
  const m = String(presentation).match(/(\d+(?:[.,]\d+)?)\s*(ml|l)\b/i);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const n = parseFloat(m[1].replace(',', '.'));
  return m[2].toLowerCase() === 'l' ? n * 1000 : n;
}
