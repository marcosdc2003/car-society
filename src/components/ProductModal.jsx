import { useEffect, useRef, useState } from 'react';
import { Check, FlaskConical, Info, Link as LinkIcon, ListChecks, TriangleAlert, X } from 'lucide-react';
import { categoryLabel } from '../config/categories.js';
import { formatUYU } from '../lib/format.js';
import { productWhatsappUrl } from '../lib/whatsapp.js';
import ProductImage from './ProductImage.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';

export default function ProductModal({ group, productId, onSelect, onClose }) {
  const product = group.variants.find((v) => v.id === productId) ?? group.variants[0];
  const closeRef = useRef(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* sin permisos de portapapeles */
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="animate-pop-in relative flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-ink-700 bg-ink-900 shadow-2xl sm:rounded-3xl">
        <div className="absolute right-3 top-3 z-10 flex gap-2">
          <button
            type="button"
            onClick={copyLink}
            className="grid size-10 place-items-center rounded-full border border-ink-700 bg-ink-950/80 text-steel backdrop-blur transition hover:text-white"
            aria-label="Copiar enlace del producto"
            title="Copiar enlace"
          >
            {copied ? <Check className="size-4 text-brand-500" /> : <LinkIcon className="size-4" />}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="grid size-10 place-items-center rounded-full border border-ink-700 bg-ink-950/80 text-steel backdrop-blur transition hover:text-white"
            aria-label="Cerrar"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="grid overflow-y-auto md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <ProductImage product={product} large className="h-60 w-full shrink-0 sm:h-72 md:h-auto md:min-h-[420px]" />

          <div className="flex flex-col gap-5 p-5 sm:p-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
                {categoryLabel(product.category)}
                {product.brand && <span className="text-steel"> · {product.brand}</span>}
              </p>
              <h2 id="modal-title" className="mt-1 pr-20 font-display text-4xl font-extrabold uppercase italic leading-none tracking-wide text-white">
                {product.name}
              </h2>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-steel">Presentación</p>
              <div className="flex flex-wrap gap-2">
                {group.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onSelect(v.id)}
                    aria-pressed={v.id === product.id}
                    className={`rounded-xl border px-3.5 py-2 text-left transition ${
                      v.id === product.id
                        ? 'border-brand-500 bg-brand-500/15'
                        : 'border-ink-700 bg-ink-800 hover:border-zinc-500'
                    }`}
                  >
                    <span className={`block text-sm font-bold ${v.id === product.id ? 'text-brand-400' : 'text-white'}`}>
                      {v.presentation || 'Único'}
                    </span>
                    <span className="block text-xs text-steel">{formatUYU(v.price)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink-700 bg-ink-950/60 p-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-steel">Precio · {product.presentation}</p>
                <p className="font-display text-4xl font-extrabold italic leading-none text-white">
                  {formatUYU(product.price)} <span className="text-base font-semibold not-italic text-steel">UYU</span>
                </p>
              </div>
              <WhatsAppButton href={productWhatsappUrl(product)} size="lg" className="w-full sm:w-auto">
                Consultar por WhatsApp
              </WhatsAppButton>
            </div>

            <section>
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-chrome">
                <Info className="size-4 text-brand-500" /> Descripción
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-steel">{product.description}</p>
            </section>

            {product.usage?.length > 0 && (
              <section>
                <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-chrome">
                  <ListChecks className="size-4 text-brand-500" /> Modo de uso
                </h3>
                <ol className="mt-3 space-y-2.5">
                  {product.usage.map((step, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed text-steel">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-500/15 text-xs font-bold text-brand-400">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {(product.dilution || product.precautions) && (
              <div className="grid gap-3 sm:grid-cols-2">
                {product.dilution && (
                  <div className="rounded-xl border border-ink-700 bg-ink-800/60 p-3.5">
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-chrome">
                      <FlaskConical className="size-4 text-brand-500" /> Dilución
                    </p>
                    <p className="mt-1.5 text-sm text-steel">{product.dilution}</p>
                  </div>
                )}
                {product.precautions && (
                  <div className="rounded-xl border border-ink-700 bg-ink-800/60 p-3.5">
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-chrome">
                      <TriangleAlert className="size-4 text-brand-500" /> Precauciones
                    </p>
                    <p className="mt-1.5 text-sm text-steel">{product.precautions}</p>
                  </div>
                )}
              </div>
            )}

            <p className="border-t border-ink-700/70 pt-4 text-xs leading-relaxed text-steel/80">
              {product.needsReview
                ? 'Indicaciones generales. Para la ficha técnica completa de este producto (dilución exacta, superficies compatibles y rendimiento) consultanos por WhatsApp. '
                : 'Indicaciones de referencia. '}
              Leé siempre la etiqueta del envase antes de usar.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
