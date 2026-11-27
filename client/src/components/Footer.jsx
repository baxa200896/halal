import { Link } from 'react-router-dom';
import Logo from './Logo';
import { IconClock, IconMail, IconPhone, IconPin } from './Icons';
import { useStore } from '../context';

export default function Footer() {
  const { config } = useStore();
  const s = config.store;
  const tel = s.phone.replace(/[^\d+]/g, '');

  return (
    <footer className="mt-20 bg-brand-950 text-brand-100">
      <div className="h-1 bg-gradient-to-r from-brand-800 via-gold-400 to-ruby-600" />
      <div className="container-x grid gap-10 py-12 md:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-brand-200/80">
            Свежее мясо: говядина, баранина, домашняя курица, фарш и наборы. Заказ онлайн, доставка до двери.
          </p>
        </div>

        <div>
          <h3 className="font-sans text-sm font-semibold uppercase tracking-wider text-gold-400">Разделы</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {[
              ['/catalog', 'Каталог'],
              ['/about', 'О магазине'],
              ['/delivery', 'Доставка'],
              ['/contacts', 'Контакты'],
              ['/cart', 'Корзина'],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="hover:text-gold-300">{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-sans text-sm font-semibold uppercase tracking-wider text-gold-400">Контакты</h3>
          <ul className="mt-4 space-y-3 text-sm">
            {s.phone && (
              <li className="flex items-start gap-2.5">
                <IconPhone className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <a href={`tel:${tel}`} className="hover:text-gold-300">{s.phone}</a>
              </li>
            )}
            {s.address && (
              <li className="flex items-start gap-2.5">
                <IconPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <span>{s.address}</span>
              </li>
            )}
            {s.hours && (
              <li className="flex items-start gap-2.5">
                <IconClock className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <span>{s.hours}</span>
              </li>
            )}
            {s.email && (
              <li className="flex items-start gap-2.5">
                <IconMail className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <a href={`mailto:${s.email}`} className="hover:text-gold-300">{s.email}</a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-brand-200/60">
        © {new Date().getFullYear()} {s.name}. Все права защищены.
      </div>
    </footer>
  );
}
