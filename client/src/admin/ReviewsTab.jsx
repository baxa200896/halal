import { useCallback, useEffect, useState } from 'react';
import { ErrorBox } from './ui';
import { Stars } from '../components/Icons';
import { api } from '../api';
import { fmtDate } from '../utils';

export default function ReviewsTab({ fail }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const onError = useCallback((e) => {
    fail(e);
    setError(e.message);
  }, [fail]);

  const load = useCallback(async () => {
    try {
      setReviews(await api.admin.reviews());
      setError('');
    } catch (e) {
      onError(e);
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => { load(); }, [load]);

  const toggle = async (r) => {
    try {
      await api.admin.setReviewApproved(r.id, !r.approved);
      load();
    } catch (e) {
      onError(e);
    }
  };

  const remove = async (r) => {
    if (!window.confirm('Удалить отзыв?')) return;
    try {
      await api.admin.deleteReview(r.id);
      load();
    } catch (e) {
      onError(e);
    }
  };

  const pending = reviews.filter((r) => !r.approved).length;

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-brand-900">Отзывы</h1>
      <p className="mt-1 text-sm text-stone-500">
        Новые отзывы не видны на сайте, пока вы их не опубликуете.{pending > 0 && <b className="text-ruby-600"> Ждут проверки: {pending}.</b>}
      </p>

      <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>
      {loading && <p className="mt-6 text-stone-500">Загрузка…</p>}
      {!loading && reviews.length === 0 && <div className="card mt-4 p-10 text-center text-stone-500">Отзывов пока нет.</div>}

      <ul className="mt-4 space-y-3">
        {reviews.map((r) => (
          <li key={r.id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-brand-900">{r.author}</span>
                <Stars value={r.rating} />
                <span className="text-xs text-stone-400">{fmtDate(r.createdAt)}</span>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r.approved ? 'bg-brand-100 text-brand-800' : 'bg-amber-100 text-amber-800'}`}>
                {r.approved ? 'Опубликован' : 'Ждёт проверки'}
              </span>
            </div>
            <p className="mt-2 whitespace-pre-line break-words text-sm text-stone-700">{r.text}</p>
            <div className="mt-3 flex gap-2">
              <button className={`btn btn-sm ${r.approved ? 'btn-outline' : 'btn-primary'}`} onClick={() => toggle(r)}>
                {r.approved ? 'Скрыть' : 'Опубликовать'}
              </button>
              <button className="btn btn-sm border border-ruby-500/40 text-ruby-600 hover:bg-ruby-50" onClick={() => remove(r)}>Удалить</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
