import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import Reviews from '../components/Reviews';
import { IconBag, IconLeaf, IconMoon, IconShield } from '../components/Icons';
import { useStore } from '../context';

const HERO = [
  { src: '/img/beef-steak.svg', label: 'Говядина', cls: 'sm:translate-y-6 sm:-rotate-3' },
  { src: '/img/lamb-leg.svg', label: 'Баранина', cls: 'sm:-translate-y-2 sm:rotate-2' },
  { src: '/img/chicken-whole.svg', label: 'Домашняя курица', cls: 'sm:translate-y-8 sm:rotate-3' },
];

const ADVANTAGES = [
  { icon: IconLeaf, title: 'Свежесть', text: 'Охлаждённое мясо, без лишних складских остановок. Собираем заказ под вашу доставку.' },
  { icon: IconShield, title: 'Качество', text: 'Отбираем куски вручную и взвешиваем ровно столько, сколько вы заказали.' },
  { icon: IconMoon, title: 'Халяль', text: 'Мясо халяль для тех, кто внимательно относится к происхождению продуктов.' },
  { icon: IconBag, title: 'Удобный заказ', text: 'Выберите вес, оформите заказ за минуту — мы свяжемся для подтверждения.' },
];

export default function Home() {
  const { categories, products, status } = useStore();
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const featured = products.filter((p) => p.inStock).slice(0, 4);

  return (
    <>
      {/* Баннер */}
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-60" aria-hidden="true"
          style={{ background: 'radial-gradient(60% 80% at 85% 20%, rgba(230,191,92,.28), transparent 60%), radial-gradient(50% 70% at 0% 100%, rgba(214,40,57,.25), transparent 60%)' }} />
        <div className="container-x relative grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/50 bg-white/5 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold-300">
              <IconMoon className="h-3.5 w-3.5" /> Халяль · Охлаждённое мясо
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
              Свежее мясо — <span className="text-gold-400">качество, которому доверяют</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-brand-100/90">
              Говядина, баранина и домашняя курица. Выбирайте нужный вес и заказывайте с доставкой до двери.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/catalog" className="btn btn-gold !px-7 !py-3.5 text-base">Перейти в каталог</Link>
              <Link to="/delivery" className="btn btn-ghost-light !px-6 !py-3.5 text-base">Условия доставки</Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4" aria-label="Говядина, баранина и домашняя курица">
            {HERO.map((h) => (
              <figure key={h.label} className={`overflow-hidden rounded-2xl border-2 border-gold-400/70 bg-white shadow-2xl transition ${h.cls}`}>
                <img src={h.src} alt={h.label} width="800" height="600" className="aspect-[4/5] w-full object-cover" />
                <figcaption className="bg-white py-2 text-center text-xs font-bold text-brand-800 sm:text-sm">{h.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Преимущества */}
      <section className="container-x -mt-8 relative z-10" aria-label="Преимущества">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ADVANTAGES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="card flex flex-col p-5 shadow-md">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-gold-400/60">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-brand-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Категории */}
      {categories.length > 0 && (
        <section className="container-x mt-16" aria-labelledby="cats-title">
          <h2 id="cats-title" className="section-title">Что мы предлагаем</h2>
          <div className="gold-rule" />
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/catalog?category=${c.slug}`}
                  className="card flex h-full flex-col items-center gap-2 p-5 text-center transition hover:-translate-y-0.5 hover:border-gold-400 hover:shadow-md"
                >
                  <span className="text-4xl" aria-hidden="true">{c.emoji}</span>
                  <span className="font-semibold text-brand-900">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Товары */}
      <section className="container-x mt-16" aria-labelledby="featured-title">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="featured-title" className="section-title">Из нашего каталога</h2>
            <div className="gold-rule" />
          </div>
          <Link to="/catalog" className="text-sm font-semibold text-brand-700 hover:underline">Весь каталог →</Link>
        </div>
        {status === 'loading' && <p className="mt-8 text-stone-500">Загрузка каталога…</p>}
        {status === 'error' && <p className="mt-8 text-ruby-700">Не удалось загрузить каталог. Обновите страницу.</p>}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} categoryName={catName.get(p.categoryId)} />
          ))}
        </div>
      </section>

      <div className="mt-20">
        <Reviews />
      </div>

      {/* Призыв */}
      <section className="container-x mt-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 to-brand-950 px-6 py-10 text-center text-white sm:px-12">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-700 via-gold-400 to-ruby-600" />
          <h2 className="text-2xl font-bold sm:text-3xl">Закажите свежее мясо уже сегодня</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100/90">Выберите вес, добавьте в корзину — остальное мы возьмём на себя.</p>
          <Link to="/catalog" className="btn btn-gold mt-6 !px-8 !py-3.5 text-base">Выбрать мясо</Link>
        </div>
      </section>
    </>
  );
}
