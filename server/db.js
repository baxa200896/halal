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

/** .env — единственный источник правды для учётки администратора. */
async function syncAdmin() {
  const { adminUser, adminPassword } = config;
  // Логин на входе обрезается до 60 символов (см. util.js#str), поэтому длиннее — бесполезно.
  if (!adminUser || adminUser.length > 60) {
    throw new Error(`Некорректный ADMIN_USER в .env: укажите от 1 до 60 символов (получено: ${JSON.stringify(adminUser)}).`);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT id, username, password_hash FROM admins ORDER BY id');
    const byName = rows.find((r) => r.username === adminUser);
    // Если логин сменился — переименовываем существующую запись, а не создаём вторую.
    const keep = byName || rows[0] || null;
    const stale = rows.filter((r) => r.id !== keep?.id);

    let changed = false;
    if (keep && !byName) {
      await client.query('UPDATE admins SET username = $1 WHERE id = $2', [adminUser, keep.id]);
      console.log(`Логин администратора изменён с "${keep.username}" на "${adminUser}" из .env.`);
      changed = true;
    }

    let id = keep?.id;
    const hashMatches = keep && (await bcrypt.compare(adminPassword, keep.password_hash));
    if (!hashMatches) {
      const hash = await bcrypt.hash(adminPassword, 12);
      if (id) {
        await client.query('UPDATE admins SET password_hash = $1 WHERE id = $2', [hash, id]);
      } else {
        const { rows: inserted } = await client.query(
          'INSERT INTO admins (username, password_hash) VALUES ($1, $2) RETURNING id',
          [adminUser, hash],
        );
        id = inserted[0].id;
        console.log(`Создан администратор "${adminUser}".`);
      }
      console.log(`Пароль администратора "${adminUser}" задан из .env.`);
      changed = true;
    }

    // Смена логина или пароля делает все ранее выданные токены недействительными.
    if (changed && keep) {
      await client.query('UPDATE admins SET token_version = token_version + 1 WHERE id = $1', [id]);
    }
    if (stale.length) {
      await client.query('DELETE FROM admins WHERE id = ANY($1::int[])', [stale.map((r) => r.id)]);
      console.log(`Удалены устаревшие учётные записи: ${stale.map((r) => `"${r.username}"`).join(', ')}.`);
    }
    if (changed) console.log('Все старые сессии администратора отозваны — войдите заново.');

    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export async function initDb() {
  await ensureDatabase();
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
  if (await seedIfEmpty(pool)) console.log('Каталог заполнен примерными товарами.');
  await syncAdmin();
}
