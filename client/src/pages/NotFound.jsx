import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="font-serif text-7xl font-extrabold text-gold-500">404</p>
      <h1 className="mt-3 text-2xl font-bold text-brand-900">Страница не найдена</h1>
      <p className="mt-2 text-stone-600">Возможно, ссылка устарела или в адресе опечатка.</p>
      <Link to="/" className="btn btn-primary mt-6 !px-7">На главную</Link>
    </div>
  );
}
