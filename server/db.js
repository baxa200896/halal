import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { seedIfEmpty } from './seed.js';

const { Pool, Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const pool = new Pool({ connectionString: config.databaseUrl, max: 10 });

pool.on('error', (e) => console.error('Ошибка соединения с PostgreSQL:', e.message));

/** Создаёт базу в UTF-8, если её ещё нет (удобно на Windows, где кодировка по умолчанию не UTF-8). */
async function ensureDatabase() {
  const probe = new Client({ connectionString: config.databaseUrl });
  try {
    await probe.connect();
    await probe.end();
    return;
  } catch (e) {
    await probe.end().catch(() => {});
    if (e.code !== '3D000') throw e; // 3D000 = база не существует
  }

  const url = new URL(config.databaseUrl);
  const dbName = decodeURIComponent(url.pathname.slice(1));
  url.pathname = '/postgres';
  const admin = new Client({ connectionString: url.toString() });
  await admin.connect();
  try {
    const ident = `"${dbName.replace(/"/g, '""')}"`;
    // Локаль C допустима для любой кодировки, поэтому работает и на Windows, и на Linux
    await admin.query(
      `CREATE DATABASE ${ident} ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0`,
    );
    console.log(`База данных "${dbName}" создана (UTF-8).`);
  } finally {
    await admin.end();
  }
}

async function syncAdmin() {
  const { adminUser, adminPassword } = config;
  const { rows } = await pool.query('SELECT id, password_hash FROM admins WHERE username = $1', [adminUser]);
  if (rows.length === 0) {
    const hash = await bcrypt.hash(adminPassword, 12);
    await pool.query('INSERT INTO admins (username, password_hash) VALUES ($1, $2)', [adminUser, hash]);
    console.log(`Создан администратор "${adminUser}".`);
  } else if (!(await bcrypt.compare(adminPassword, rows[0].password_hash))) {
    // Источник правды — .env: сменили ADMIN_PASSWORD, перезапустили — пароль обновился
    const hash = await bcrypt.hash(adminPassword, 12);
    await pool.query('UPDATE admins SET password_hash = $1 WHERE id = $2', [hash, rows[0].id]);
    console.log(`Пароль администратора "${adminUser}" обновлён из .env.`);
  }
}

export async function initDb() {
  await ensureDatabase();
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
  if (await seedIfEmpty(pool)) console.log('Каталог заполнен примерными товарами.');
  await syncAdmin();
}
