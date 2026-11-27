import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool } from './db.js';
import { config } from './config.js';
import { HttpError, asyncH, str, mapProduct } from './util.js';

export const publicRouter = Router();

const limiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: message },
  });

const orderLimiter = limiter(10 * 60 * 1000, 20, 'Слишком много заказов с одного адреса. Попробуйте позже.');
const reviewLimiter = limiter(60 * 60 * 1000, 5, 'Слишком много отзывов. Попробуйте позже.');

const MAX_GRAMS_PER_ITEM = 50_000;

publicRouter.get('/config', (req, res) => {
  res.json({ store: config.store, delivery: config.delivery });
});

publicRouter.get(
  '/categories',
  asyncH(async (req, res) => {
    const { rows } = await pool.query(
      'SELECT id, slug, name, emoji FROM categories ORDER BY sort_order, id',
    );
    res.json(rows);
  }),
);

publicRouter.get(
  '/products',
  asyncH(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT p.*, c.slug AS category_slug
         FROM products p JOIN categories c ON c.id = p.category_id
        ORDER BY c.sort_order, c.id, p.id`,
    );
    res.json(rows.map(mapProduct));
  }),
);

publicRouter.get(
  '/reviews',
  asyncH(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT id, author, rating, text, created_at AS "createdAt"
         FROM reviews WHERE approved ORDER BY created_at DESC LIMIT 30`,
    );
    res.json(rows);
  }),
);

publicRouter.post(
  '/reviews',
  reviewLimiter,
  asyncH(async (req, res) => {
    const author = str(req.body?.author, 60);
    const text = str(req.body?.text, 1000);
    const rating = Number(req.body?.rating);
    if (author.length < 2) throw new HttpError(400, 'Укажите имя');
    if (text.length < 5) throw new HttpError(400, 'Напишите отзыв чуть подробнее');
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new HttpError(400, 'Поставьте оценку от 1 до 5');
    }
    await pool.query('INSERT INTO reviews (author, rating, text) VALUES ($1,$2,$3)', [author, rating, text]);
    res.status(201).json({ ok: true, message: 'Спасибо! Отзыв появится на сайте после проверки.' });
  }),
);

// Заказ. Цены и сумма всегда считаются на сервере по данным из БД — клиенту не доверяем.
publicRouter.post(
  '/orders',
  orderLimiter,
  asyncH(async (req, res) => {
    const name = str(req.body?.name, 100);
    const phone = str(req.body?.phone, 30);
    const address = str(req.body?.address, 300);
    const comment = str(req.body?.comment, 500);

    if (name.length < 2) throw new HttpError(400, 'Укажите имя');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15 || !/^[\d\s()+\-]+$/.test(phone)) {
      throw new HttpError(400, 'Укажите корректный номер телефона');
    }
    if (address.length < 5) throw new HttpError(400, 'Укажите адрес доставки');

    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0 || items.length > 50) throw new HttpError(400, 'Корзина пуста');

    // Суммируем дубликаты по товару; вес считаем в граммах (целые числа)
    const wanted = new Map();
    for (const it of items) {
      const id = Number(it?.productId);
      const kg = Number(it?.weight);
      if (!Number.isInteger(id) || !Number.isFinite(kg) || kg <= 0) {
        throw new HttpError(400, 'Некорректные данные корзины');
      }
      wanted.set(id, (wanted.get(id) || 0) + Math.round(kg * 1000));
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        'SELECT id, name, price_per_kg, in_stock, step FROM products WHERE id = ANY($1::int[])',
        [[...wanted.keys()]],
      );
      const byId = new Map(rows.map((r) => [r.id, r]));

      const lines = [];
      let goodsCents = 0;
      for (const [id, grams] of wanted) {
        const p = byId.get(id);
        if (!p) throw new HttpError(409, 'Один из товаров больше не продаётся. Обновите корзину.');
        if (!p.in_stock) throw new HttpError(409, `«${p.name}» сейчас нет в наличии`);
        const stepG = Math.round(Number(p.step) * 1000);
        if (grams < stepG || grams % stepG !== 0 || grams > MAX_GRAMS_PER_ITEM) {
          throw new HttpError(400, `Недопустимый вес для «${p.name}» (шаг ${p.step} кг, максимум 50 кг)`);
        }
        const priceCents = Math.round(Number(p.price_per_kg) * 100);
        const lineCents = Math.round((priceCents * grams) / 1000);
        goodsCents += lineCents;
        lines.push({ id, name: p.name, price: priceCents / 100, grams, lineCents });
      }

      const feeCents = goodsCents >= config.delivery.freeFrom * 100 ? 0 : Math.round(config.delivery.fee * 100);
      const totalCents = goodsCents + feeCents;

      const order = await client.query(
        `INSERT INTO orders (customer_name, phone, address, comment, goods_total, delivery_fee, total)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [name, phone, address, comment, goodsCents / 100, feeCents / 100, totalCents / 100],
      );
      const orderId = order.rows[0].id;
      for (const l of lines) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name, price_per_kg, weight_kg, line_total)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [orderId, l.id, l.name, l.price, l.grams / 1000, l.lineCents / 100],
        );
      }
      await client.query('COMMIT');
      res.status(201).json({
        id: orderId,
        goodsTotal: goodsCents / 100,
        deliveryFee: feeCents / 100,
        total: totalCents / 100,
      });
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      client.release();
    }
  }),
);
