import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import multer from 'multer';
import { config } from './config.js';
import { initDb, pool } from './db.js';
import { publicRouter } from './routes.js';
import { adminRouter } from './admin.js';
import { HttpError } from './util.js';

const app = express();
if (config.trustProxy) app.set('trust proxy', config.trustProxy);
app.disable('x-powered-by');

const cspDirectives = {
  'img-src': ["'self'", 'data:', 'https:'],
  'style-src': ["'self'", 'https://fonts.googleapis.com'],
  'font-src': ["'self'", 'https://fonts.gstatic.com'],
  'frame-src': ['https://www.openstreetmap.org'],
};
// На HTTP-разработке директива ломает загрузку локальных скриптов, в проде она нужна.
if (!config.isProd) cspDirectives['upgrade-insecure-requests'] = null;

app.use(
  helmet({
    contentSecurityPolicy: { useDefaults: true, directives: cspDirectives },
  }),
);
app.use(compression());
app.use(express.json({ limit: '50kb' }));

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api/admin', adminRouter);
app.use('/api', publicRouter);
app.use('/api', (req, res) => res.status(404).json({ error: 'Не найдено' }));

app.use('/uploads', express.static(config.uploadDir, { maxAge: '30d', immutable: true, index: false }));
// Иначе отсутствующий файл из /uploads попадёт в SPA-fallback и вернёт index.html со статусом 200.
app.use('/uploads', (req, res) => res.status(404).json({ error: 'Файл не найден' }));

// Готовая сборка фронтенда (npm run build) отдаётся этим же сервером
const indexHtml = path.join(config.clientDist, 'index.html');
if (fs.existsSync(indexHtml)) {
  app.use(
    express.static(config.clientDist, {
      index: false,
      setHeaders(res, filePath) {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.set('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );
  app.get('*', (req, res) => {
    // Запросы к несуществующим файлам (__filename, .map, битые ассеты) не должны
    // получать HTML-страницу с кодом 200 — это ломает диагностику и может маскировать ошибки.
    if (path.extname(req.path) || path.basename(req.path).startsWith('.')) {
      return res.status(404).json({ error: 'Не найдено' });
    }
    res.sendFile(indexHtml);
  });
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err instanceof multer.MulterError) return res.status(400).json({ error: 'Ошибка загрузки файла' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Некорректный JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Слишком большой запрос' });
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

try {
  await initDb();
} catch (e) {
  console.error('\nНе удалось подготовить базу данных PostgreSQL:', e.message || e.code || e);
  console.error('Проверьте, что PostgreSQL запущен и DATABASE_URL в .env указан верно.');
  console.error('Текущий DATABASE_URL:', config.databaseUrl.replace(/:\/\/([^:]+):[^@]*@/, '://$1:***@'));
  process.exit(1);
}

const server = app.listen(config.port, () => {
  console.log(`Сервер запущен: http://localhost:${config.port}`);
  if (!fs.existsSync(indexHtml)) {
    console.log('Сборка фронтенда не найдена. Для разработки откройте http://localhost:5173 (npm run dev).');
  }
});

const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
