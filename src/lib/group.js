import { sizeToMl } from './format.js';

/**
 * Agrupa las presentaciones de un mismo producto (mismo nombre + categoría)
 * para mostrarlas en una sola tarjeta con selector de tamaño.
 */
export function groupProducts(products) {
  const map = new Map();
  for (const p of products) {
    const key = `${p.category}::${p.name.trim().toUpperCase()}`;
    if (!map.has(key)) map.set(key, { key, name: p.name, category: p.category, variants: [] });
    map.get(key).variants.push(p);
  }
  const groups = [...map.values()];
  for (const g of groups) {
    g.variants.sort((a, b) => sizeToMl(a.presentation) - sizeToMl(b.presentation) || a.price - b.price);
    g.minPrice = Math.min(...g.variants.map((v) => v.price));
    g.featured = g.variants.some((v) => v.featured);
  }
  return groups;
}
