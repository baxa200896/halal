import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { pool } from './db.js';
import { asyncH } from './util.js';

const COOKIE_NAME = 'halal_admin';

export const signToken = (admin) =>
  jwt.sign(
    { sub: admin.id, u: admin.username, v: admin.token_version || 0 },
    config.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: config.sessionSeconds,
      issuer: 'halal-shop',
      audience: 'halal-admin',
    },
  );

export function setSessionCookie(res, token) {
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/api/admin',
    `Max-Age=${config.sessionSeconds}`,
    'HttpOnly',
    'SameSite=Strict',
  ];
  if (config.isProd) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/api/admin; Max-Age=0; HttpOnly; SameSite=Strict${config.isProd ? '; Secure' : ''}`);
}

export function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) {
      try { return decodeURIComponent(rest.join('=')); } catch { return ''; }
    }
  }
  return '';
}

export const requireAdmin = asyncH(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7) : null;
  const token = bearer || readCookie(req, COOKIE_NAME);
  if (!token) return res.status(401).json({ error: 'Требуется вход' });

  let claims;
  try {
    claims = jwt.verify(token, config.jwtSecret, {
      algorithms: ['HS256'],
      issuer: 'halal-shop',
      audience: 'halal-admin',
    });
  } catch {
    return res.status(401).json({ error: 'Сессия истекла, войдите снова' });
  }

  // Проверяем версию токена в БД: после выхода или смены пароля старый токен мёртв,
  // даже если он ещё не истёк и сохранился у злоумышленника.
  const { rows } = await pool.query(
    'SELECT id, username, token_version FROM admins WHERE id = $1',
    [claims.sub],
  );
  const admin = rows[0];
  if (!admin || admin.token_version !== claims.v || admin.username !== claims.u) {
    return res.status(401).json({ error: 'Сессия отозвана, войдите снова' });
  }
  req.admin = { id: admin.id, u: admin.username };
  next();
});
