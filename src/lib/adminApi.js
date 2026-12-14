import { cacheImage } from './imageCache.js';

const BASE = '/api/admin';

async function call(action, { method = 'GET', pin, body } = {}) {
  const res = await fetch(`${BASE}?action=${action}`, {
    method,
    headers: {
      ...(pin ? { 'x-admin-pin': pin } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json() : null;
  if (!res.ok || !isJson) {
    const err = new Error(data?.error || `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/** ¿Hay API de publicación disponible y configurada? */
export async function getStatus() {
  try {
    const s = await call('status');
    return { available: true, ...s };
  } catch {
    return { available: false, configured: false };
  }
}

export const apiLogin = (pin) => call('login', { method: 'POST', pin });
export const apiGetProducts = (pin) => call('products', { pin });

// Hash corto (FNV-1a) para nombrar archivos y evitar fotos viejas en caché.
function shortHash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).padStart(6, '0').slice(-6);
}

const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

/**
 * Publica el catálogo: sube cada foto nueva (data URL) como archivo en
 * public/products/ y hace UN solo commit con products.json actualizado.
 */
export async function publishCatalog({ pin, products, baseSha, force = false, message, onProgress = () => {} }) {
  // 1. Fotos nuevas, sin repetir (la misma foto en varias presentaciones se sube una vez)
  const pending = new Map(); // dataUrl -> { path, publicPath }
  for (const p of products) {
    if (!p.image?.startsWith('data:') || pending.has(p.image)) continue;
    const mime = p.image.slice(5, p.image.indexOf(';'));
    const ext = EXT[mime];
    if (!ext) throw new Error(`Formato de imagen no soportado en "${p.name}".`);
    const file = `${p.id.slice(0, 60)}-${shortHash(p.image)}.${ext}`;
    pending.set(p.image, { path: `public/products/${file}`, publicPath: `/products/${file}` });
  }

  // 2. Subir fotos (de a una para no superar el límite de tamaño por request)
  const images = [];
  let i = 0;
  for (const [dataUrl, info] of pending) {
    onProgress(`Subiendo fotos ${++i}/${pending.size}…`);
    const { sha } = await call('blob', { method: 'POST', pin, body: { base64: dataUrl.split(',')[1] } });
    images.push({ path: info.path, sha });
    cacheImage(info.publicPath, dataUrl);
  }

  // 3. Commit único
  const published = products.map((p) =>
    p.image?.startsWith('data:') ? { ...p, image: pending.get(p.image).publicPath } : p,
  );
  onProgress('Publicando en GitHub…');
  const result = await call('commit', {
    method: 'POST',
    pin,
    body: { products: published, images, baseSha, force, message },
  });
  return { products: published, sha: result.sha, commit: result.commit, imageCount: images.length };
}
