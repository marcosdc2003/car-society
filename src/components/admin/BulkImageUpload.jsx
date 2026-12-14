import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, ImagePlus, Loader2, Upload, X } from 'lucide-react';
import { fileToCompressedDataUrl } from '../../lib/image.js';
import { slugify } from '../../lib/format.js';
import { groupProducts } from '../../lib/group.js';

const compact = (s) => slugify(s).replace(/-/g, '');

/**
 * Busca a qué producto corresponde un archivo por su nombre.
 * Devuelve 'p:<id>' (una presentación) o 'g:<clave de grupo>' (todas las presentaciones).
 */
function guessTarget(filename, products, groups) {
  const base = compact(filename.replace(/\.[^.]+$/, ''));
  if (!base) return '';
  const byId = products.find((p) => compact(p.id) === base);
  if (byId) return `p:${byId.id}`;
  const byNamePres = products.find((p) => compact(`${p.name} ${p.presentation}`) === base);
  if (byNamePres) return `p:${byNamePres.id}`;
  const asTarget = (g) => (g.variants.length === 1 ? `p:${g.variants[0].id}` : `g:${g.key}`);
  const byName = groups.find((g) => compact(g.name) === base);
  if (byName) return asTarget(byName);
  // Coincidencia parcial: el nombre de producto más largo contenido en el archivo
  const partial = groups
    .filter((g) => compact(g.name).length >= 3 && base.includes(compact(g.name)))
    .sort((a, b) => compact(b.name).length - compact(a.name).length)[0];
  return partial ? asTarget(partial) : '';
}

export default function BulkImageUpload({ products, onApply, onClose }) {
  const groups = useMemo(
    () => groupProducts(products).sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [products],
  );
  const [rows, setRows] = useState([]); // { file, dataUrl, target }
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const inputRef = useRef(null);

  const addFiles = async (fileList) => {
    const files = [...fileList].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    setBusy(true);
    const next = [];
    for (const file of files) {
      try {
        const dataUrl = await fileToCompressedDataUrl(file);
        next.push({ name: file.name, dataUrl, target: guessTarget(file.name, products, groups) });
      } catch {
        next.push({ name: file.name, dataUrl: '', target: '', error: 'No se pudo leer' });
      }
    }
    setRows((r) => [...r, ...next]);
    setBusy(false);
  };

  const idsFor = (target) => {
    if (target.startsWith('p:')) return [target.slice(2)];
    if (target.startsWith('g:')) {
      const g = groups.find((x) => x.key === target.slice(2));
      return g ? g.variants.filter((v) => !onlyMissing || !v.image).map((v) => v.id) : [];
    }
    return [];
  };

  const assignments = rows.filter((r) => r.dataUrl && r.target);
  const affected = new Set(assignments.flatMap((r) => idsFor(r.target)));

  const apply = () => {
    const map = new Map();
    for (const r of assignments) for (const id of idsFor(r.target)) map.set(id, r.dataUrl);
    onApply(map);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Carga masiva de fotos">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="animate-pop-in relative flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-ink-700 bg-ink-900 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4 border-b border-ink-700 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase italic text-white">Carga masiva de fotos</h2>
            <p className="mt-0.5 text-sm text-steel">
              Arrastrá todas las fotos juntas. Se asignan solas según el nombre del archivo (ej. <code className="text-chrome">v-floc.jpg</code> → todas las presentaciones de V-FLOC; <code className="text-chrome">v-floc-5-l.jpg</code> → solo la de 5 L).
            </p>
          </div>
          <button type="button" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-lg text-steel hover:bg-ink-800 hover:text-white" aria-label="Cerrar">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
            className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center transition ${
              dragging ? 'border-brand-500 bg-brand-500/10' : 'border-ink-700 bg-ink-950/50 hover:border-brand-500/60'
            }`}
          >
            {busy ? <Loader2 className="size-8 animate-spin text-brand-500" /> : <Upload className="size-8 text-brand-500" />}
            <p className="mt-3 font-semibold text-white">{busy ? 'Procesando fotos…' : 'Soltá las fotos acá o tocá para elegirlas'}</p>
            <p className="mt-1 text-xs text-steel">JPG, PNG o WebP. Se achican y comprimen solas (no hace falta prepararlas).</p>
          </button>
          <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />

          {rows.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="text-steel">
                  {assignments.length} de {rows.length} fotos asignadas · {affected.size} presentaciones
                </p>
                <label className="flex cursor-pointer items-center gap-2 text-steel">
                  <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} className="accent-brand-500" />
                  No reemplazar fotos existentes
                </label>
              </div>
              <ul className="divide-y divide-ink-700/70 overflow-hidden rounded-2xl border border-ink-700">
                {rows.map((r, i) => {
                  const count = r.target ? idsFor(r.target).length : 0;
                  return (
                    <li key={i} className="flex items-center gap-3 bg-ink-950 p-3">
                      {r.dataUrl ? (
                        <img src={r.dataUrl} alt="" className="size-14 shrink-0 rounded-lg border border-ink-700 bg-ink-800 object-contain" />
                      ) : (
                        <div className="grid size-14 shrink-0 place-items-center rounded-lg border border-ink-700"><ImagePlus className="size-5 text-steel" /></div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{r.name}</p>
                        <select
                          value={r.target}
                          onChange={(e) => setRows((all) => all.map((x, j) => (j === i ? { ...x, target: e.target.value } : x)))}
                          className={`mt-1 w-full rounded-lg border bg-ink-900 px-2 py-1.5 text-sm text-white focus:border-brand-500 focus:outline-none ${r.target ? 'border-ink-700' : 'border-amber-500/60'}`}
                        >
                          <option value="">— Elegí el producto —</option>
                          {groups.map((g) => (
                            <optgroup key={g.key} label={g.name}>
                              {g.variants.length > 1 && <option value={`g:${g.key}`}>{g.name} (todas las presentaciones)</option>}
                              {g.variants.map((v) => (
                                <option key={v.id} value={`p:${v.id}`}>{v.name} · {v.presentation}</option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        {r.error && <p className="mt-1 text-xs text-red-400">{r.error}</p>}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {r.target ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-400"><CheckCircle2 className="size-3.5" /> {count}</span>
                        ) : (
                          <span className="text-xs text-amber-400">Sin asignar</span>
                        )}
                        <button type="button" onClick={() => setRows((all) => all.filter((_, j) => j !== i))} className="text-xs text-steel hover:text-red-400">Quitar</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-ink-700 px-5 py-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-ink-700 px-4 py-2.5 text-sm font-semibold text-steel hover:text-white">Cancelar</button>
          <button
            type="button"
            disabled={!affected.size || busy}
            onClick={apply}
            className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Asignar fotos a {affected.size} presentaciones
          </button>
        </div>
      </div>
    </div>
  );
}
