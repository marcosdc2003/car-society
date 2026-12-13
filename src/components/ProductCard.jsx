import { useState } from 'react';
import { Star } from 'lucide-react';
import { categoryLabel } from '../config/categories.js';
import { formatUYU } from '../lib/format.js';
import { productWhatsappUrl } from '../lib/whatsapp.js';
import ProductImage from './ProductImage.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';

export default function ProductCard({ group, onOpen }) {
  const [selectedId, setSelectedId] = useState(group.variants[0].id);
  const product = group.variants.find((v) => v.id === selectedId) ?? group.variants[0];
  const multi = group.variants.length > 1;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-ink-700 bg-ink-900 transition duration-300 hover:-translate-y-1 hover:border-brand-500/60 hover:shadow-2xl hover:shadow-brand-500/10">
      <button
        type="button"
        onClick={() => onOpen(product.id)}
        className="relative block text-left"
        aria-label={`Ver detalle de ${product.name} ${product.presentation}`}
      >
        <ProductImage product={product} className="aspect-[4/3] w-full" />
        {group.featured && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-lg">
            <Star className="size-3 fill-current" /> Destacado
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-400/90">
            {categoryLabel(product.category)}
          </p>
          <button type="button" onClick={() => onOpen(product.id)} className="mt-1 text-left">
            <h3 className="font-display text-xl font-extrabold uppercase italic leading-tight tracking-wide text-white transition group-hover:text-brand-400">
              {product.name}
            </h3>
          </button>
          <p className="mt-1 line-clamp-2 text-sm text-steel">{product.description}</p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Presentación">
          {group.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={v.id === product.id}
              onClick={() => setSelectedId(v.id)}
              disabled={!multi}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                v.id === product.id
                  ? 'border-brand-500 bg-brand-500/15 text-brand-400'
                  : 'border-ink-700 bg-ink-800 text-steel hover:border-zinc-500 hover:text-white'
              } ${!multi ? 'cursor-default' : ''}`}
            >
              {v.presentation || 'Único'}
            </button>
          ))}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-ink-700/70 pt-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-steel">Precio</p>
            <p className="font-display text-3xl font-extrabold italic leading-none text-white">
              {formatUYU(product.price)}
            </p>
          </div>
          <WhatsAppButton href={productWhatsappUrl(product)} size="sm" className="shrink-0">
            Consultar
          </WhatsAppButton>
        </div>
      </div>
    </article>
  );
}
