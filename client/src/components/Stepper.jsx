import { useEffect, useState } from 'react';
import { IconMinus, IconPlus } from './Icons';
import { MAX_KG, normalizeWeight } from '../utils';

const show = (v) => String(v).replace('.', ',');

/** Выбор веса в кг: кнопки −/+ и ручной ввод; значение всегда кратно шагу товара */
export default function Stepper({ value, step, onChange, max = MAX_KG, label = 'Вес в килограммах' }) {
  const [text, setText] = useState(show(value));
  useEffect(() => {
    setText(show(value));
  }, [value]);

  const commit = () => {
    const n = Number(text.replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) {
      setText(show(value));
      return;
    }
    const next = normalizeWeight(n, step, max);
    setText(show(next));
    if (next !== value) onChange(next);
  };

  const change = (delta) => onChange(normalizeWeight(value + delta, step, max));

  return (
    <div className="inline-flex items-center rounded-xl border border-stone-300 bg-white">
      <button
        type="button"
        onClick={() => change(-step)}
        disabled={value <= step}
        className="flex h-9 w-9 items-center justify-center rounded-l-xl text-stone-600 hover:bg-stone-100 disabled:opacity-30"
        aria-label="Уменьшить вес"
      >
        <IconMinus className="h-4 w-4" />
      </button>
      <label className="flex items-center">
        <span className="sr-only">{label}</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          onMouseUp={(e) => e.preventDefault()}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          inputMode="decimal"
          className="w-12 border-0 bg-transparent p-0 text-center text-sm font-semibold focus:outline-none focus:ring-0"
        />
        <span className="pr-2 text-xs text-stone-500">кг</span>
      </label>
      <button
        type="button"
        onClick={() => change(step)}
        disabled={value + step > max + 1e-9}
        className="flex h-9 w-9 items-center justify-center rounded-r-xl text-stone-600 hover:bg-stone-100 disabled:opacity-30"
        aria-label="Увеличить вес"
      >
        <IconPlus className="h-4 w-4" />
      </button>
    </div>
  );
}
