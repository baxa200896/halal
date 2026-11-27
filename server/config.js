import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(ROOT, '.env') });

const env = process.env;
const isProd = env.NODE_ENV === 'production';
const DEFAULT_ADMIN_PASSWORD = 'admin12345';
const DEFAULT_JWT_SECRET = 'dev-only-secret-change-me';

if (isProd) {
  const problems = [];
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 24) {
    problems.push('JWT_SECRET должен быть задан и содержать не менее 24 символов');
  }
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD === DEFAULT_ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 8) {
    problems.push('ADMIN_PASSWORD должен быть задан, отличаться от стандартного и содержать не менее 8 символов');
  }
  if (problems.length) {
    console.error('Небезопасная конфигурация для production:\n - ' + problems.join('\n - '));
    process.exit(1);
  }
} else if (!env.ADMIN_PASSWORD) {
  console.warn(`[dev] ADMIN_PASSWORD не задан, используется "${DEFAULT_ADMIN_PASSWORD}". Для публикации обязательно задайте свой в .env`);
}

const number = (value, fallback) => {
  const n = Number(value);
  return value !== undefined && value !== '' && Number.isFinite(n) && n >= 0 ? n : fallback;
};

export const config = {
  isProd,
  port: number(env.PORT, 4000),
  trustProxy: number(env.TRUST_PROXY, 0),
  databaseUrl: env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/halal_shop',
  jwtSecret: env.JWT_SECRET || DEFAULT_JWT_SECRET,
  adminUser: env.ADMIN_USER || 'admin',
  adminPassword: env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD,
  uploadDir: path.resolve(ROOT, env.UPLOAD_DIR || 'server/uploads'),
  clientDist: path.join(ROOT, 'client', 'dist'),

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
