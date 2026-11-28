import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import OrdersTab from './OrdersTab';
import ProductsTab from './ProductsTab';
import CategoriesTab from './CategoriesTab';
import ReviewsTab from './ReviewsTab';
import { api } from '../api';

const TABS = [
  { id: 'orders', label: 'Заказы', Comp: OrdersTab },
  { id: 'products', label: 'Товары', Comp: ProductsTab },
  { id: 'categories', label: 'Категории', Comp: CategoriesTab },
  { id: 'reviews', label: 'Отзывы', Comp: ReviewsTab },
];

export default function Admin() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('orders');

  const toLogin = useCallback(() => navigate('/admin/login', { replace: true }), [navigate]);

  // Любой дочерний экран вызывает fail(err): при 401 возвращаем на страницу входа
  const fail = useCallback((err) => {
    if (err?.status === 401) toLogin();
  }, [toLogin]);

  useEffect(() => {
    document.title = 'Панель администратора';
    api.admin.me().then((r) => setUser(r.username)).catch(toLogin);
  }, [toLogin]);

  const logout = async () => {
    // Сервер аннулирует токен в БД и удалит cookie; даже при ошибке локально выходим.
    await api.admin.logout().catch(() => {});
    toLogin();
  };

  if (!user) return <div className="p-10 text-center text-stone-500">Проверяем доступ…</div>;
  const Active = TABS.find((t) => t.id === tab).Comp;

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-600 sm:inline">Админ-панель</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-stone-500 sm:inline">{user}</span>
            <Link to="/" className="btn btn-outline btn-sm">На сайт</Link>
            <button onClick={logout} className="btn btn-outline btn-sm">Выйти</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4" aria-label="Разделы админ-панели">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
                tab === t.id ? 'border-brand-700 text-brand-800' : 'border-transparent text-stone-500 hover:text-brand-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Active fail={fail} />
      </main>
    </div>
  );
}
