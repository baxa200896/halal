import crypto from 'node:crypto';
import fs from 'node:fs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { pool } from './db.js';
import { config } from './config.js';
import { signToken, requireAdmin, setSessionCookie, clearSessionCookie } from './auth.js';
import { HttpError, asyncH, str, slugify, mapProduct, mapOrder, ORDER_STATUSES } from './util.js';

export const adminRouter = Router();

// Заглушка для сравнения, чтобы время ответа не выдавало, существует ли логин
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 12);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Слишком много попыток входа. Подождите 15 минут.' },
});

// Дополнительная защита от CSRF: в проде админка доступна только со своего же домена.
// В dev разрешаем Vite (localhost:5173), чтобы не ломать прокси.
adminRouter.use((req, res, next) => {
  if (!config.isProd) return next();
  const origin = req.headers.origin;
  if (!origin) return next();
  let originHost = '';
  try { originHost = new URL(origin).host; } catch { /* некорректный Origin */ }
  const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  if (!originHost || originHost !== requestHost) {
    return res.status(403).json({ error: 'Недопустимый источник запроса' });
  }
  next();
});

adminRouter.post(
  '/login',
  loginLimiter,
  asyncH(async (req, res) => {
    const username = str(req.body?.username, 60);
    const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 200) : '';
    const { rows } = await pool.query(
      'SELECT id, username, password_hash, token_version FROM admins WHERE username = $1',
      [username],
    );
    const admin = rows[0];
    const ok = await bcrypt.compare(password, admin ? admin.password_hash : DUMMY_HASH);
    if (!admin || !ok) throw new HttpError(401, 'Неверный логин или пароль');
    // Токен уходит в HttpOnly-cookie: JS не может его прочитать и украсть через XSS.
    setSessionCookie(res, signToken(admin));
    res.json({ username: admin.username });
  }),
);

// Всё ниже — только для администратора
adminRouter.use(requireAdmin);

adminRouter.post('/logout', asyncH(async (req, res) => {
  // Увеличиваем версию: все выданные токены становятся недействительными.
  await pool.query('UPDATE admins SET token_version = token_version + 1 WHERE id = $1', [req.admin.id]);
  clearSessionCookie(res);
  res.json({ ok: true });
}));

adminRouter.get('/me', (req, res) => res.json({ username: req.admin.u }));

// ---------- Загрузка фотографий ----------
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
fs.mkdirSync(config.uploadDir, { recursive: true });

// mime-type приходит от браузера и легко подменяется — проверяем реальные байты файла.
const SIGNATURES = {
  'image/jpeg': (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) =>
    b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) =>
    b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
};

function isRealImage(filePath, mimetype) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    const bytes = fs.readSync(fd, buf, 0, 12, 0);
    return !!SIGNATURES[mimetype]?.(buf.subarray(0, bytes));
  } finally {
    fs.closeSync(fd);
  }
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, config.uploadDir),
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + EXT[file.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(new HttpError(400, 'Допустимы только JPG, PNG или WebP')),
});

adminRouter.post('/upload', (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') return next(new HttpError(400, 'Файл больше 5 МБ'));
      return next(err);
    }
    if (!req.file) return next(new HttpError(400, 'Файл не получен'));
    if (!isRealImage(req.file.path, req.file.mimetype)) {
      fs.unlinkSync(req.file.path);
      return next(new HttpError(400, 'Файл не является изображением JPG, PNG или WebP'));
    }
    res.json({ url: `/uploads/${req.file.filename}` });
  });
});

// ---------- Товары ----------
// Локальный путь (но не //evil.com) или обычная https-ссылка.
const IMAGE_RE = /^(\/(?!\/)[\w\-./]*|https?:\/\/[\w.-]+(?::\d+)?(?:[/?#][^\s"'<>]*)?)$/;

function parseProduct(body) {
  const name = str(body?.name, 120);
  const description = str(body?.description, 1000);
  const imageUrl = str(body?.imageUrl, 500);
  const price = Number(body?.pricePerKg);
  const step = Number(body?.step ?? 0.5);
  const categoryId = Number(body?.categoryId);

  if (name.length < 2) throw new HttpError(400, 'Укажите название товара');
  if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) throw new HttpError(400, 'Укажите корректную цену за 1 кг');
  if (!Number.isFinite(step) || step < 0.1 || step > 10) throw new HttpError(400, 'Шаг веса — от 0,1 до 10 кг');
  if (!Number.isInteger(categoryId)) throw new HttpError(400, 'Выберите категорию');
  if (imageUrl && !IMAGE_RE.test(imageUrl)) throw new HttpError(400, 'Ссылка на фото должна начинаться с / или https://');

  return {
    name,
    description,
    imageUrl,
    price: Math.round(price * 100) / 100,
    step: Math.round(step * 100) / 100,
    categoryId,
    inStock: body?.inStock !== false,
  };
}

const PRODUCT_SQL = `SELECT p.*, c.slug AS category_slug
                       FROM products p JOIN categories c ON c.id = p.category_id`;

adminRouter.get(
  '/products',
  asyncH(async (req, res) => {
    const { rows } = await pool.query(`${PRODUCT_SQL} ORDER BY c.sort_order, c.id, p.id`);
    res.json(rows.map(mapProduct));
  }),
);

adminRouter.post(
  '/products',
  asyncH(async (req, res) => {
    const p = parseProduct(req.body);
    const { rows } = await pool.query(
      `INSERT INTO products (category_id, name, description, price_per_kg, image_url, in_stock, step)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [p.categoryId, p.name, p.description, p.price, p.imageUrl, p.inStock, p.step],
    );
    const full = await pool.query(`${PRODUCT_SQL} WHERE p.id = $1`, [rows[0].id]);
    res.status(201).json(mapProduct(full.rows[0]));
  }),
);

adminRouter.put(
  '/products/:id',
  asyncH(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new HttpError(400, 'Некорректный id');
    const p = parseProduct(req.body);
    const { rowCount } = await pool.query(
      `UPDATE products SET category_id=$1, name=$2, description=$3, price_per_kg=$4,
                           image_url=$5, in_stock=$6, step=$7 WHERE id=$8`,
      [p.categoryId, p.name, p.description, p.price, p.imageUrl, p.inStock, p.step, id],
    );
    if (!rowCount) throw new HttpError(404, 'Товар не найден');
    const full = await pool.query(`${PRODUCT_SQL} WHERE p.id = $1`, [id]);
    res.json(mapProduct(full.rows[0]));
  }),
);

adminRouter.delete(
  '/products/:id',
  asyncH(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new HttpError(400, 'Некорректный id');
    const { rowCount } = await pool.query('DELETE FROM products WHERE id = $1', [id]);
    if (!rowCount) throw new HttpError(404, 'Товар не найден');
    res.json({ ok: true });
  }),
);

// ---------- Категории ----------
function parseCategory(body) {
  const name = str(body?.name, 60);
  const emoji = str(body?.emoji, 8);
  const sortOrder = Number.isInteger(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0;
  if (name.length < 2) throw new HttpError(400, 'Укажите название категории');
  return { name, emoji, sortOrder };
}

adminRouter.get(
  '/categories',
  asyncH(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT c.id, c.slug, c.name, c.emoji, c.sort_order AS "sortOrder",
              (SELECT COUNT(*)::int FROM products p WHERE p.category_id = c.id) AS "productCount"
         FROM categories c ORDER BY c.sort_order, c.id`,
    );
    res.json(rows);
  }),
);

adminRouter.post(
  '/categories',
  asyncH(async (req, res) => {
    const c = parseCategory(req.body);
    const slug = slugify(c.name) || `cat-${Date.now()}`;
    try {
      const { rows } = await pool.query(
        `INSERT INTO categories (slug, name, emoji, sort_order) VALUES ($1,$2,$3,$4)
         RETURNING id, slug, name, emoji, sort_order AS "sortOrder"`,
        [slug, c.name, c.emoji, c.sortOrder],
      );
      res.status(201).json({ ...rows[0], productCount: 0 });
    } catch (e) {
      if (e.code === '23505') throw new HttpError(409, 'Категория с таким названием уже есть');
      throw e;
    }
  }),
);

adminRouter.put(
  '/categories/:id',
  asyncH(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new HttpError(400, 'Некорректный id');
    const c = parseCategory(req.body);
    try {
      const { rowCount } = await pool.query(
        'UPDATE categories SET name=$1, emoji=$2, sort_order=$3 WHERE id=$4',
        [c.name, c.emoji, c.sortOrder, id],
      );
      if (!rowCount) throw new HttpError(404, 'Категория не найдена');
      res.json({ ok: true });
    } catch (e) {
      if (e.code === '23505') throw new HttpError(409, 'Категория с таким названием уже есть');
      throw e;
    }
  }),
);

adminRouter.delete(
  '/categories/:id',
  asyncH(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new HttpError(400, 'Некорректный id');
    try {
      const { rowCount } = await pool.query('DELETE FROM categories WHERE id = $1', [id]);
      if (!rowCount) throw new HttpError(404, 'Категория не найдена');
      res.json({ ok: true });
    } catch (e) {
      if (e.code === '23503') throw new HttpError(409, 'В категории есть товары — сначала перенесите или удалите их');
      throw e;
    }
  }),
);

// ---------- Заказы ----------
adminRouter.get(
  '/orders',
  asyncH(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const filter = ORDER_STATUSES.includes(status);
    const { rows } = await pool.query(
      `SELECT o.*,
              COALESCE(json_agg(json_build_object(
                'name', i.product_name, 'pricePerKg', i.price_per_kg,
                'weight', i.weight_kg, 'total', i.line_total) ORDER BY i.id)
                FILTER (WHERE i.id IS NOT NULL), '[]'::json) AS items
         FROM orders o LEFT JOIN order_items i ON i.order_id = o.id
         ${filter ? 'WHERE o.status = $1' : ''}
        GROUP BY o.id ORDER BY o.created_at DESC, o.id DESC LIMIT 300`,
      filter ? [status] : [],
    );
    const counts = await pool.query('SELECT status, COUNT(*)::int AS n FROM orders GROUP BY status');
    res.json({
      orders: rows.map(mapOrder),
      counts: Object.fromEntries(counts.rows.map((r) => [r.status, r.n])),
    });
  }),
);

adminRouter.patch(
  '/orders/:id',
  asyncH(async (req, res) => {
    const id = Number(req.params.id);
    const status = req.body?.status;
    if (!Number.isInteger(id)) throw new HttpError(400, 'Некорректный id');
    if (!ORDER_STATUSES.includes(status)) throw new HttpError(400, 'Недопустимый статус');
    const { rowCount } = await pool.query('UPDATE orders SET status = $1 WHERE id = $2', [status, id]);
    if (!rowCount) throw new HttpError(404, 'Заказ не найден');
    res.json({ ok: true });
  }),
);

// ---------- Отзывы ----------
adminRouter.get(
  '/reviews',
  asyncH(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT id, author, rating, text, approved, created_at AS "createdAt"
         FROM reviews ORDER BY approved, created_at DESC LIMIT 200`,
    );
    res.json(rows);
  }),
);

adminRouter.patch(
  '/reviews/:id',
  asyncH(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new HttpError(400, 'Некорректный id');
    const { rowCount } = await pool.query('UPDATE reviews SET approved = $1 WHERE id = $2', [req.body?.approved === true, id]);
    if (!rowCount) throw new HttpError(404, 'Отзыв не найден');
    res.json({ ok: true });
  }),
);

adminRouter.delete(
  '/reviews/:id',
  asyncH(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new HttpError(400, 'Некорректный id');
    const { rowCount } = await pool.query('DELETE FROM reviews WHERE id = $1', [id]);
    if (!rowCount) throw new HttpError(404, 'Отзыв не найден');
    res.json({ ok: true });
  }),
);
