import { useMemo, useRef, useState } from 'react';
import {
  Download, Eye, EyeOff, Lock, LogOut, Pencil, Plus, RotateCcw, Search, Star, Trash2, TriangleAlert, Upload,
} from 'lucide-react';
import { SITE, WHATSAPP_IS_PLACEHOLDER } from '../config/site.js';
import { CATEGORIES, categoryLabel } from '../config/categories.js';
import { useProducts } from '../context/ProductsContext.jsx';
import { checkPin, isLoggedIn, logout, usingDefaultPin } from '../lib/auth.js';
import { formatUYU, normalize } from '../lib/format.js';
import { parseCatalogJson } from '../lib/products.js';
import ProductForm from '../components/admin/ProductForm.jsx';
import ProductImage from '../components/ProductImage.jsx';

export default function Admin() {
  const [authed, setAuthed] = useState(isLoggedIn);
  return authed ? <Dashboard onLogout={() => { logout(); setAuthed(false); }} /> : <Login onSuccess={() => setAuthed(true)} />;
}

function Login({ onSuccess }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      if (await checkPin(pin)) onSuccess();
      else setError('PIN incorrecto');
    } catch (err) {
      setError(err.message);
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
        <button type="submit" className="mt-5 h-12 w-full rounded-xl bg-brand-500 font-semibold text-white transition hover:bg-brand-600">Entrar</button>
        {usingDefaultPin && (
          <p className="mt-4 text-xs text-amber-400/90">
            Usando el PIN por defecto. Definí <code>VITE_ADMIN_PIN_HASH</code> en Vercel antes de publicar.
          </p>
        )}
        <a href="/" className="mt-5 inline-block text-xs text-steel hover:text-white">← Volver al catálogo</a>
      </form>
    </div>
  );
}

function Dashboard({ onLogout }) {
  const { products, hasLocalChanges, localSavedAt, storageError, upsertProduct, removeProduct, replaceAll, discardLocalChanges, exportJson } = useProducts();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [onlyReview, setOnlyReview] = useState(false);
  const [editing, setEditing] = useState(null); // null | 'new' | product
  const [notice, setNotice] = useState('');
  const fileRef = useRef(null);

  const stats = useMemo(() => ({
    total: products.length,
    visible: products.filter((p) => p.visible).length,
    hidden: products.filter((p) => !p.visible).length,
    review: products.filter((p) => p.needsReview).length,
  }), [products]);

  const list = useMemo(() => {
    const q = normalize(query);
    return products.filter((p) =>
      (category === 'all' || p.category === category) &&
      (!onlyReview || p.needsReview) &&
      (!q || normalize(`${p.name} ${p.presentation} ${p.id}`).includes(q)),
    );
  }, [products, query, category, onlyReview]);

  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(''), 3500); };

  const doExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'products.json';
    a.click();
    URL.revokeObjectURL(a.href);
    flash('JSON exportado. Reemplazá src/data/products.json en GitHub para publicarlo.');
  };

  const doImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = parseCatalogJson(await file.text());
      if (confirm(`Se van a reemplazar los ${products.length} productos actuales por ${imported.length} productos del archivo. ¿Continuar?`)) {
        replaceAll(imported) && flash(`Importados ${imported.length} productos.`);
      }
    } catch (err) {
      alert('No se pudo importar: ' + err.message);
    }
  };

  const del = (p) => {
    if (confirm(`¿Eliminar "${p.name} ${p.presentation}"? Esta acción no se puede deshacer (salvo descartando los cambios locales).`)) {
      removeProduct(p.id);
      flash('Producto eliminado.');
    }
  };

  return (
    <div className="min-h-dvh">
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
        {(WHATSAPP_IS_PLACEHOLDER || usingDefaultPin) && (
          <div className="flex gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            <TriangleAlert className="size-5 shrink-0" />
            <div>
              <p className="font-semibold">Configuración pendiente</p>
              <ul className="mt-1 list-disc pl-4 text-amber-200/80">
                {WHATSAPP_IS_PLACEHOLDER && <li>El número de WhatsApp es de ejemplo: definí <code>VITE_WHATSAPP_NUMBER</code>.</li>}
                {usingDefaultPin && <li>Estás usando el PIN por defecto: definí <code>VITE_ADMIN_PIN_HASH</code>.</li>}
              </ul>
            </div>
          </div>
        )}

        {/* Estado de persistencia */}
        <section className="rounded-2xl border border-ink-700 bg-ink-900 p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="flex items-center gap-2 font-semibold text-white">
                <span className={`size-2.5 rounded-full ${hasLocalChanges ? 'bg-brand-500' : 'bg-emerald-500'}`} />
                {hasLocalChanges ? 'Tenés cambios sin publicar' : 'Sin cambios: mostrando el catálogo publicado'}
              </p>
              <p className="mt-1 max-w-2xl text-sm text-steel">
                {hasLocalChanges
                  ? `Guardados en este navegador${localSavedAt ? ` (${new Date(localSavedAt).toLocaleString('es-UY')})` : ''}. Tus clientes todavía NO los ven: exportá el JSON y reemplazá `
                  : 'Los cambios que hagas se guardan en este navegador como vista previa. Para publicarlos, exportá el JSON y reemplazá '}
                <code className="text-chrome">src/data/products.json</code> en GitHub; Vercel vuelve a publicar solo.
              </p>
              {storageError && <p className="mt-2 text-sm text-red-400">{storageError}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={doExport} className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
                <Download className="size-4" /> Exportar JSON
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-800 px-4 py-2.5 text-sm font-semibold text-white hover:border-brand-500">
                <Upload className="size-4" /> Importar JSON
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={doImport} />
              {hasLocalChanges && (
                <button
                  type="button"
                  onClick={() => confirm('¿Descartar todos los cambios locales y volver al catálogo publicado?') && discardLocalChanges()}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-steel hover:text-red-400"
                >
                  <RotateCcw className="size-4" /> Descartar
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ['Productos', stats.total],
            ['Visibles', stats.visible],
            ['Ocultos', stats.hidden],
            ['Fichas a verificar', stats.review],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-ink-700 bg-ink-900 p-4">
              <p className="text-xs uppercase tracking-wider text-steel">{label}</p>
              <p className="font-display text-3xl font-extrabold italic text-white">{value}</p>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-3 md:flex-row md:items-center">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-steel" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre, presentación o id…" className="h-11 w-full rounded-xl border border-ink-700 bg-ink-900 pl-10 pr-4 text-sm text-white focus:border-brand-500 focus:outline-none" />
          </label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-11 rounded-xl border border-ink-700 bg-ink-900 px-3 text-sm text-white focus:border-brand-500 focus:outline-none">
            <option value="all">Todas las categorías</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-ink-700 bg-ink-900 px-3 text-sm text-steel">
            <input type="checkbox" checked={onlyReview} onChange={(e) => setOnlyReview(e.target.checked)} className="accent-brand-500" />
            Solo a verificar
          </label>
          <button type="button" onClick={() => setEditing('new')} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">
            <Plus className="size-4" /> Nuevo producto
          </button>
        </section>

        {notice && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">{notice}</p>}

        <section className="overflow-hidden rounded-2xl border border-ink-700">
          <div className="hidden grid-cols-[3.5rem_1fr_12rem_7rem_9rem] gap-4 border-b border-ink-700 bg-ink-900 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-steel md:grid">
            <span />
            <span>Producto</span>
            <span>Categoría</span>
            <span className="text-right">Precio</span>
            <span className="text-right">Acciones</span>
          </div>
          <ul className="divide-y divide-ink-700/70">
            {list.map((p) => (
              <li key={p.id} className={`grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 bg-ink-950 px-4 py-3 transition hover:bg-ink-900 md:grid-cols-[3.5rem_1fr_12rem_7rem_9rem] ${p.visible ? '' : 'opacity-50'}`}>
                <ProductImage product={p} className="size-14 rounded-lg border border-ink-700 [&_p]:hidden [&>div.relative]:size-9 [&_svg]:size-5" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">
                    {p.name} <span className="font-normal text-steel">· {p.presentation}</span>
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-zinc-500">{p.id}</span>
                    {p.featured && <span className="inline-flex items-center gap-1 text-brand-400"><Star className="size-3 fill-current" />Destacado</span>}
                    {p.needsReview && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">Ficha a verificar</span>}
                    {!p.visible && <span className="rounded bg-zinc-700 px-1.5 py-0.5 text-zinc-300">Oculto</span>}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white md:hidden">{formatUYU(p.price)}</p>
                </div>
                <span className="hidden text-sm text-steel md:block">{categoryLabel(p.category)}</span>
                <span className="hidden text-right font-semibold text-white md:block">{formatUYU(p.price)}</span>
                <div className="flex justify-end gap-1">
                  <IconBtn label={p.visible ? 'Ocultar' : 'Mostrar'} onClick={() => upsertProduct({ ...p, visible: !p.visible })}>
                    {p.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </IconBtn>
                  <IconBtn label="Editar" onClick={() => setEditing(p)}><Pencil className="size-4" /></IconBtn>
                  <IconBtn label="Eliminar" danger onClick={() => del(p)}><Trash2 className="size-4" /></IconBtn>
                </div>
              </li>
            ))}
            {list.length === 0 && <li className="bg-ink-950 px-4 py-12 text-center text-sm text-steel">No hay productos con esos filtros.</li>}
          </ul>
        </section>
      </main>

      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          products={products}
          onSave={(p) => {
            const ok = upsertProduct(p);
            if (ok) flash(editing === 'new' ? 'Producto creado.' : 'Cambios guardados.');
            return ok;
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function IconBtn({ label, onClick, children, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid size-9 place-items-center rounded-lg text-steel transition hover:bg-ink-800 ${danger ? 'hover:text-red-400' : 'hover:text-white'}`}
    >
      {children}
    </button>
  );
}
