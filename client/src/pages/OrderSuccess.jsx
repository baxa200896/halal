import { Link, Navigate, useLocation } from 'react-router-dom';
import { IconCheck } from '../components/Icons';
import { fmtMoney } from '../utils';

export default function OrderSuccess() {
  const { state } = useLocation();
  if (!state?.id) return <Navigate to="/" replace />;

  return (
    <div className="container-x py-20">
      <div className="card mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-brand-700 ring-4 ring-gold-400/50">
          <IconCheck className="h-8 w-8" />
        </span>
        <h1 className="mt-5 text-3xl font-extrabold text-brand-900">Заказ №{state.id} принят</h1>
        <p className="mt-3 text-stone-600">
          Мы свяжемся с вами по телефону, чтобы подтвердить заказ и согласовать время доставки.
        </p>
        <p className="mt-5 text-lg">
          Сумма заказа: <span className="font-extrabold text-ruby-600">{fmtMoney(state.total)}</span>
        </p>
        {state.deliveryFee > 0 && (
          <p className="text-sm text-stone-500">включая доставку {fmtMoney(state.deliveryFee)}</p>
        )}
        <Link to="/catalog" className="btn btn-primary mt-7 !px-7">Вернуться в каталог</Link>
      </div>
    </div>
  );
}
