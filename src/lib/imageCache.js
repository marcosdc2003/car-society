// Recién publicadas, las fotos tardan ~1 min en existir en el sitio (hasta que Vercel
// termina de redeployar). Mientras tanto, el panel las muestra desde esta caché.
const cache = new Map();
export const cacheImage = (path, dataUrl) => cache.set(path, dataUrl);
export const resolveImage = (src) => (src && cache.get(src)) || src;
