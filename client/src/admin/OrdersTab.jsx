import { useCallback, useEffect, useState } from 'react';
import { ErrorBox } from './ui';
import { api } from '../api';
import { ORDER_STATUS, fmtDate, fmtKg, fmtMoney } from '../utils';

const POLL_MS = 30_000;

export default function OrdersTab({ fail }) {
  const [filter, setFilter] = useState('');
  const [data, setData] = useState({ orders: [], counts: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await api.admin.orders(filter));
      setError('');
    } catch (e) {
      fail(e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filter, fail]);

  // Новые заказы подтягиваются автоматически
  useEffect(() => {
    setLoading(true);
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  const changeStatus = async (order, status) => {
    setData((d) => ({ ...d, orders: d.orders.map((o) => (o.id === order.id ? { ...o, status } : o)) }));
    try {
      await api.admin.setOrderStatus(order.id, status);
    } catch (e) {
      fail(e);
      setError(e.message);
    }
    load();
  };

  const total = Object.values(data.counts).reduce((a, b) => a + b, 0);
  const chip = (active) =>
    `whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
      active ? 'border-brand-700 bg-brand-700 text-white' : 'border-stone-300 bg-white text-stone-700 hover:border-brand-600'
    }`;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-bold text-brand-900">Заказы</h1>
        <button className="btn btn-outline btn-sm" onClick={load}>Обновить</button>
      </div>

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <button className={chip(filter === '')} onClick={() => setFilter('')}>Все ({total})</button>
        {Object.entries(ORDER_STATUS).map(([key, s]) => (
          <button key={key} className={chip(filter === key)} onClick={() => setFilter(key)}>
            {s.label} ({data.counts[key] || 0})
          </button>
        ))}
      </div>

      <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>
      {loading && <p className="mt-6 text-stone-500">Загрузка…</p>}
      {!loading && data.orders.length === 0 && (
        <div className="card mt-4 p-10 text-center text-stone-500">Заказов пока нет.</div>
      )}

      <ul className="mt-4 space-y-4">
        {data.orders.map((o) => (
          <li key={o.id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-stone-50 px-4 py-3">
              <div>
                <span className="font-bold text-brand-900">Заказ №{o.id}</span>
                <span className="ml-3 text-sm text-stone-500">{fmtDate(o.createdAt)}</span>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ORDER_STATUS[o.status].cls}`}>{ORDER_STATUS[o.status].label}</span>
                <span className="sr-only">Статус заказа №{o.id}</span>
                <select className="input !w-auto !py-1.5" value={o.status} onChange={(e) => changeStatus(o, e.target.value)}>
                  {Object.entries(ORDER_STATUS).map(([key, s]) => (
                    <option key={key} value={key}>{s.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 p-4 md:grid-cols-2">
              <dl className="space-y-1 text-sm">
                <div><dt className="inline text-stone-500">Клиент: </dt><dd className="inline font-semibold">{o.customerName}</dd></div>
                <div>
                  <dt className="inline text-stone-500">Телефон: </dt>
                  <dd className="inline font-semibold"><a className="text-brand-700 hover:underline" href={`tel:${o.phone.replace(/[^\d+]/g, '')}`}>{o.phone}</a></dd>
                </div>
                <div><dt className="inline text-stone-500">Адрес: </dt><dd className="inline font-semibold">{o.address}</dd></div>
                {o.comment && <div><dt className="inline text-stone-500">Комментарий: </dt><dd className="inline whitespace-pre-line">{o.comment}</dd></div>}
              </dl>

              <div>
                <table className="w-full text-sm">
                  <tbody>
                    {o.items.map((it, i) => (
                      <tr key={i} className="border-b border-stone-100 last:border-0">
                        <td className="py-1.5 pr-2">{it.name}</td>
                        <td className="whitespace-nowrap py-1.5 pr-2 text-stone-500">{fmtKg(it.weight)} × {fmtMoney(it.pricePerKg)}</td>
                        <td className="whitespace-nowrap py-1.5 text-right font-semibold">{fmtMoney(it.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-2 space-y-0.5 text-right text-sm">
                  <p className="text-stone-500">Доставка: {o.deliveryFee ? fmtMoney(o.deliveryFee) : 'бесплатно'}</p>
                  <p className="text-lg font-extrabold text-ruby-600">Итого: {fmtMoney(o.total)}</p>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
