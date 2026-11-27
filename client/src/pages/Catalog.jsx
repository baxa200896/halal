import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context';

export default function Catalog() {
  const { categories, products, status, error, reload } = useStore();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');

  const active = params.get('category') || '';
  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const counts = useMemo(() => {
    const m = new Map();
    products.forEach((p) => m.set(p.categorySlug, (m.get(p.categorySlug) || 0) + 1));
    return m;
  }, [products]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!active || p.categorySlug === active) &&
        (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)),
    );
  }, [products, active, query]);

  const choose = (slug) => setParams(slug ? { category: slug } : {}, { replace: true });

  const tab = (isActive) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${
      isActive
        ? 'border-brand-700 bg-brand-700 text-white'
        : 'border-stone-300 bg-white text-stone-700 hover:border-brand-600 hover:text-brand-800'
    }`;

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold text-brand-900 sm:text-4xl">Каталог</h1>
      <div className="gold-rule" />

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0" role="tablist" aria-label="Категории">
          <button role="tab" aria-selected={!active} className={tab(!active)} onClick={() => choose('')}>
            Все <span className="opacity-70">({products.length})</span>
          </button>
          {categories.map((c) => (
            <button key={c.id} role="tab" aria-selected={active === c.slug} className={tab(active === c.slug)} onClick={() => choose(c.slug)}>
              <span aria-hidden="true">{c.emoji}</span> {c.name} <span className="opacity-70">({counts.get(c.slug) || 0})</span>
            </button>
          ))}
        </div>
        <div className="lg:w-72">
          <label className="sr-only" htmlFor="search">Поиск по каталогу</label>
          <input id="search" type="search" className="input" placeholder="Поиск по каталогу…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {status === 'loading' && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="card h-80 animate-pulse bg-stone-100" />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className="card mt-8 p-8 text-center">
          <p className="text-ruby-700">{error || 'Не удалось загрузить каталог'}</p>
          <button className="btn btn-primary mt-4" onClick={reload}>Повторить</button>
        </div>
      )}

      {status === 'ready' && shown.length === 0 && (
        <div className="card mt-8 p-10 text-center text-stone-600">
          Ничего не найдено. Попробуйте другую категорию или запрос.
        </div>
      )}

      {status === 'ready' && shown.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((p) => (
            <ProductCard key={p.id} product={p} categoryName={catName.get(p.categoryId)} />
          ))}
        </div>
      )}
    </div>
  );
}
