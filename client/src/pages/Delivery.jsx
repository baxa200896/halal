import { Link } from 'react-router-dom';
import { IconClock, IconPhone, IconTruck } from '../components/Icons';
import { useStore } from '../context';
import { fmtMoney } from '../utils';

export default function Delivery() {
  const { config } = useStore();
  const { fee, freeFrom } = config.delivery;

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold text-brand-900 sm:text-4xl">Доставка</h1>
      <div className="gold-rule" />

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <div className="card p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-gold-400/60"><IconTruck className="h-6 w-6" /></span>
          <h2 className="mt-4 font-sans text-lg font-bold text-brand-900">Стоимость</h2>
          <p className="mt-2 text-stone-600">
            Доставка — <b>{fmtMoney(fee)}</b>.
            При заказе от <b>{fmtMoney(freeFrom)}</b> доставка <b className="text-brand-700">бесплатная</b>.
          </p>
        </div>
        <div className="card p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-gold-400/60"><IconPhone className="h-6 w-6" /></span>
          <h2 className="mt-4 font-sans text-lg font-bold text-brand-900">Подтверждение</h2>
          <p className="mt-2 text-stone-600">
            После оформления мы звоним по указанному номеру, уточняем детали и согласовываем удобное время.
          </p>
        </div>
        <div className="card p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-gold-400/60"><IconClock className="h-6 w-6" /></span>
          <h2 className="mt-4 font-sans text-lg font-bold text-brand-900">Зона и время</h2>
          <p className="mt-2 text-stone-600">
            Зону доставки и ближайшее время оператор уточняет при подтверждении заказа.
          </p>
        </div>
      </div>

      <section className="mt-10 rounded-2xl border border-gold-400/50 bg-gold-100/50 p-6">
        <h2 className="font-sans text-lg font-bold text-brand-900">Что важно знать</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-stone-700">
          <li>Мясо весовое: итоговая стоимость может немного измениться после сборки заказа, оператор сообщит об этом заранее.</li>
          <li>Принимайте заказ при курьере: проверьте целостность упаковки и свежесть продукта.</li>
          <li>Если нужен особый срок или объём (праздник, большая компания), укажите это в комментарии к заказу.</li>
        </ul>
      </section>

      <Link to="/catalog" className="btn btn-primary mt-8 !px-7 !py-3">Выбрать мясо</Link>
    </div>
  );
}
