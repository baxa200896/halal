import { useCallback, useEffect, useState } from 'react';
import { ErrorBox } from './ui';
import { api } from '../api';

function Row({ cat, onChanged, onError }) {
  const [form, setForm] = useState({ name: cat.name, emoji: cat.emoji, sortOrder: String(cat.sortOrder) });
  const [busy, setBusy] = useState(false);
  const dirty = form.name !== cat.name || form.emoji !== cat.emoji || form.sortOrder !== String(cat.sortOrder);

  const save = async () => {
    setBusy(true);
    try {
      await api.admin.updateCategory(cat.id, { ...form, sortOrder: Number(form.sortOrder) || 0 });
      onChanged();
    } catch (e) {
      onError(e);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Удалить категорию «${cat.name}»?`)) return;
    try {
      await api.admin.deleteCategory(cat.id);
      onChanged();
    } catch (e) {
      onError(e);
    }
  };

  return (
    <li className="card flex flex-wrap items-center gap-3 p-3">
      <label className="sr-only" htmlFor={`e${cat.id}`}>Эмодзи</label>
      <input id={`e${cat.id}`} className="input !w-16 text-center text-lg" value={form.emoji} maxLength={8} onChange={(e) => setForm({ ...form, emoji: e.target.value })} />
      <label className="sr-only" htmlFor={`n${cat.id}`}>Название</label>
      <input id={`n${cat.id}`} className="input min-w-40 flex-1" value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <label className="flex items-center gap-2 text-sm text-stone-500">
        Порядок
        <input className="input !w-20" inputMode="numeric" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
      </label>
      <span className="text-sm text-stone-500">Товаров: {cat.productCount}</span>
      <div className="ml-auto flex gap-2">
        <button className="btn btn-primary btn-sm" onClick={save} disabled={!dirty || busy}>Сохранить</button>
        <button className="btn btn-sm border border-ruby-500/40 text-ruby-600 hover:bg-ruby-50" onClick={remove}>Удалить</button>
      </div>
    </li>
  );
}

export default function CategoriesTab({ fail }) {
  const [cats, setCats] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', emoji: '', sortOrder: '' });
  const [busy, setBusy] = useState(false);

  const onError = useCallback((e) => {
    fail(e);
    setError(e.message);
  }, [fail]);

  const load = useCallback(async () => {
    try {
      setCats(await api.admin.categories());
      setError('');
    } catch (e) {
      onError(e);
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => { load(); }, [load]);

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.admin.createCategory({ ...form, sortOrder: Number(form.sortOrder) || cats.length });
      setForm({ name: '', emoji: '', sortOrder: '' });
      load();
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-brand-900">Категории</h1>

      <form onSubmit={add} className="card mt-4 flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label" htmlFor="c-emoji">Эмодзи</label>
          <input id="c-emoji" className="input !w-20 text-center text-lg" placeholder="🥩" maxLength={8} value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} />
        </div>
        <div className="min-w-48 flex-1">
          <label className="label" htmlFor="c-name">Новая категория</label>
          <input id="c-name" className="input" placeholder="Например, Субпродукты" maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>
        <button className="btn btn-primary" disabled={busy}>Добавить</button>
      </form>

      <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>
      {loading && <p className="mt-6 text-stone-500">Загрузка…</p>}
      <ul className="mt-4 space-y-3">
        {cats.map((c) => <Row key={`${c.id}-${c.name}-${c.emoji}-${c.sortOrder}`} cat={c} onChanged={load} onError={onError} />)}
      </ul>
      <p className="mt-4 text-sm text-stone-500">Категорию с товарами удалить нельзя — сначала перенесите или удалите товары.</p>
    </div>
  );
}
