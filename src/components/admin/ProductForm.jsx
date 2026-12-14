import { useState } from 'react';
import { ImagePlus, Save, Trash2, X } from 'lucide-react';
import { CATEGORIES } from '../../config/categories.js';
import { fileToCompressedDataUrl } from '../../lib/image.js';
import { EMPTY_PRODUCT, uniqueId } from '../../lib/products.js';
import ProductImage from '../ProductImage.jsx';

const input =
  'w-full rounded-xl border border-ink-700 bg-ink-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-steel">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export default function ProductForm({ product, products, onSave, onClose }) {
  const isNew = !product?.id;
  const [form, setForm] = useState(() => {
    const p = product ?? EMPTY_PRODUCT;
    return { ...p, usageText: (p.usage ?? []).join('\n'), price: p.price || '' };
  });
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setForm((f) => ({ ...f, image: dataUrl }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('El nombre es obligatorio.');
    const price = Number(String(form.price).replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(price) || price < 0) return setError('Ingresá un precio válido (solo números, ej: 1150).');
    const { usageText, ...rest } = form;
    const id = isNew ? uniqueId(`${form.name} ${form.presentation}`, products) : form.id;
    const ok = onSave({ ...rest, id, price, usage: usageText.split('\n') });
    if (ok !== false) onClose();
  };

  const isDataUrl = form.image?.startsWith('data:');

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={isNew ? 'Nuevo producto' : 'Editar producto'}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <form onSubmit={submit} className="relative flex h-full w-full max-w-2xl flex-col border-l border-ink-700 bg-ink-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink-700 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase italic text-white">
              {isNew ? (product ? 'Nueva presentación' : 'Nuevo producto') : 'Editar producto'}
            </h2>
            {!isNew && <p className="font-mono text-xs text-zinc-500">id: {form.id}</p>}
          </div>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-lg text-steel hover:bg-ink-800 hover:text-white" aria-label="Cerrar">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre *" className="sm:col-span-2">
              <input className={input} value={form.name} onChange={set('name')} placeholder="Ej: V-PAINT PRO" autoFocus />
            </Field>
            <Field label="Presentación" hint="Ej: 500 ml · 1,5 L · Kit x 5 · Unidad">
              <input className={input} value={form.presentation} onChange={set('presentation')} placeholder="500 ml" />
            </Field>
            <Field label="Precio ($ UYU) *" hint="Solo números, sin puntos ni $.">
              <input className={input} value={form.price} onChange={set('price')} inputMode="numeric" placeholder="1150" />
            </Field>
            <Field label="Categoría">
              <select className={input} value={form.category} onChange={set('category')}>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Marca">
              <input className={input} value={form.brand} onChange={set('brand')} placeholder="Vonixx" />
            </Field>
          </div>

          <div className="rounded-2xl border border-ink-700 bg-ink-950/50 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-steel">Imagen</p>
            <div className="flex gap-4">
              <ProductImage product={form} className="size-28 shrink-0 rounded-xl border border-ink-700" />
              <div className="flex-1 space-y-2">
                <input
                  className={input}
                  value={isDataUrl ? '' : form.image}
                  onChange={set('image')}
                  placeholder={isDataUrl ? 'Imagen subida (guardada en el navegador)' : '/products/mi-producto.webp o https://…'}
                />
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs font-semibold text-white hover:border-brand-500">
                    <ImagePlus className="size-4" /> {uploading ? 'Procesando…' : 'Subir foto'}
                    <input type="file" accept="image/*" className="hidden" onChange={onFile} />
                  </label>
                  {form.image && (
                    <button type="button" onClick={() => setForm((f) => ({ ...f, image: '' }))} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-steel hover:text-red-400">
                      <Trash2 className="size-3.5" /> Quitar
                    </button>
                  )}
                </div>
                <p className="text-xs text-zinc-500">
                  Recomendado: subir el archivo a <code className="text-zinc-400">public/products/</code> del repo y poner su ruta.
                  “Subir foto” la comprime y guarda dentro del JSON (práctico, pero pesa más).
                </p>
              </div>
            </div>
          </div>

          <Field label="Descripción">
            <textarea className={`${input} min-h-24`} value={form.description} onChange={set('description')} placeholder="Qué es y para qué sirve…" />
          </Field>
          <Field label="Modo de uso" hint="Un paso por línea.">
            <textarea className={`${input} min-h-36 font-mono text-xs leading-relaxed`} value={form.usageText} onChange={set('usageText')} placeholder={'Lavar y secar la superficie.\nAplicar con microfibra…'} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Dilución">
              <input className={input} value={form.dilution} onChange={set('dilution')} placeholder="Listo para usar / 1:100…" />
            </Field>
            <Field label="Precauciones">
              <input className={input} value={form.precautions} onChange={set('precautions')} placeholder="Usar guantes…" />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['visible', 'Visible en catálogo'],
              ['featured', 'Destacado'],
              ['needsReview', 'Ficha a verificar'],
            ].map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-ink-700 bg-ink-950/50 px-3.5 py-3 text-sm text-chrome has-[:checked]:border-brand-500/60">
                <input type="checkbox" checked={!!form[key]} onChange={set(key)} className="size-4 accent-brand-500" />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-ink-700 bg-ink-900 px-5 py-4">
          <p className="text-sm text-red-400" role="alert">{error}</p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-ink-700 px-4 py-2.5 text-sm font-semibold text-steel hover:text-white">
              Cancelar
            </button>
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
              <Save className="size-4" /> Guardar
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
