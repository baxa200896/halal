import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { ErrorBox } from './ui';
import { adminToken, api } from '../api';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Вход в панель администратора';
    if (adminToken.get()) navigate('/admin', { replace: true });
  }, [navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.admin.login(form.username, form.password);
      adminToken.set(res.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-950 p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="text-center font-serif text-xl font-bold text-brand-900">Панель администратора</h1>
        <div>
          <label className="label" htmlFor="u">Логин</label>
          <input id="u" className="input" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
        </div>
        <div>
          <label className="label" htmlFor="p">Пароль</label>
          <input id="p" type="password" className="input" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </div>
        <ErrorBox>{error}</ErrorBox>
        <button className="btn btn-primary w-full !py-3" disabled={busy}>{busy ? 'Входим…' : 'Войти'}</button>
        <Link to="/" className="block text-center text-sm text-stone-500 hover:text-brand-700">← Вернуться на сайт</Link>
      </form>
    </div>
  );
}
