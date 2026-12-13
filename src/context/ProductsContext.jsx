import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import baseData from '../data/products.json';
import { parseCatalogJson, sanitizeProduct } from '../lib/products.js';

/*
 * PERSISTENCIA
 * ------------
 * 1. Fuente oficial: src/data/products.json (viaja dentro del deploy de Vercel).
 *    O, si definís VITE_PRODUCTS_URL, un JSON remoto (con products.json de respaldo).
 * 2. Cambios del panel: se guardan en el localStorage de TU navegador
 *    (solo vos los ves, como vista previa). Para publicarlos: Exportar JSON →
 *    reemplazar src/data/products.json en GitHub → Vercel redeploya solo.
 */

const STORAGE_KEY = 'cs_products_v1';
const ProductsContext = createContext(null);

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.products) ? parsed : null;
  } catch {
    return null;
  }
}

export function ProductsProvider({ children }) {
  const [base, setBase] = useState(() => baseData.products.map(sanitizeProduct));
  const [local, setLocal] = useState(readLocal);
  const [storageError, setStorageError] = useState('');

  // JSON remoto opcional
  useEffect(() => {
    const url = import.meta.env.VITE_PRODUCTS_URL;
    if (!url) return;
    fetch(url, { cache: 'no-store' })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.statusText))))
      .then((text) => setBase(parseCatalogJson(text)))
      .catch((e) => console.warn('No se pudo cargar VITE_PRODUCTS_URL, uso products.json', e));
  }, []);

  // Sincroniza entre pestañas (catálogo abierto + panel)
  useEffect(() => {
    const onStorage = (e) => e.key === STORAGE_KEY && setLocal(readLocal());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const products = local?.products ?? base;

  const save = useCallback((list) => {
    const payload = { products: list, savedAt: new Date().toISOString() };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setStorageError('');
    } catch {
      setStorageError(
        'No hay más espacio en el navegador (≈5 MB). Usá URLs o archivos en /public/products en lugar de imágenes subidas.',
      );
      return false;
    }
    setLocal(payload);
    return true;
  }, []);

  const api = useMemo(
    () => ({
      products,
      baseProducts: base,
      hasLocalChanges: !!local,
      localSavedAt: local?.savedAt ?? null,
      storageError,
      upsertProduct: (product) => {
        const p = sanitizeProduct(product);
        const exists = products.some((x) => x.id === p.id);
        return save(exists ? products.map((x) => (x.id === p.id ? p : x)) : [...products, p]);
      },
      removeProduct: (id) => save(products.filter((x) => x.id !== id)),
      replaceAll: (list) => save(list.map(sanitizeProduct)),
      discardLocalChanges: () => {
        localStorage.removeItem(STORAGE_KEY);
        setLocal(null);
      },
      exportJson: () =>
        JSON.stringify(
          { version: 1, updatedAt: new Date().toISOString().slice(0, 10), products },
          null,
          2,
        ) + '\n',
    }),
    [products, base, local, storageError, save],
  );

  return <ProductsContext.Provider value={api}>{children}</ProductsContext.Provider>;
}

export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error('useProducts debe usarse dentro de <ProductsProvider>');
  return ctx;
}
