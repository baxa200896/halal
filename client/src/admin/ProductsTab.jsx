import { useCallback, useEffect, useState } from 'react';
import { ErrorBox, Modal } from './ui';
import { api } from '../api';
import { FALLBACK_IMG, fmtMoney } from '../utils';

const EMPTY = { name: '', categoryId: '', description: '', pricePerKg: '', step: '0.5', imageUrl: '', inStock: true };

function ProductForm({ product, categories, onClose, onSaved, fail }) {
  const [form, setForm] = useState(
    product
      ? { ...product, pricePerKg: String(product.pricePerKg), step: String(product.step) }
      : { ...EMPTY, categoryId: categories[0]?.id ?? '' },
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const num = (v) => Number(String(v).replace(',', '.'));

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const { url } = await api.admin.upload(file);
      setForm((f) => ({ ...f, imageUrl: url }));
    } catch (err) {
      fail(err);
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const body = {
      name: form.name,
      categoryId: Number(form.categoryId),
      description: form.description,
      pricePerKg: num(form.pricePerKg),
      step: num(form.step),
      imageUrl: form.imageUrl,
      inStock: form.inStock,
    };
    try {
      if (product) await api.admin.updateProduct(product.id, body);
      else await api.admin.createProduct(body);
      onSaved();
    } catch (err) {
      fail(err);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={product ? 'Изменить товар' : 'Новый товар'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="pf-name">Название</label>
            <input id="pf-name" className="input" value={form.name} onChange={set('name')} maxLength={120} required />
          </div>
          <div>
            <label className="label" htmlFor="pf-cat">Категория</label>
            <select id="pf-cat" className="input" value={form.categoryId} onChange={set('categoryId')} required>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="pf-price">Цена за 1 кг, ₽</label>
            <input id="pf-price" className="input" inputMode="decimal" value={form.pricePerKg} onChange={set('pricePerKg')} required />
          </div>
          <div>
            <label className="label" htmlFor="pf-step">Шаг веса, кг</label>
            <input id="pf-step" className="input" inputMode="decimal" value={form.step} onChange={set('step')} required />
            <p className="mt-1 text-xs text-stone-500">Минимальный заказ равен одному шагу (например 0,5 или 1)</p>
          </div>
          <label className="flex items-center gap-2 self-center pt-5 text-sm font-medium">
            <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={form.inStock} onChange={(e) => setForm((f) => ({ ...f, inStock: e.target.checked }))} />
            В наличии
          </label>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="pf-desc">Описание</label>
            <textarea id="pf-desc" className="input min-h-24" value={form.description} onChange={set('description')} maxLength={1000} />
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 p-4">
          <p className="label">Фотография</p>
          <div className="flex flex-wrap items-start gap-4">
            <img
              src={form.imageUrl || FALLBACK_IMG}
              alt="Предпросмотр"
              className="h-24 w-32 rounded-lg bg-stone-100 object-cover"
              onError={(e) => { if (!e.currentTarget.src.endsWith(FALLBACK_IMG)) e.currentTarget.src = FALLBACK_IMG; }}
            />
            <div className="min-w-0 flex-1 space-y-2">
              <label className="btn btn-outline btn-sm cursor-pointer">
                {uploading ? 'Загрузка…' : 'Загрузить файл'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} disabled={uploading} />
              </label>
              <p className="text-xs text-stone-500">JPG, PNG или WebP, до 5 МБ</p>
              <label className="sr-only" htmlFor="pf-img">Ссылка на фото</label>
              <input id="pf-img" className="input" placeholder="…или вставьте ссылку https://…" value={form.imageUrl} onChange={set('imageUrl')} maxLength={500} />
            </div>
          </div>
        </div>

        <ErrorBox>{error}</ErrorBox>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-outline" onClick={onClose}>Отмена</button>
          <button className="btn btn-primary" disabled={busy || uploading}>{busy ? 'Сохраняем…' : 'Сохранить'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function ProductsTab({ fail }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null); // null | 'new' | product
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [catFilter, setCatFilter] = useState('');

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([api.admin.products(), api.admin.categories()]);
      setProducts(p);
      setCategories(c);
      setError('');
    } catch (e) {
      fail(e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [fail]);

  useEffect(() => { load(); }, [load]);

  const remove = async (p) => {
    if (!window.confirm(`Удалить «${p.name}»? Уже оформленные заказы сохранятся.`)) return;
    try {
      await api.admin.deleteProduct(p.id);
      load();
    } catch (e) {
      fail(e);
      setError(e.message);
    }
  };

  const toggleStock = async (p) => {
    try {
      await api.admin.updateProduct(p.id, { ...p, inStock: !p.inStock });
      load();
    } catch (e) {
      fail(e);
      setError(e.message);
    }
  };

  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const shown = products.filter((p) => !catFilter || String(p.categoryId) === catFilter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-bold text-brand-900">Товары</h1>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="pf-filter">Фильтр по категории</label>
          <select id="pf-filter" className="input !w-auto" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="">Все категории</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => setEditing('new')} disabled={categories.length === 0}>+ Добавить товар</button>
        </div>
      </div>
      {categories.length === 0 && !loading && <p className="mt-3 text-sm text-stone-600">Сначала создайте хотя бы одну категорию.</p>}

      <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>
      {loading && <p className="mt-6 text-stone-500">Загрузка…</p>}

      <ul className="mt-4 space-y-3">
        {shown.map((p) => (
          <li key={p.id} className="card flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap">
            <img
              src={p.imageUrl || FALLBACK_IMG}
              alt=""
              className={`h-16 w-20 shrink-0 rounded-lg bg-stone-100 object-cover ${p.inStock ? '' : 'opacity-50 grayscale'}`}
              onError={(e) => { if (!e.currentTarget.src.endsWith(FALLBACK_IMG)) e.currentTarget.src = FALLBACK_IMG; }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-brand-900">{p.name}</p>
              <p className="text-sm text-stone-500">{catName.get(p.categoryId)} · шаг {p.step} кг</p>
            </div>
            <p className="whitespace-nowrap text-lg font-extrabold text-ruby-600">{fmtMoney(p.pricePerKg)}<span className="text-xs font-medium text-stone-500"> /кг</span></p>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <button className={`btn btn-sm ${p.inStock ? 'btn-outline' : 'btn-gold'}`} onClick={() => toggleStock(p)}>
                {p.inStock ? 'В наличии' : 'Нет в наличии'}
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => setEditing(p)}>Изменить</button>
              <button className="btn btn-sm border border-ruby-500/40 text-ruby-600 hover:bg-ruby-50" onClick={() => remove(p)}>Удалить</button>
            </div>
          </li>
        ))}
      </ul>
      {!loading && shown.length === 0 && <div className="card mt-4 p-10 text-center text-stone-500">Товаров нет.</div>}

      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
          fail={fail}
        />
      )}
    </div>
  );
}
