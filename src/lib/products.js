import { slugify } from './format.js';
import { CATEGORIES } from '../config/categories.js';

export const EMPTY_PRODUCT = {
  id: '',
  name: '',
  brand: 'Vonixx',
  presentation: '',
  category: CATEGORIES[0].id,
  price: 0,
  image: '',
  description: '',
  usage: [],
  dilution: '',
  precautions: '',
  needsReview: false,
  visible: true,
  featured: false,
};

/** Completa campos faltantes y corrige tipos (útil al importar JSON). */
export function sanitizeProduct(raw) {
  const p = { ...EMPTY_PRODUCT, ...raw };
  p.name = String(p.name || '').trim();
  p.presentation = String(p.presentation || '').trim();
  p.price = Math.max(0, Math.round(Number(String(p.price).replace(/\./g, '').replace(',', '.')) || 0));
  p.usage = Array.isArray(p.usage)
    ? p.usage.map(String).map((s) => s.trim()).filter(Boolean)
    : String(p.usage || '').split('\n').map((s) => s.trim()).filter(Boolean);
  p.visible = p.visible !== false;
  p.featured = !!p.featured;
  p.needsReview = !!p.needsReview;
  if (!CATEGORIES.some((c) => c.id === p.category)) p.category = CATEGORIES[0].id;
  if (!p.id) p.id = slugify(`${p.name} ${p.presentation}`) || `producto-${Date.now()}`;
  return p;
}

/** Acepta { products: [...] } o directamente un array. */
export function parseCatalogJson(text) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : data?.products;
  if (!Array.isArray(list)) throw new Error('El JSON no contiene una lista "products".');
  const seen = new Set();
  return list.map(sanitizeProduct).map((p) => {
    let id = p.id;
    let i = 2;
    while (seen.has(id)) id = `${p.id}-${i++}`;
    seen.add(id);
    return { ...p, id };
  });
}

export function uniqueId(base, products, currentId) {
  let id = slugify(base) || `producto-${Date.now()}`;
  const taken = new Set(products.filter((p) => p.id !== currentId).map((p) => p.id));
  let candidate = id;
  let i = 2;
  while (taken.has(candidate)) candidate = `${id}-${i++}`;
  return candidate;
}
