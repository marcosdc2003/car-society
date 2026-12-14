import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudUpload, Copy, Download, Eye, EyeOff, Images, Loader2, Lock, LogOut, Pencil, Plus, RotateCcw, Search, Star,
  Trash2, TriangleAlert, Upload,
} from 'lucide-react';
import { SITE, WHATSAPP_IS_PLACEHOLDER } from '../config/site.js';
import { CATEGORIES, categoryLabel } from '../config/categories.js';
import { useProducts } from '../context/ProductsContext.jsx';
import { checkPin, logout, sessionMode, sessionPin, usingDefaultLocalPin } from '../lib/auth.js';
import { apiGetProducts, getStatus, publishCatalog } from '../lib/adminApi.js';
import { formatUYU, normalize } from '../lib/format.js';
import { parseCatalogJson } from '../lib/products.js';
import ProductForm from '../components/admin/ProductForm.jsx';
import BulkImageUpload from '../components/admin/BulkImageUpload.jsx';
import ProductImage from '../components/ProductImage.jsx';

export default function Admin() {
  const [status, setStatus] = useState(null); // { available, configured, repo, branch }
  const [mode, setMode] = useState(sessionMode); // 'remote' | 'local' | null

  useEffect(() => {
    getStatus().then(setStatus);
  }, []);

  if (!status) {
    return <div className="grid min-h-dvh place-items-center text-steel"><Loader2 className="size-6 animate-spin" /></div>;
  }
  // Si la sesión era remota pero la API ya no está configurada (o al revés), pedimos PIN de nuevo.
  const remote = status.configured;
  if (!mode || (mode === 'remote') !== remote) {
    return <Login remote={remote} status={status} onSuccess={() => setMode(remote ? 'remote' : 'local')} />;
  }
  return <Dashboard status={status} remote={remote} onLogout={() => { logout(); setMode(null); }} />;
}

/* ------------------------------------------------------------------ */

function Login({ remote, status, onSuccess }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (await checkPin(pin, remote)) onSuccess();
      else setError('PIN incorrecto');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="relative grid min-h-dvh place-items-center px-4">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <form onSubmit={submit} className="animate-pop-in relative w-full max-w-sm rounded-3xl border border-ink-700 bg-ink-900 p-8 text-center shadow-2xl">
        <img src={SITE.logo} alt={SITE.brand} className="mx-auto size-24 rounded-full ring-2 ring-brand-500/40" />
        <h1 className="mt-5 font-display text-3xl font-extrabold uppercase italic text-white">Panel de administración</h1>
        <p className="mt-1 text-sm text-steel">Ingresá tu PIN para gestionar el catálogo.</p>
        <div className="relative mt-6">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-steel" />
          <input
            type="password"
            value={pin}
            onChange={(e) => { setPin(e.target.value); setError(''); }}
            autoFocus
            autoComplete="current-password"
            placeholder="PIN"
            className="h-12 w-full rounded-xl border border-ink-700 bg-ink-950 pl-10 pr-4 text-center tracking-[0.3em] text-white focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25"
          />
        </div>
        {error && <p className="mt-3 text-sm text-red-400" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 font-semibold text-white transition hover:bg-brand-600 disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />} Entrar
        </button>
        <p className="mt-4 text-xs text-steel">
          {remote ? (
            <>Modo publicación · <span className="text-chrome">{status.repo}</span> ({status.branch})</>
          ) : (
            <span className="text-amber-400/90">
              Modo local: la publicación automática no está configurada.
              {usingDefaultLocalPin && ' Usando el PIN de prueba.'}
            </span>
          )}
        </p>
        <a href="/" className="mt-4 inline-block text-xs text-steel hover:text-white">← Volver al catálogo</a>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function diffSummary(base, current) {
  const baseMap = new Map(base.map((p) => [p.id, JSON.stringify(p)]));
  const ids = new Set(current.map((p) => p.id));
  let added = 0;
  let changed = 0;
  for (const p of current) {
    if (!baseMap.has(p.id)) added += 1;
    else if (baseMap.get(p.id) !== JSON.stringify(p)) changed += 1;
  }
  const removed = base.filter((p) => !ids.has(p.id)).length;
  const photos = new Set(current.filter((p) => p.image?.startsWith('data:')).map((p) => p.image)).size;
  return { added, changed, removed, photos, total: added + changed + removed };
}

function Dashboard({ status, remote, onLogout }) {
  const {
    ready, products, baseProducts, baseSha, hasLocalChanges, localSavedAt, storageError,
    upsertProduct, removeProducts, updateMany, replaceAll, discardLocalChanges, exportJson, setRemoteBase, markPublished,
  } = useProducts();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [filter, setFilter] = useState('all'); // all | review | nophoto | hidden
  const [selected, setSelected] = useState(() => new Set());
  const [editing, setEditing] = useState(null); // null | { product } (product sin id = nuevo)
  const [bulkOpen, setBulkOpen] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'ok'|'error', text }
  const [publishing, setPublishing] = useState('');
  const [remoteError, setRemoteError] = useState('');
  const fileRef = useRef(null);
  const pin = sessionPin();

  // Modo publicación: leemos la última versión publicada directamente de GitHub
  useEffect(() => {
    if (!remote) return;
    apiGetProducts(pin)
      .then((r) => setRemoteBase(r.products, r.sha))
      .catch((err) => {
        if (err.status === 401) onLogout();
        else setRemoteError(err.message);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remote]);

  const changes = useMemo(() => diffSummary(baseProducts, products), [baseProducts, products]);

  const stats = useMemo(() => ({
    total: products.length,
    hidden: products.filter((p) => !p.visible).length,
    review: products.filter((p) => p.needsReview).length,
    nophoto: products.filter((p) => !p.image).length,
  }), [products]);

  const list = useMemo(() => {
    const q = normalize(query);
    return products.filter((p) =>
      (category === 'all' || p.category === category) &&
      (filter !== 'review' || p.needsReview) &&
      (filter !== 'nophoto' || !p.image) &&
      (filter !== 'hidden' || !p.visible) &&
      (!q || normalize(`${p.name} ${p.presentation} ${p.id}`).includes(q)),
    );
  }, [products, query, category, filter]);

  const flash = (text, type = 'ok') => {
    setNotice({ text, type });
    if (type === 'ok') setTimeout(() => setNotice(null), 5000);
  };

  const toggle = (id) => setSelected((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });
  const allListedSelected = list.length > 0 && list.every((p) => selected.has(p.id));
  const toggleAll = () => setSelected(allListedSelected ? new Set() : new Set(list.map((p) => p.id)));
  const selIds = [...selected].filter((id) => products.some((p) => p.id === id));

  const publish = async (force = false) => {
    setPublishing('Preparando…');
    setNotice(null);
    try {
      const parts = [];
      if (changes.added) parts.push(`${changes.added} nuevo(s)`);
      if (changes.changed) parts.push(`${changes.changed} modificado(s)`);
      if (changes.removed) parts.push(`${changes.removed} eliminado(s)`);
      const res = await publishCatalog({
        pin,
        products,
        baseSha,
        force,
        message: `Catálogo: ${parts.join(', ') || 'actualización'}`,
        onProgress: setPublishing,
      });
      markPublished(res.products, res.sha);
      flash(`¡Publicado! ${res.imageCount ? `${res.imageCount} foto(s) subidas. ` : ''}El sitio se actualiza en 1–2 minutos, cuando Vercel termine de publicar.`);
    } catch (err) {
      if (err.status === 409) {
        if (confirm(`${err.message}\n\n¿Publicar igual? (Se reemplaza la versión de GitHub por la tuya.)`)) {
          return publish(true);
        }
        flash('Publicación cancelada. Podés descartar tu borrador para cargar la última versión.', 'error');
      } else if (err.status === 401) {
        onLogout();
      } else {
        flash(`No se pudo publicar: ${err.message}`, 'error');
      }
    } finally {
      setPublishing('');
    }
  };

  const doExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'products.json';
    a.click();
    URL.revokeObjectURL(a.href);
    flash(remote ? 'Respaldo descargado.' : 'JSON exportado. Reemplazá src/data/products.json en GitHub para publicarlo.');
  };

  const doImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = parseCatalogJson(await file.text());
      if (confirm(`Se van a reemplazar los ${products.length} productos actuales por ${imported.length} del archivo. ¿Continuar?`)) {
        replaceAll(imported);
        flash(`Importados ${imported.length} productos.`);
      }
    } catch (err) {
      flash('No se pudo importar: ' + err.message, 'error');
    }
  };

  const del = (ids) => {
    const names = products.filter((p) => ids.includes(p.id)).map((p) => `${p.name} ${p.presentation}`);
    const label = names.length === 1 ? `"${names[0]}"` : `${names.length} productos`;
    if (confirm(`¿Eliminar ${label}?${hasLocalChanges || remote ? ' Podés deshacerlo con "Descartar cambios" mientras no publiques.' : ''}`)) {
      removeProducts(ids);
      setSelected(new Set());
      flash(names.length === 1 ? 'Producto eliminado.' : `${names.length} productos eliminados.`);
    }
  };

  const applyBulkImages = (map) => {
    updateMany([...map.keys()], (p) => ({ image: map.get(p.id) }));
    setBulkOpen(false);
    flash(`Fotos asignadas a ${map.size} presentaciones.${remote ? ' Tocá "Publicar" para subirlas al sitio.' : ''}`);
  };

  return (
    <div className="min-h-dvh pb-24">
      <header className="sticky top-0 z-30 border-b border-ink-700 bg-ink-950/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src={SITE.logo} alt="" className="size-9 rounded-full" />
            <div className="leading-tight">
              <p className="font-display text-lg font-extrabold uppercase italic text-white">CAR <span className="text-brand-500">SOCIETY</span></p>
              <p className="text-[11px] uppercase tracking-widest text-steel">Administración</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a href="/" target="_blank" rel="noreferrer" className="rounded-lg border border-ink-700 px-3 py-2 text-sm text-steel hover:text-white">Ver catálogo</a>
            <button type="button" onClick={onLogout} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-steel hover:text-white">
              <LogOut className="size-4" /> <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {(WHATSAPP_IS_PLACEHOLDER || !remote || remoteError) && (
          <div className="flex gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            <TriangleAlert className="size-5 shrink-0" />
            <div>
              <p className="font-semibold">Configuración pendiente</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-200/80">
                {WHATSAPP_IS_PLACEHOLDER && <li>El número de WhatsApp es de ejemplo: definí <code>VITE_WHATSAPP_NUMBER</code> en Vercel.</li>}
                {!remote && (
                  <li>
                    La publicación automática no está activa: definí <code>ADMIN_PIN</code>, <code>GITHUB_TOKEN</code> y <code>GITHUB_REPO</code> en Vercel (ver README).
                    Mientras tanto podés exportar el JSON y subirlo a GitHub a mano.
                  </li>
                )}
                {remoteError && <li>No se pudo leer el catálogo desde GitHub: {remoteError}</li>}
              </ul>
            </div>
          </div>
        )}

        {/* Publicación */}
        <section className="rounded-2xl border border-ink-700 bg-ink-900 p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-semibold text-white">
                <span className={`size-2.5 shrink-0 rounded-full ${hasLocalChanges ? 'bg-brand-500' : 'bg-emerald-500'}`} />
                {hasLocalChanges ? 'Tenés cambios sin publicar' : 'Todo publicado: el sitio muestra este catálogo'}
              </p>
              {hasLocalChanges ? (
                <p className="mt-1 text-sm text-steel">
                  {[
                    changes.added && `${changes.added} nuevo(s)`,
                    changes.changed && `${changes.changed} modificado(s)`,
                    changes.removed && `${changes.removed} eliminado(s)`,
                    changes.photos && `${changes.photos} foto(s) nueva(s)`,
                  ].filter(Boolean).join(' · ') || 'Sin diferencias con lo publicado'}
                  {localSavedAt && <> · guardado en este navegador {new Date(localSavedAt).toLocaleString('es-UY')}</>}
                </p>
              ) : (
                <p className="mt-1 text-sm text-steel">
                  {remote
                    ? 'Editá lo que necesites: los cambios quedan como borrador hasta que toques "Publicar".'
                    : 'Los cambios quedan en este navegador. Para publicarlos: Exportar JSON y reemplazar src/data/products.json en GitHub.'}
                </p>
              )}
              {storageError && <p className="mt-2 text-sm text-red-400">{storageError}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {remote && (
                <button
                  type="button"
                  onClick={() => publish(false)}
                  disabled={!hasLocalChanges || !!publishing || !changes.total || !!remoteError}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                >
                  {publishing ? <Loader2 className="size-4 animate-spin" /> : <CloudUpload className="size-4" />}
                  {publishing || 'Publicar cambios'}
                </button>
              )}
              <button type="button" onClick={doExport} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${remote ? 'border border-ink-700 bg-ink-800 text-white hover:border-brand-500' : 'bg-brand-500 text-white hover:bg-brand-600'}`}>
                <Download className="size-4" /> {remote ? 'Respaldo' : 'Exportar JSON'}
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-800 px-4 py-2.5 text-sm font-semibold text-white hover:border-brand-500">
                <Upload className="size-4" /> Importar
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={doImport} />
              {hasLocalChanges && (
                <button
                  type="button"
                  disabled={!!publishing}
                  onClick={() => confirm('¿Descartar todos los cambios sin publicar?') && discardLocalChanges()}
                  className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-steel hover:text-red-400"
                >
                  <RotateCcw className="size-4" /> Descartar cambios
                </button>
              )}
            </div>
          </div>
          {notice && (
            <p className={`mt-4 rounded-xl border px-4 py-2.5 text-sm ${notice.type === 'ok' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-red-500/30 bg-red-500/10 text-red-300'}`} role="status">
              {notice.text}
            </p>
          )}
        </section>

        {/* Indicadores (sirven de filtro rápido) */}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ['all', 'Productos', stats.total],
            ['nophoto', 'Sin foto', stats.nophoto],
            ['review', 'Fichas a verificar', stats.review],
            ['hidden', 'Ocultos', stats.hidden],
          ].map(([id, label, value]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(filter === id ? 'all' : id)}
              className={`rounded-2xl border p-4 text-left transition ${filter === id && id !== 'all' ? 'border-brand-500 bg-brand-500/10' : 'border-ink-700 bg-ink-900 hover:border-zinc-600'}`}
            >
              <p className="text-xs uppercase tracking-wider text-steel">{label}</p>
              <p className="font-display text-3xl font-extrabold italic text-white">{value}</p>
            </button>
          ))}
        </section>

        <section className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-steel" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre, presentación o id…" className="h-11 w-full rounded-xl border border-ink-700 bg-ink-900 pl-10 pr-4 text-sm text-white focus:border-brand-500 focus:outline-none" />
          </label>
          <div className="flex flex-wrap gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-11 flex-1 rounded-xl border border-ink-700 bg-ink-900 px-3 text-sm text-white focus:border-brand-500 focus:outline-none">
              <option value="all">Todas las categorías</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <button type="button" onClick={() => setBulkOpen(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-ink-700 bg-ink-800 px-4 text-sm font-semibold text-white hover:border-brand-500">
              <Images className="size-4" /> Fotos en lote
            </button>
            <button type="button" onClick={() => setEditing({ product: null })} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">
              <Plus className="size-4" /> Nuevo producto
            </button>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-ink-700">
          <div className="grid grid-cols-[1.5rem_3.5rem_1fr_auto] items-center gap-3 border-b border-ink-700 bg-ink-900 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-steel md:grid-cols-[1.5rem_3.5rem_1fr_12rem_8rem_10rem]">
            <input type="checkbox" checked={allListedSelected} onChange={toggleAll} aria-label="Seleccionar todos" className="size-4 accent-brand-500" />
            <span />
            <span>Producto {list.length !== products.length && <span className="normal-case tracking-normal text-zinc-500">({list.length} de {products.length})</span>}</span>
            <span className="hidden md:block">Categoría</span>
            <span className="hidden text-right md:block">Precio $</span>
            <span className="text-right">Acciones</span>
          </div>
          {!ready ? (
            <div className="grid place-items-center bg-ink-950 py-16"><Loader2 className="size-6 animate-spin text-steel" /></div>
          ) : (
            <ul className="divide-y divide-ink-700/70">
              {list.map((p) => (
                <li key={p.id} className={`grid grid-cols-[1.5rem_3.5rem_1fr_auto] items-center gap-3 px-4 py-3 transition md:grid-cols-[1.5rem_3.5rem_1fr_12rem_8rem_10rem] ${selected.has(p.id) ? 'bg-brand-500/5' : 'bg-ink-950 hover:bg-ink-900'}`}>
                  <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Seleccionar ${p.name} ${p.presentation}`} className="size-4 accent-brand-500" />
                  <button type="button" onClick={() => setEditing({ product: p })} aria-label="Editar foto y datos" className={p.visible ? '' : 'opacity-50'}>
                    <ProductImage product={p} className="size-14 rounded-lg border border-ink-700 [&>div.relative]:size-9 [&_p]:hidden [&_svg]:size-5" />
                  </button>
                  <div className={`min-w-0 ${p.visible ? '' : 'opacity-50'}`}>
                    <p className="truncate font-semibold text-white">
                      {p.name} <span className="font-normal text-steel">· {p.presentation}</span>
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-zinc-500">{p.id}</span>
                      {p.featured && <span className="inline-flex items-center gap-1 text-brand-400"><Star className="size-3 fill-current" />Destacado</span>}
                      {p.image?.startsWith('data:') && <span className="rounded bg-brand-500/15 px-1.5 py-0.5 text-brand-300">Foto sin publicar</span>}
                      {p.needsReview && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">Ficha a verificar</span>}
                      {!p.visible && <span className="rounded bg-zinc-700 px-1.5 py-0.5 text-zinc-300">Oculto</span>}
                    </div>
                    <div className="mt-1.5 md:hidden"><PriceInput product={p} onSave={upsertProduct} /></div>
                  </div>
                  <span className="hidden text-sm text-steel md:block">{categoryLabel(p.category)}</span>
                  <div className="hidden justify-end md:flex"><PriceInput product={p} onSave={upsertProduct} /></div>
                  <div className="flex justify-end gap-0.5">
                    <IconBtn label={p.visible ? 'Ocultar del catálogo' : 'Mostrar en el catálogo'} onClick={() => upsertProduct({ ...p, visible: !p.visible })}>
                      {p.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </IconBtn>
                    <IconBtn label="Editar" onClick={() => setEditing({ product: p })}><Pencil className="size-4" /></IconBtn>
                    <IconBtn label="Agregar otra presentación" onClick={() => setEditing({ product: { ...p, id: '', presentation: '', price: '', featured: false } })} className="hidden sm:grid">
                      <Copy className="size-4" />
                    </IconBtn>
                    <IconBtn label="Eliminar" danger onClick={() => del([p.id])}><Trash2 className="size-4" /></IconBtn>
                  </div>
                </li>
              ))}
              {list.length === 0 && <li className="bg-ink-950 px-4 py-12 text-center text-sm text-steel">No hay productos con esos filtros.</li>}
            </ul>
          )}
        </section>
      </main>

      {/* Barra de acciones para la selección múltiple */}
      {selIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <div className="animate-pop-in flex flex-wrap items-center gap-2 rounded-2xl border border-ink-700 bg-ink-900/95 p-2 pl-4 shadow-2xl backdrop-blur">
            <span className="mr-1 text-sm font-semibold text-white">{selIds.length} seleccionado(s)</span>
            <BarBtn onClick={() => { updateMany(selIds, () => ({ visible: true })); flash('Productos visibles.'); }}><Eye className="size-4" /> Mostrar</BarBtn>
            <BarBtn onClick={() => { updateMany(selIds, () => ({ visible: false })); flash('Productos ocultos.'); }}><EyeOff className="size-4" /> Ocultar</BarBtn>
            <BarBtn onClick={() => del(selIds)} danger><Trash2 className="size-4" /> Eliminar</BarBtn>
            <BarBtn onClick={() => setSelected(new Set())}>Cancelar</BarBtn>
          </div>
        </div>
      )}

      {editing && (
        <ProductForm
          product={editing.product}
          products={products}
          onSave={(p) => {
            const isNew = !editing.product?.id;
            upsertProduct(p);
            flash(isNew ? 'Producto creado.' : 'Cambios guardados.');
            return true;
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {bulkOpen && <BulkImageUpload products={products} onApply={applyBulkImages} onClose={() => setBulkOpen(false)} />}
    </div>
  );
}

/** Precio editable directo en la tabla: se guarda al salir del campo o con Enter. */
function PriceInput({ product, onSave }) {
  const [value, setValue] = useState(String(product.price));
  useEffect(() => setValue(String(product.price)), [product.price]);
  const commit = () => {
    const n = Math.round(Number(value.replace(/\./g, '').replace(',', '.')));
    if (!Number.isFinite(n) || n < 0) return setValue(String(product.price));
    if (n !== product.price) onSave({ ...product, price: n });
  };
  return (
    <label className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2 py-1 transition focus-within:border-brand-500 hover:border-ink-700">
      <span className="text-sm text-steel">$</span>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        inputMode="numeric"
        aria-label={`Precio de ${product.name} ${product.presentation}`}
        title={formatUYU(product.price)}
        className="w-16 bg-transparent text-right font-semibold text-white focus:outline-none"
      />
    </label>
  );
}

function IconBtn({ label, onClick, children, danger, className = 'grid' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`${className} size-9 place-items-center rounded-lg text-steel transition hover:bg-ink-800 ${danger ? 'hover:text-red-400' : 'hover:text-white'}`}
    >
      {children}
    </button>
  );
}

function BarBtn({ onClick, children, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition hover:bg-ink-800 ${danger ? 'text-red-400' : 'text-chrome'}`}
    >
      {children}
    </button>
  );
}
