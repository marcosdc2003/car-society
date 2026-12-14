import { useState } from 'react';
import { CATEGORY_ICONS } from './icons.jsx';
import { resolveImage } from '../lib/imageCache.js';

/** Imagen del producto con un fallback de marca si no hay foto o falla la carga. */
export default function ProductImage({ product, className = '', large = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = failedSrc === product.image;
  const Icon = CATEGORY_ICONS[product.category] ?? CATEGORY_ICONS.limpieza;

  if (product.image && !failed) {
    return (
      <div className={`relative overflow-hidden bg-gradient-to-b from-zinc-800/40 to-ink-900 ${className}`}>
        <img
          src={resolveImage(product.image)}
          alt={`${product.name} ${product.presentation}`}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(product.image)}
          className="h-full w-full object-contain p-4 transition duration-500 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.16),transparent_60%),linear-gradient(180deg,#18181b,#111114)] ${className}`}
      role="img"
      aria-label={`${product.name} — imagen no disponible`}
    >
      <div className="bg-grid absolute inset-0 opacity-60" />
      <div className="absolute -bottom-10 left-1/2 h-24 w-3/4 -translate-x-1/2 rounded-full bg-brand-500/10 blur-2xl" />
      <div className={`relative grid place-items-center rounded-2xl border border-ink-700 bg-ink-950/70 shadow-inner transition duration-500 group-hover:border-brand-500/50 group-hover:scale-105 ${large ? 'size-24' : 'size-16'}`}>
        <Icon className={`${large ? 'size-11' : 'size-8'} text-brand-500`} strokeWidth={1.5} />
      </div>
      <p className={`relative mt-3 max-w-[85%] truncate text-center font-display font-extrabold uppercase italic tracking-wide text-chrome/80 ${large ? 'text-2xl' : 'text-base'}`}>
        {product.name}
      </p>
      {product.brand && (
        <p className="relative text-[10px] font-medium uppercase tracking-[0.3em] text-steel/70">{product.brand}</p>
      )}
    </div>
  );
}
