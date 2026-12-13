import { ArrowUpDown, Search, X } from 'lucide-react';
import { CATEGORIES } from '../config/categories.js';
import { CATEGORY_ICONS } from './icons.jsx';

export const SORTS = [
  { id: 'relevance', label: 'Destacados' },
  { id: 'name', label: 'Nombre A–Z' },
  { id: 'price-asc', label: 'Menor precio' },
  { id: 'price-desc', label: 'Mayor precio' },
];

export default function Toolbar({ query, onQuery, category, onCategory, sort, onSort, counts, total }) {
  const chips = [{ id: 'all', label: 'Todos', short: 'Todos' }, ...CATEGORIES];
  return (
    <div className="sticky top-16 z-30 -mx-4 border-b border-ink-700/70 bg-ink-950/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
      <div className="flex items-center gap-2 sm:gap-3">
        <label className="relative flex-1">
          <span className="sr-only">Buscar productos</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-steel" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Buscar: cera, vitrificado, neumáticos…"
            className="h-11 w-full rounded-xl border border-ink-700 bg-ink-900 pl-10 pr-10 text-sm text-white placeholder:text-zinc-500 transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQuery('')}
              className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-steel hover:bg-ink-800 hover:text-white"
              aria-label="Limpiar búsqueda"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
        <label className="relative w-36 shrink-0 sm:w-44 md:w-52">
          <span className="sr-only">Ordenar</span>
          <ArrowUpDown className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-steel" />
          <select
            value={sort}
            onChange={(e) => onSort(e.target.value)}
            className="h-11 w-full appearance-none rounded-xl border border-ink-700 bg-ink-900 pl-10 pr-4 text-sm text-white focus:border-brand-500 focus:outline-none"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="scrollbar-none -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Categorías">
        {chips.map((c) => {
          const active = category === c.id;
          const Icon = CATEGORY_ICONS[c.id];
          const count = c.id === 'all' ? total : counts[c.id] ?? 0;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategory(c.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                active
                  ? 'border-brand-500 bg-brand-500 text-white shadow-lg shadow-brand-500/25'
                  : 'border-ink-700 bg-ink-900 text-steel hover:border-brand-500/50 hover:text-white'
              }`}
            >
              {Icon && <Icon className="size-4" />}
              <span className="lg:hidden">{c.short}</span>
              <span className="hidden lg:inline">{c.label}</span>
              <span className={`rounded-full px-1.5 text-[11px] ${active ? 'bg-white/20' : 'bg-ink-800 text-zinc-400'}`}>{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
