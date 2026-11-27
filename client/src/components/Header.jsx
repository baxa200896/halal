import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Logo from './Logo';
import { IconBag, IconClose, IconMenu } from './Icons';
import { useStore } from '../context';

const LINKS = [
  { to: '/', label: 'Главная', end: true },
  { to: '/catalog', label: 'Каталог' },
  { to: '/about', label: 'О магазине' },
  { to: '/delivery', label: 'Доставка' },
  { to: '/contacts', label: 'Контакты' },
];

const linkCls = ({ isActive }) =>
  `rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
    isActive ? 'bg-brand-50 text-brand-800' : 'text-stone-600 hover:bg-stone-100 hover:text-brand-800'
  }`;

export default function Header() {
  const [open, setOpen] = useState(false);
  const { cart } = useStore();
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="h-1 bg-gradient-to-r from-brand-800 via-gold-400 to-ruby-600" />
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link to="/" aria-label="Свежее мясо HALAL — на главную">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Основное меню">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/cart"
            className="btn btn-primary relative !px-3.5"
            aria-label={`Корзина, позиций: ${cart.count}`}
          >
            <IconBag />
            <span className="hidden sm:inline">Корзина</span>
            {cart.count > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ruby-600 px-1 text-[11px] font-bold text-white ring-2 ring-white">
                {cart.count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="btn btn-outline !px-2.5 md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          >
            {open ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-stone-200 bg-white md:hidden" aria-label="Мобильное меню">
          <div className="container-x flex flex-col gap-1 py-3">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
                {l.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
