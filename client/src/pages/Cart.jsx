import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Stepper from '../components/Stepper';
import { IconTrash } from '../components/Icons';
import { api } from '../api';
import { useStore } from '../context';
import { FALLBACK_IMG, fmtMoney } from '../utils';

export default function Cart() {
  const { cart, config, reload } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', phone: '', address: '', comment: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const { totals } = cart;
  const { delivery } = config;

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Укажите имя';
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15 || !/^[\d\s()+\-]+$/.test(form.phone.trim())) {
      e.phone = 'Укажите корректный номер телефона';
    }
    if (form.address.trim().length < 5) e.address = 'Укажите адрес доставки';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (cart.hasUnavailable) {
      setServerError('Удалите из корзины товары, которых нет в наличии.');
      return;
    }
    if (!validate()) return;
    setBusy(true);
    try {
      const order = await api.createOrder({
        ...form,
        items: cart.lines.map((l) => ({ productId: l.productId, weight: l.weight })),
      });
      cart.clear();
      navigate('/order-success', { state: order, replace: true });
    } catch (err) {
      setServerError(err.message);
      if (err.status === 409) reload();
    } finally {
      setBusy(false);
    }
  };

  if (cart.lines.length === 0) {
    return (
      <div className="container-x py-20 text-center">
        <h1 className="text-3xl font-extrabold text-brand-900">Корзина пуста</h1>
        <p className="mt-3 text-stone-600">Добавьте мясо из каталога, и оно появится здесь.</p>
        <Link to="/catalog" className="btn btn-primary mt-6 !px-7 !py-3">Перейти в каталог</Link>
      </div>
    );
  }

  const field = (id, label, props = {}) => (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} className={`input ${errors[id] ? '!border-ruby-500' : ''}`} value={form[id]} onChange={set(id)} aria-invalid={!!errors[id]} {...props} />
      {errors[id] && <p className="mt-1 text-xs text-ruby-600">{errors[id]}</p>}
    </div>
  );

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold text-brand-900 sm:text-4xl">Корзина</h1>
      <div className="gold-rule" />

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <ul className="space-y-4 lg:col-span-3">
          {cart.lines.map((l) => (
            <li key={l.productId} className={`card flex gap-4 p-4 ${l.unavailable ? 'border-ruby-500/60 bg-ruby-50/40' : ''}`}>
              <img
                src={l.product.imageUrl || FALLBACK_IMG}
                alt=""
                width="96"
                height="96"
                className="h-20 w-20 shrink-0 rounded-xl bg-stone-100 object-cover sm:h-24 sm:w-24"
                onError={(e) => { if (!e.currentTarget.src.endsWith(FALLBACK_IMG)) e.currentTarget.src = FALLBACK_IMG; }}
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-sans text-base font-bold text-brand-900">{l.product.name}</h2>
                    <p className="text-sm text-stone-500">{fmtMoney(l.product.pricePerKg)} за 1 кг</p>
                  </div>
                  <button type="button" onClick={() => cart.remove(l.productId)} className="rounded-lg p-2 text-stone-400 hover:bg-ruby-50 hover:text-ruby-600" aria-label={`Удалить «${l.product.name}»`}>
                    <IconTrash className="h-5 w-5" />
                  </button>
                </div>
                {l.unavailable ? (
                  <p className="mt-2 text-sm font-semibold text-ruby-700">Нет в наличии — удалите из корзины</p>
                ) : (
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                    <Stepper value={l.weight} step={l.product.step} onChange={(w) => cart.setWeight(l.productId, w)} label={`Вес: ${l.product.name}`} />
                    <span className="text-lg font-extrabold text-brand-900">{fmtMoney(l.total)}</span>
                  </div>
                )}
              </div>
            </li>
          ))}
          <li>
            <button type="button" className="text-sm font-semibold text-stone-500 hover:text-ruby-600" onClick={() => { if (window.confirm('Очистить корзину?')) cart.clear(); }}>
              Очистить корзину
            </button>
          </li>
        </ul>

        <form onSubmit={submit} noValidate className="card h-fit space-y-4 p-5 lg:sticky lg:top-24 lg:col-span-2">
          <h2 className="font-serif text-xl font-bold text-brand-900">Оформление заказа</h2>

          <dl className="space-y-1.5 border-b border-stone-200 pb-4 text-sm">
            <div className="flex justify-between"><dt className="text-stone-600">Товары</dt><dd className="font-semibold">{fmtMoney(totals.goods)}</dd></div>
            <div className="flex justify-between">
              <dt className="text-stone-600">Доставка</dt>
              <dd className="font-semibold">{totals.delivery === 0 ? 'Бесплатно' : fmtMoney(totals.delivery)}</dd>
            </div>
            {totals.delivery > 0 && (
              <p className="text-xs text-stone-500">До бесплатной доставки: {fmtMoney(delivery.freeFrom - totals.goods)}</p>
            )}
            <div className="flex items-baseline justify-between pt-2 text-base">
              <dt className="font-bold text-brand-900">Итого</dt>
              <dd className="text-2xl font-extrabold text-ruby-600">{fmtMoney(totals.total)}</dd>
            </div>
          </dl>

          {field('name', 'Имя', { autoComplete: 'name', maxLength: 100 })}
          {field('phone', 'Телефон', { type: 'tel', autoComplete: 'tel', placeholder: '+7 900 000-00-00', maxLength: 30 })}
          {field('address', 'Адрес доставки', { autoComplete: 'street-address', placeholder: 'Город, улица, дом, квартира', maxLength: 300 })}
          <div>
            <label className="label" htmlFor="comment">Комментарий (необязательно)</label>
            <textarea id="comment" className="input min-h-20" value={form.comment} onChange={set('comment')} maxLength={500} />
          </div>

          {serverError && <p role="alert" className="rounded-lg bg-ruby-50 px-3 py-2 text-sm text-ruby-700">{serverError}</p>}

          <button className="btn btn-red w-full !py-3.5 text-base" disabled={busy}>
            {busy ? 'Отправляем…' : 'Подтвердить заказ'}
          </button>
          <p className="text-xs text-stone-500">Итоговая сумма рассчитывается по текущим ценам. Вес может незначительно отличаться при сборке — стоимость уточнит оператор.</p>
        </form>
      </div>
    </div>
  );
}
