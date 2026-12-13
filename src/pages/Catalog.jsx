import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { CATEGORIES } from '../config/categories.js';
import { useProducts } from '../context/ProductsContext.jsx';
import { normalize } from '../lib/format.js';
import { groupProducts } from '../lib/group.js';
import Header from '../components/Header.jsx';
import Hero from '../components/Hero.jsx';
import Toolbar from '../components/Toolbar.jsx';
import ProductCard from '../components/ProductCard.jsx';
import ProductModal from '../components/ProductModal.jsx';
import Footer from '../components/Footer.jsx';
import WhatsAppFab from '../components/WhatsAppFab.jsx';
import { CATEGORY_ICONS } from '../components/icons.jsx';

// Palabras clave extra por categoría para que la búsqueda entienda "vitrificado", "shampoo", etc.
const CATEGORY_KEYWORDS = {
  proteccion: 'vitrificado coating ceramico sellador proteccion tratamiento',
  ceras: 'cera wax carnauba sellador brillo plasticos',
  neumaticos: 'neumatico cubierta goma rueda pretinho',
  limpieza: 'limpieza shampoo lavado descontaminado apc multiuso vidrio llanta',
  cuero: 'cuero tapizado asiento',
  accesorios: 'microfibra toalla pincel cepillo manopla accesorio',
};

function sortGroups(groups, sort) {
  const list = [...groups];
  if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  if (sort === 'price-asc') list.sort((a, b) => a.minPrice - b.minPrice);
  if (sort === 'price-desc') list.sort((a, b) => b.minPrice - a.minPrice);
  if (sort === 'relevance') list.sort((a, b) => Number(b.featured) - Number(a.featured));
  return list;
}

export default function Catalog() {
  const { products, hasLocalChanges, discardLocalChanges } = useProducts();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(params.get('cat') || 'all');
  const [sort, setSort] = useState('relevance');
  const deferredQuery = useDeferredValue(query);

  const visible = useMemo(() => products.filter((p) => p.visible), [products]);
  const allGroups = useMemo(() => groupProducts(visible), [visible]);

  const searched = useMemo(() => {
    const terms = normalize(deferredQuery).split(/\s+/).filter(Boolean);
    if (!terms.length) return allGroups;
    return allGroups.filter((g) => {
      const hay = normalize(
        [g.name, CATEGORY_KEYWORDS[g.category], ...g.variants.map((v) => `${v.presentation} ${v.description} ${v.brand}`)].join(' '),
      );
      return terms.every((t) => hay.includes(t));
    });
  }, [allGroups, deferredQuery]);

  const counts = useMemo(() => {
    const c = {};
    for (const g of searched) c[g.category] = (c[g.category] ?? 0) + 1;
    return c;
  }, [searched]);

  const filtered = useMemo(
    () => sortGroups(category === 'all' ? searched : searched.filter((g) => g.category === category), sort),
    [searched, category, sort],
  );

  // Sin búsqueda ni filtro → mostramos secciones por categoría
  const sectioned = category === 'all' && !deferredQuery.trim() && sort === 'relevance';

  // Modal con deep-link (?p=id-del-producto)
  const openId = params.get('p');
  const openGroup = openId ? allGroups.find((g) => g.variants.some((v) => v.id === openId)) : null;
  const setOpen = useCallback(
    (id) =>
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        if (id) next.set('p', id);
        else next.delete('p');
        return next;
      }, { replace: !!openId && !!id }),
    [setParams, openId],
  );
  const closeModal = useCallback(() => setOpen(null), [setOpen]);

  const changeCategory = (id) => {
    setCategory(id);
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {hasLocalChanges && (
        <div className="relative z-50 bg-brand-600 px-4 py-2 text-center text-xs font-medium text-white">
          Estás viendo una vista previa con cambios locales del panel (solo en este navegador).{' '}
          <a href="/admin" className="underline">Ir al panel</a> ·{' '}
          <button type="button" onClick={discardLocalChanges} className="underline">Descartar</button>
        </div>
      )}
      <Header />
      <main>
        <Hero productCount={allGroups.length} />

        <section id="catalogo" className="mx-auto max-w-7xl scroll-mt-16 px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-2 pb-6 pt-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-500">Catálogo</p>
              <h2 className="font-display text-4xl font-extrabold uppercase italic text-white sm:text-5xl">Nuestros productos</h2>
            </div>
            <p className="text-sm text-steel">
              {filtered.length} {filtered.length === 1 ? 'producto' : 'productos'} · precios en $ UYU
            </p>
          </div>

          <Toolbar
            query={query}
            onQuery={setQuery}
            category={category}
            onCategory={changeCategory}
            sort={sort}
            onSort={setSort}
            counts={counts}
            total={searched.length}
          />

          <div className="pt-8">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center rounded-3xl border border-dashed border-ink-700 py-20 text-center">
                <SearchX className="size-10 text-steel" />
                <p className="mt-4 text-lg font-semibold text-white">No encontramos productos</p>
                <p className="mt-1 text-sm text-steel">Probá con otra palabra o escribinos y te ayudamos a encontrarlo.</p>
                <button
                  type="button"
                  onClick={() => { setQuery(''); setCategory('all'); }}
                  className="mt-5 rounded-xl border border-ink-700 px-4 py-2 text-sm font-semibold text-white hover:border-brand-500"
                >
                  Ver todo el catálogo
                </button>
              </div>
            ) : sectioned ? (
              <div className="space-y-16">
                {CATEGORIES.map((c) => {
                  const groups = filtered.filter((g) => g.category === c.id);
                  if (!groups.length) return null;
                  const Icon = CATEGORY_ICONS[c.id];
                  return (
                    <section key={c.id} aria-labelledby={`cat-${c.id}`}>
                      <div className="mb-6 flex items-center gap-3">
                        <span className="grid size-10 place-items-center rounded-xl border border-brand-500/30 bg-brand-500/10">
                          <Icon className="size-5 text-brand-500" />
                        </span>
                        <h3 id={`cat-${c.id}`} className="font-display text-2xl leading-none sm:text-3xl font-extrabold uppercase italic text-chrome">
                          {c.label}
                        </h3>
                        <span className="h-px flex-1 bg-gradient-to-r from-ink-700 to-transparent" />
                        <button type="button" onClick={() => changeCategory(c.id)} className="whitespace-nowrap text-sm text-steel hover:text-brand-400">
                          Ver {groups.length}
                        </button>
                      </div>
                      <Grid groups={groups} onOpen={setOpen} />
                    </section>
                  );
                })}
              </div>
            ) : (
              <Grid groups={filtered} onOpen={setOpen} />
            )}
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppFab />

      {openGroup && (
        <ProductModal group={openGroup} productId={openId} onSelect={setOpen} onClose={closeModal} />
      )}
    </>
  );
}

function Grid({ groups, onOpen }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {groups.map((g) => (
        <ProductCard key={g.key} group={g} onOpen={onOpen} />
      ))}
    </div>
  );
}
