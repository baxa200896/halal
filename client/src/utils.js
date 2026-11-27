export const toGrams = (kg) => Math.round(kg * 1000);

/** Сумма строки в рублях — считается так же, как на сервере (через копейки и граммы) */
export const lineTotal = (pricePerKg, kg) =>
  Math.round((Math.round(pricePerKg * 100) * toGrams(kg)) / 1000) / 100;

export const fmtMoney = (n) =>
  new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);

export const fmtKg = (kg) =>
  `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 }).format(kg)} кг`;

export const fmtDate = (iso) =>
  new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const MAX_KG = 50;

/** Округляет вес до шага товара: минимум один шаг, максимум 50 кг */
export function normalizeWeight(kg, step, max = MAX_KG) {
  const maxSteps = Math.max(1, Math.floor(max / step + 1e-9));
  const steps = Math.min(maxSteps, Math.max(1, Math.round(kg / step)));
  return Number((steps * step).toFixed(3));
}

export const calcDelivery = (goods, { fee, freeFrom }) =>
  goods <= 0 || goods >= freeFrom ? 0 : fee;

export const ORDER_STATUS = {
  new: { label: 'Новый', cls: 'bg-blue-100 text-blue-800' },
  confirmed: { label: 'Подтверждён', cls: 'bg-amber-100 text-amber-800' },
  delivering: { label: 'В доставке', cls: 'bg-purple-100 text-purple-800' },
  done: { label: 'Выполнен', cls: 'bg-brand-100 text-brand-800' },
  cancelled: { label: 'Отменён', cls: 'bg-stone-200 text-stone-700' },
};

export const FALLBACK_IMG = '/img/placeholder.svg';
