import { lazy, Suspense, useEffect } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Cart from './pages/Cart';
import OrderSuccess from './pages/OrderSuccess';
import About from './pages/About';
import Delivery from './pages/Delivery';
import Contacts from './pages/Contacts';
import NotFound from './pages/NotFound';

// Админка грузится отдельным файлом — покупателям она не нужна
const Admin = lazy(() => import('./admin/Admin'));
const AdminLogin = lazy(() => import('./admin/AdminLogin'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

const Loading = () => <div className="p-10 text-center text-stone-500">Загрузка…</div>;

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="catalog" element={<Catalog />} />
            <Route path="cart" element={<Cart />} />
            <Route path="order-success" element={<OrderSuccess />} />
            <Route path="about" element={<About />} />
            <Route path="delivery" element={<Delivery />} />
            <Route path="contacts" element={<Contacts />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="admin/login" element={<AdminLogin />} />
          <Route path="admin" element={<Admin />} />
        </Routes>
      </Suspense>
    </>
  );
}
