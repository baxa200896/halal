import { useEffect, useState } from 'react';
import { api } from '../api';
import { IconStar, Stars } from './Icons';

export default function Reviews() {
  const [reviews, setReviews] = useState(null);
  const [form, setForm] = useState({ author: '', rating: 5, text: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text }

  useEffect(() => {
    api.reviews().then(setReviews).catch(() => setReviews([]));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.addReview(form);
      setMsg({ ok: true, text: res.message });
      setForm({ author: '', rating: 5, text: '' });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container-x" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="section-title">Отзывы покупателей</h2>
      <div className="gold-rule" />

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-3">
          {reviews === null && <p className="text-stone-500">Загрузка отзывов…</p>}
          {reviews && reviews.length === 0 && (
            <div className="card flex h-full min-h-40 items-center justify-center p-8 text-center text-stone-600">
              Пока нет отзывов. Станьте первым, кто поделится впечатлением о нашем мясе.
            </div>
          )}
          {reviews && reviews.length > 0 && (
            <ul className="grid gap-4 sm:grid-cols-2">
              {reviews.map((r) => (
                <li key={r.id} className="card p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-brand-900">{r.author}</span>
                    <Stars value={r.rating} />
                  </div>
                  <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-stone-700">{r.text}</p>
                  <p className="mt-3 text-xs text-stone-400">
                    {new Date(r.createdAt).toLocaleDateString('ru-RU')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form onSubmit={submit} className="card space-y-4 p-5 lg:col-span-2">
          <h3 className="text-lg font-bold text-brand-900">Оставить отзыв</h3>
          <div>
            <label className="label" htmlFor="rv-author">Ваше имя</label>
            <input id="rv-author" className="input" value={form.author} onChange={set('author')} maxLength={60} required />
          </div>
          <div>
            <span className="label">Оценка</span>
            <div className="flex gap-1" role="radiogroup" aria-label="Оценка">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={form.rating === n}
                  aria-label={`${n} из 5`}
                  onClick={() => setForm((f) => ({ ...f, rating: n }))}
                  className={`rounded-lg p-1 ${n <= form.rating ? 'text-gold-500' : 'text-stone-300'} hover:text-gold-500`}
                >
                  <IconStar className="h-7 w-7" filled />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="rv-text">Отзыв</label>
            <textarea id="rv-text" className="input min-h-28" value={form.text} onChange={set('text')} maxLength={1000} required />
          </div>
          {msg && (
            <p role="status" className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-brand-50 text-brand-800' : 'bg-ruby-50 text-ruby-700'}`}>
              {msg.text}
            </p>
          )}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy ? 'Отправка…' : 'Отправить отзыв'}
          </button>
          <p className="text-xs text-stone-500">Отзыв появится на сайте после проверки.</p>
        </form>
      </div>
    </section>
  );
}
