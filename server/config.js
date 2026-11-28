import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(ROOT, '.env') });

const env = process.env;
const isProd = env.NODE_ENV === 'production';

// Значения, которые часто оставляют после копирования .env.example.
const PLACEHOLDERS = new Set([
  'admin12345',
  'change-me',
  'changeme',
  'dev-only-secret-change-me',
  'смените-на-свой-надёжный-пароль',
  'замените-на-случайную-строку-не-короче-24-символов',
  'случайная-строка-не-короче-24-символов',
]);

const isPlaceholder = (value) => PLACEHOLDERS.has(String(value || '').trim());

const WEAK_DB_PASSWORDS = new Set(['1234', 'postgres', 'password', 'admin']);
function hasWeakDbPassword() {
  try {
    const url = new URL(env.DATABASE_URL || '');
    return WEAK_DB_PASSWORDS.has(decodeURIComponent(url.password || ''));
  } catch {
    return false;
  }
}

function resolveSecrets() {
  const secret = env.JWT_SECRET;
  const password = env.ADMIN_PASSWORD;
  const secretOk = !!secret && !isPlaceholder(secret) && secret.length >= 24;
  const passwordOk = !!password && !isPlaceholder(password) && password.length >= 8;

  if (isProd) {
    const problems = [];
    if (!secretOk) problems.push('JWT_SECRET должен быть задан, не быть заглушкой и содержать не менее 24 символов');
    if (!passwordOk) problems.push('ADMIN_PASSWORD должен быть задан, не быть заглушкой и содержать не менее 8 символов');
    if (hasWeakDbPassword()) problems.push('Пароль БД в DATABASE_URL — из примера/стандартный, замените его на надёжный');
    if (problems.length) {
      console.error('Небезопасная конфигурация для production:\n - ' + problems.join('\n - '));
      process.exit(1);
    }
    return { jwtSecret: secret, adminPassword: password };
  }

  if (hasWeakDbPassword()) console.warn('[dev] Пароль БД в DATABASE_URL похож на пароль из примера — перед публикацией обязательно замените.');

  // Раньше в dev использовались фиксированные «admin12345» и известный JWT_SECRET.
  // Если выложить такой запуск наружу, злоумышленник сразу получит админку.
  // Теперь в dev генерируются случайные значения, если их нет в .env.
  const generatedSecret = secretOk ? null : crypto.randomBytes(32).toString('base64url');
  const generatedPassword = passwordOk ? null : crypto.randomBytes(12).toString('base64url');
  if (generatedSecret) console.warn('[dev] JWT_SECRET не задан — сгенерирован случайный (сессии сбросятся при перезапуске).');
  if (generatedPassword) {
    console.warn(`[dev] ADMIN_PASSWORD не задан или является заглушкой. Одноразовый пароль администратора: ${generatedPassword}`);
  }
  return {
    jwtSecret: generatedSecret || secret,
    adminPassword: generatedPassword || password,
  };
}

const secrets = resolveSecrets();

const number = (value, fallback) => {
  const n = Number(value);
  return value !== undefined && value !== '' && Number.isFinite(n) && n >= 0 ? n : fallback;
};

export const config = {
  isProd,
  port: number(env.PORT, 4000),
  // Доверять можно только реальному числу прокси перед Node. При 0 X-Forwarded-For игнорируется.
  trustProxy: number(env.TRUST_PROXY, 0),
  databaseUrl: env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/halal_shop',
  jwtSecret: secrets.jwtSecret,
  // Форма логина обрезает пробелы, поэтому и значение из .env нормализуем так же.
  adminUser: String(env.ADMIN_USER || 'admin').trim() || 'admin',
  adminPassword: secrets.adminPassword,
  uploadDir: path.resolve(ROOT, env.UPLOAD_DIR || 'server/uploads'),
  clientDist: path.join(ROOT, 'client', 'dist'),
  sessionSeconds: 12 * 60 * 60,

  // Условия доставки (рубли). Меняются в .env, считаются на сервере.
  delivery: {
    fee: number(env.DELIVERY_FEE, 300),
    freeFrom: number(env.FREE_DELIVERY_FROM, 3000),
  },

  // Данные магазина для сайта. ЗАМЕНИТЕ на реальные в .env
  store: {
    name: env.STORE_NAME || 'Свежее мясо HALAL',
    phone: env.STORE_PHONE || '+7 (900) 000-00-00',
    email: env.STORE_EMAIL || 'info@example.com',
    address: env.STORE_ADDRESS || 'г. Москва, ул. Примерная, д. 1',
    hours: env.STORE_HOURS || 'Ежедневно с 08:00 до 21:00',
    mapLat: number(env.MAP_LAT, 55.7558),
    mapLon: number(env.MAP_LON, 37.6173),
  },
};
