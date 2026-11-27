import jwt from 'jsonwebtoken';
import { config } from './config.js';

export const signToken = (admin) =>
  jwt.sign({ sub: admin.id, u: admin.username }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '12h',
  });

export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Требуется вход' });
  try {
    req.admin = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    next();
  } catch {
    res.status(401).json({ error: 'Сессия истекла, войдите снова' });
  }
}
