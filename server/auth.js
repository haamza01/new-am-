import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const isProduction = process.env.NODE_ENV === 'production';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret && isProduction) {
    throw new Error('JWT_SECRET is required in production.');
  }
  return secret || 'development-only-secret-change-me';
}

export async function verifyPin(pin) {
  if (typeof pin !== 'string' || pin.length < 4 || pin.length > 32) return false;

  if (process.env.ADMIN_PIN_HASH) {
    return bcrypt.compare(pin, process.env.ADMIN_PIN_HASH);
  }

  const configuredPin = process.env.ADMIN_PIN;
  if (!configuredPin && isProduction) {
    throw new Error('ADMIN_PIN_HASH or ADMIN_PIN is required in production.');
  }

  return pin === (configuredPin || '1234');
}

export function createAdminToken() {
  return jwt.sign({ role: 'admin' }, getJwtSecret(), { expiresIn: '12h' });
}

export function requireAdmin(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Authentication required.' });

  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (payload?.role !== 'admin') throw new Error('Invalid role');
    req.admin = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Your admin session is invalid or expired.' });
  }
}
