// ============================================================
//  API DEL PANEL — Función serverless de Vercel (gratis)
// ============================================================
// Publica los cambios del panel directamente en tu repositorio de GitHub
// (src/data/products.json + fotos en public/products/). Vercel detecta el
// commit y vuelve a publicar el sitio solo, en ~1 minuto.
//
// Variables de entorno (Vercel → Settings → Environment Variables).
// OJO: van SIN el prefijo VITE_, así nunca llegan al navegador.
//   ADMIN_PIN      Contraseña del panel.
//   GITHUB_TOKEN   Token "fine-grained" con permiso Contents: Read and write
//                  SOLO sobre este repositorio.
//   GITHUB_REPO    usuario/repositorio   (ej: marcosdc2003/car-society)
//   GITHUB_BRANCH  rama que publica Vercel (por defecto: main)

import { createHash, timingSafeEqual } from 'node:crypto';

const PRODUCTS_PATH = 'src/data/products.json';
const IMAGE_PATH_RE = /^public\/products\/[a-z0-9][a-z0-9-]{0,80}\.(webp|jpg|jpeg|png)$/;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_JSON_BYTES = 3 * 1024 * 1024;

const env = () => ({
  pin: process.env.ADMIN_PIN || '',
  token: process.env.GITHUB_TOKEN || '',
  repo: process.env.GITHUB_REPO || '',
  branch: process.env.GITHUB_BRANCH || 'main',
  api: process.env.GITHUB_API_URL || 'https://api.github.com',
});

const isConfigured = (e) => Boolean(e.pin && e.token && /^[\w.-]+\/[\w.-]+$/.test(e.repo));

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function pinMatches(given, expected) {
  const a = createHash('sha256').update(String(given)).digest();
  const b = createHash('sha256').update(String(expected)).digest();
  return timingSafeEqual(a, b);
}

async function requireAuth(request, e) {
  if (!isConfigured(e)) throw new HttpError(503, 'El panel no está configurado en el servidor.');
  const pin = request.headers.get('x-admin-pin') || '';
  if (!pin || !pinMatches(pin, e.pin)) {
    await new Promise((r) => setTimeout(r, 600)); // frena intentos por fuerza bruta
    throw new HttpError(401, 'PIN incorrecto.');
  }
}

async function gh(e, method, path, body) {
  const res = await fetch(`${e.api}/repos/${e.repo}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${e.token}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'car-society-admin',
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data?.message || res.statusText;
    if (res.status === 401) throw new HttpError(502, 'GitHub rechazó el token (GITHUB_TOKEN inválido o vencido).');
    if (res.status === 403) throw new HttpError(502, `GitHub denegó el acceso: revisá que el token tenga permiso "Contents: Read and write" sobre ${e.repo}.`);
    if (res.status === 404) throw new HttpError(502, `GitHub no encontró ${path.includes('/ref') ? `la rama "${e.branch}"` : 'el recurso'} en ${e.repo}. Revisá GITHUB_REPO y GITHUB_BRANCH.`);
    const err = new HttpError(502, `GitHub: ${msg}`);
    err.ghStatus = res.status;
    throw err;
  }
  return data;
}

async function readProducts(e) {
  const file = await gh(e, 'GET', `/contents/${PRODUCTS_PATH}?ref=${encodeURIComponent(e.branch)}`);
  let content = file.content;
  if (!content) content = (await gh(e, 'GET', `/git/blobs/${file.sha}`)).content; // archivos > 1 MB
  const text = Buffer.from(content, 'base64').toString('utf8');
  return { data: JSON.parse(text), sha: file.sha };
}

async function handle(request) {
  const e = env();
  const url = new URL(request.url);
  const action = url.searchParams.get('action');

  if (request.method === 'GET' && action === 'status') {
    return json({ configured: isConfigured(e), repo: isConfigured(e) ? e.repo : null, branch: e.branch });
  }

  await requireAuth(request, e);

  if (request.method === 'POST' && action === 'login') return json({ ok: true });

  if (request.method === 'GET' && action === 'products') {
    const { data, sha } = await readProducts(e);
    return json({ products: data.products ?? data, sha });
  }

  if (request.method === 'POST' && action === 'blob') {
    // Sube una imagen como "blob" de git. No se ve en el sitio hasta el commit final.
    const { base64 } = await request.json();
    if (typeof base64 !== 'string' || !base64) throw new HttpError(400, 'Falta la imagen.');
    if (Buffer.byteLength(base64, 'base64') > MAX_IMAGE_BYTES) throw new HttpError(413, 'Imagen demasiado grande (máx. 2 MB).');
    const blob = await gh(e, 'POST', '/git/blobs', { content: base64, encoding: 'base64' });
    return json({ sha: blob.sha });
  }

  if (request.method === 'POST' && action === 'commit') {
    const { products, images = [], baseSha, force = false, message } = await request.json();
    if (!Array.isArray(products)) throw new HttpError(400, 'Lista de productos inválida.');
    for (const img of images) {
      if (!IMAGE_PATH_RE.test(img?.path || '') || !/^[0-9a-f]{40}$/.test(img?.sha || '')) {
        throw new HttpError(400, `Ruta de imagen no permitida: ${img?.path}`);
      }
    }
    const content = JSON.stringify(
      { version: 1, updatedAt: new Date().toISOString().slice(0, 10), products },
      null,
      2,
    ) + '\n';
    if (Buffer.byteLength(content) > MAX_JSON_BYTES) throw new HttpError(413, 'El catálogo es demasiado grande. ¿Quedaron imágenes sin convertir?');

    const ref = await gh(e, 'GET', `/git/ref/heads/${encodeURIComponent(e.branch)}`);
    const headSha = ref.object.sha;

    // Evita pisar cambios publicados desde otro dispositivo
    if (!force) {
      const current = await gh(e, 'GET', `/contents/${PRODUCTS_PATH}?ref=${headSha}`).catch(() => null);
      if (current && baseSha && current.sha !== baseSha) {
        throw new HttpError(409, 'El catálogo se modificó en GitHub desde que abriste el panel.');
      }
    }

    const head = await gh(e, 'GET', `/git/commits/${headSha}`);
    const jsonBlob = await gh(e, 'POST', '/git/blobs', { content: Buffer.from(content).toString('base64'), encoding: 'base64' });
    const tree = await gh(e, 'POST', '/git/trees', {
      base_tree: head.tree.sha,
      tree: [
        { path: PRODUCTS_PATH, mode: '100644', type: 'blob', sha: jsonBlob.sha },
        ...images.map((img) => ({ path: img.path, mode: '100644', type: 'blob', sha: img.sha })),
      ],
    });
    const summary = String(message || '').slice(0, 200) || 'Actualizar catálogo desde el panel';
    const commit = await gh(e, 'POST', '/git/commits', {
      message: `${summary}\n\nPublicado desde el panel de administración de CAR SOCIETY.`,
      tree: tree.sha,
      parents: [headSha],
    });
    await gh(e, 'PATCH', `/git/refs/heads/${encodeURIComponent(e.branch)}`, { sha: commit.sha, force: false });
    return json({ ok: true, commit: commit.sha, sha: jsonBlob.sha, url: commit.html_url ?? null });
  }

  throw new HttpError(404, 'Acción desconocida.');
}

async function safe(request) {
  try {
    return await handle(request);
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    if (err instanceof SyntaxError) return json({ error: 'JSON inválido.' }, 400);
    console.error(err);
    return json({ error: 'Error interno del servidor.' }, 500);
  }
}

export const GET = safe;
export const POST = safe;
