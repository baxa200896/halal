import { useEffect, useRef, useState } from 'react';
import Stepper from './Stepper';
import { IconBag, IconCheck } from './Icons';
import { useStore } from '../context';
import { FALLBACK_IMG, fmtMoney, lineTotal } from '../utils';

export default function ProductCard({ product, categoryName }) {
  const { cart } = useStore();
  const [weight, setWeight] = useState(product.step);
  const [added, setAdded] = useState(false);
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    setWeight(product.step);
  }, [product.step]);

  const add = () => {
    cart.add(product.id, weight);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1600);
  };

  return (
    <article className="card group flex flex-col overflow-hidden transition hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
        <img
          src={product.imageUrl || FALLBACK_IMG}
          alt={product.name}
          width="800"
          height="600"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (!e.currentTarget.src.endsWith(FALLBACK_IMG)) e.currentTarget.src = FALLBACK_IMG;
          }}
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${product.inStock ? '' : 'opacity-50 grayscale'}`}
        />
        {categoryName && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            {categoryName}
          </span>
        )}
        {!product.inStock && (
          <span className="absolute right-3 top-3 rounded-full bg-ruby-600 px-2.5 py-1 text-xs font-semibold text-white">
            Нет в наличии
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg font-bold leading-snug text-brand-900">{product.name}</h3>
        <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm text-stone-600">{product.description}</p>

        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-2xl font-extrabold text-ruby-600">{fmtMoney(product.pricePerKg)}</span>
          <span className="text-sm text-stone-500">за 1 кг</span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <Stepper value={weight} step={product.step} onChange={setWeight} />
          <span className="text-sm font-semibold text-stone-700">
            {fmtMoney(lineTotal(product.pricePerKg, weight))}
          </span>
        </div>

        <button
          type="button"
          onClick={add}
          disabled={!product.inStock}
          className={`btn mt-3 w-full ${added ? 'btn-gold' : 'btn-primary'}`}
        >
          {added ? (
            <>
              <IconCheck className="h-4 w-4" /> Добавлено
            </>
          ) : (
            <>
              <IconBag className="h-4 w-4" /> Добавить в корзину
            </>
          )}
        </button>
      </div>
    </article>
  );
}
