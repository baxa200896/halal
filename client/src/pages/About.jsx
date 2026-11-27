import { Link } from 'react-router-dom';
import { IconLeaf, IconMoon, IconShield, IconBag } from '../components/Icons';

const POINTS = [
  { icon: IconLeaf, title: 'Свежесть', text: 'Мясо охлаждённое, не замороженное. Готовим заказ ближе ко времени доставки.' },
  { icon: IconShield, title: 'Контроль качества', text: 'Осматриваем каждую партию и отбираем куски вручную перед отправкой.' },
  { icon: IconMoon, title: 'Халяль', text: 'Мы работаем с мясом халяль и готовы ответить на вопросы о происхождении продукции.' },
  { icon: IconBag, title: 'Честный вес', text: 'Вы сами выбираете вес в каталоге и видите стоимость заранее.' },
];

export default function About() {
  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold text-brand-900 sm:text-4xl">О магазине</h1>
      <div className="gold-rule" />

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="space-y-4 text-lg leading-relaxed text-stone-700">
          <p>
            «Свежее мясо HALAL» — интернет-магазин для тех, кто хочет покупать хорошее мясо без
            поездок на рынок и очередей. Мы собрали в одном каталоге говядину, баранину, домашнюю курицу,
            фарш и готовые наборы.
          </p>
          <p>
            Наша идея проста: свежий продукт, понятные цены за килограмм и удобный заказ. Выберите
            нужный вес, оформите заказ — мы подтвердим его по телефону и привезём мясо к вам.
          </p>
          <p>
            Если вы не уверены, какой кусок подойдёт для плова, шашлыка или бульона, — позвоните,
            и мы подскажем.
          </p>
          <Link to="/catalog" className="btn btn-primary mt-2 !px-7 !py-3">Перейти в каталог</Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {POINTS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-gold-400/60">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-3 font-sans text-base font-bold text-brand-900">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-stone-600">{text}</p>
            </div>
          ))}
        </div>
      </div>

      <section className="mt-14">
        <h2 className="text-2xl font-bold text-brand-900">Как это работает</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-4">
          {['Выберите мясо и вес в каталоге', 'Оформите заказ: имя, телефон, адрес', 'Мы позвоним и подтвердим заказ', 'Привезём свежее мясо к вам'].map((t, i) => (
            <li key={t} className="card flex items-start gap-3 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-400 font-bold text-brand-950">{i + 1}</span>
              <span className="text-sm text-stone-700">{t}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
