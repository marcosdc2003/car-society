import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import baseData from '../data/products.json';
import { parseCatalogJson, sanitizeProduct } from '../lib/products.js';
import { idbDel, idbGet, idbSet } from '../lib/idb.js';

/*
 * DATOS Y BORRADORES
 * ------------------
 * - Catálogo publicado: src/data/products.json (viaja en el deploy de Vercel).
 *   En el panel, con la API configurada, se lee la última versión directo de GitHub.
 * - Borrador: lo que editás en el panel se guarda en IndexedDB de TU navegador
 *   hasta que tocás "Publicar". Solo vos lo ves (con un aviso de vista previa).
 */

const DRAFT_KEY = 'draft';
const LEGACY_KEY = 'cs_products_v1';
const ProductsContext = createContext(null);
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('cs_draft') : null;

async function readDraft() {
  try {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      // Migra borradores de la versión anterior (localStorage)
      const parsed = JSON.parse(legacy);
      localStorage.removeItem(LEGACY_KEY);
      if (Array.isArray(parsed?.products)) {
        await idbSet(DRAFT_KEY, parsed);
        return parsed;
      }
    }
    const draft = await idbGet(DRAFT_KEY);
    return Array.isArray(draft?.products) ? draft : null;
  } catch {
    return null;
  }
}

export function ProductsProvider({ children }) {
  const [base, setBase] = useState(() => baseData.products.map(sanitizeProduct));
  const [baseSha, setBaseSha] = useState(null);
  const [draft, setDraft] = useState(null);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState('');
  const writeSeq = useRef(0);

  useEffect(() => {
    readDraft().then((d) => {
      setDraft(d);
      setReady(true);
    });
    const onMsg = () => readDraft().then(setDraft);
    channel?.addEventListener('message', onMsg);
    return () => channel?.removeEventListener('message', onMsg);
  }, []);

  // JSON remoto opcional (VITE_PRODUCTS_URL)
  useEffect(() => {
    const url = import.meta.env.VITE_PRODUCTS_URL;
    if (!url) return;
    fetch(url, { cache: 'no-store' })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.statusText))))
      .then((text) => setBase(parseCatalogJson(text)))
      .catch((e) => console.warn('No se pudo cargar VITE_PRODUCTS_URL, uso products.json', e));
  }, []);

  const products = draft?.products ?? base;

  const save = useCallback((list) => {
    const payload = { products: list, savedAt: new Date().toISOString() };
    setDraft(payload);
    const seq = ++writeSeq.current;
    idbSet(DRAFT_KEY, payload)
      .then(() => {
        if (seq === writeSeq.current) setStorageError('');
        channel?.postMessage('changed');
      })
      .catch(() => setStorageError('No se pudo guardar el borrador en este navegador (¿modo incógnito o sin espacio?).'));
    return true;
  }, []);

  const clearDraft = useCallback(() => {
    writeSeq.current += 1;
    setDraft(null);
    idbDel(DRAFT_KEY).finally(() => channel?.postMessage('changed'));
  }, []);

  const api = useMemo(
    () => ({
      ready,
      products,
      baseProducts: base,
      baseSha,
      hasLocalChanges: !!draft,
      localSavedAt: draft?.savedAt ?? null,
      storageError,
      upsertProduct: (product) => {
        const p = sanitizeProduct(product);
        const exists = products.some((x) => x.id === p.id);
        return save(exists ? products.map((x) => (x.id === p.id ? p : x)) : [...products, p]);
      },
      removeProducts: (ids) => {
        const set = new Set(ids);
        return save(products.filter((x) => !set.has(x.id)));
      },
      updateMany: (ids, patch) => {
        const set = new Set(ids);
        return save(products.map((x) => (set.has(x.id) ? sanitizeProduct({ ...x, ...patch(x) }) : x)));
      },
      replaceAll: (list) => save(list.map(sanitizeProduct)),
      discardLocalChanges: clearDraft,
      /** Catálogo leído desde GitHub (última versión publicada). */
      setRemoteBase: (list, sha) => {
        setBase(list.map(sanitizeProduct));
        setBaseSha(sha);
      },
      /** Tras publicar: lo publicado pasa a ser la base y se borra el borrador. */
      markPublished: (list, sha) => {
        setBase(list.map(sanitizeProduct));
        setBaseSha(sha);
        clearDraft();
      },
      exportJson: () =>
        JSON.stringify({ version: 1, updatedAt: new Date().toISOString().slice(0, 10), products }, null, 2) + '\n',
    }),
    [ready, products, base, baseSha, draft, storageError, save, clearDraft],
  );

  return <ProductsContext.Provider value={api}>{children}</ProductsContext.Provider>;
}

export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error('useProducts debe usarse dentro de <ProductsProvider>');
  return ctx;
}
