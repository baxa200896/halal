import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { calcDelivery, lineTotal, normalizeWeight } from './utils';

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

const CART_KEY = 'halal_cart_v1';

const DEFAULT_CONFIG = {
  store: {
    name: 'Свежее мясо HALAL',
    phone: '',
    email: '',
    address: '',
    hours: '',
    mapLat: 55.7558,
    mapLon: 37.6173,
  },
  delivery: { fee: 300, freeFrom: 3000 },
};

function loadCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (l) => Number.isInteger(l?.productId) && Number.isFinite(l?.weight) && l.weight > 0,
    );
  } catch {
    return [];
  }
}

export function StoreProvider({ children }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [cart, setCart] = useState(loadCart); // [{ productId, weight }]

  const load = useCallback(async () => {
    try {
      const [cfg, cats, prods] = await Promise.all([api.config(), api.categories(), api.products()]);
      setConfig(cfg);
      setCategories(cats);
      setProducts(prods);
      setStatus('ready');
      setError('');
    } catch (e) {
      setError(e.message);
      setStatus((s) => (s === 'ready' ? s : 'error'));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  // Каталог загружен: убираем из корзины удалённые товары и подгоняем вес под шаг
  useEffect(() => {
    if (status !== 'ready') return;
    setCart((prev) => {
      const next = prev
        .filter((l) => byId.has(l.productId))
        .map((l) => ({ ...l, weight: normalizeWeight(l.weight, byId.get(l.productId).step) }));
      const same = next.length === prev.length && next.every((l, i) => l.weight === prev[i].weight);
      return same ? prev : next;
    });
  }, [status, byId]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* приватный режим — корзина живёт до закрытия вкладки */
    }
  }, [cart]);

  const addToCart = useCallback((productId, weight) => {
    setCart((prev) => {
      const found = prev.find((l) => l.productId === productId);
      const p = byId.get(productId);
      if (found) {
        const w = p ? normalizeWeight(found.weight + weight, p.step) : found.weight + weight;
        return prev.map((l) => (l.productId === productId ? { ...l, weight: w } : l));
      }
      return [...prev, { productId, weight }];
    });
  }, [byId]);

  const setWeight = useCallback((productId, weight) => {
    setCart((prev) => prev.map((l) => (l.productId === productId ? { ...l, weight } : l)));
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCart((prev) => prev.filter((l) => l.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  // Строки корзины с данными товара; цена всегда актуальная, из каталога
  const lines = useMemo(
    () =>
      cart
        .map((l) => {
          const product = byId.get(l.productId);
          if (!product) return null;
          return {
            ...l,
            product,
            unavailable: !product.inStock,
            total: lineTotal(product.pricePerKg, l.weight),
          };
        })
        .filter(Boolean),
    [cart, byId],
  );

  const totals = useMemo(() => {
    const goods =
      Math.round(lines.filter((l) => !l.unavailable).reduce((s, l) => s + l.total * 100, 0)) / 100;
    const delivery = calcDelivery(goods, config.delivery);
    return { goods, delivery, total: Math.round((goods + delivery) * 100) / 100 };
  }, [lines, config.delivery]);

  const value = {
    config,
    categories,
    products,
    status,
    error,
    reload: load,
    cart: {
      lines,
      count: lines.length,
      totals,
      hasUnavailable: lines.some((l) => l.unavailable),
      add: addToCart,
      setWeight,
      remove: removeFromCart,
      clear: clearCart,
    },
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
