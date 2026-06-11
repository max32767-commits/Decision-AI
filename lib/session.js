import 'server-only';
import { cookies } from 'next/headers';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { db } from './db.js';

const COOKIE = 'rms_session';
const SECRET = process.env.SESSION_SECRET || 'dev-only-insecure-secret-change-me';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function sign(value) {
  const mac = createHmac('sha256', SECRET).update(value).digest('hex');
  return `${value}.${mac}`;
}

function unsign(signed) {
  if (!signed || !signed.includes('.')) return null;
  const idx = signed.lastIndexOf('.');
  const value = signed.slice(0, idx);
  const mac = signed.slice(idx + 1);
  const expected = createHmac('sha256', SECRET).update(value).digest('hex');
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return value;
}

export async function createSession(userId) {
  const store = await cookies();
  store.set(COOKIE, sign(String(userId)), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function getCurrentUser() {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  const userId = unsign(raw);
  if (!userId) return null;
  const user = db
    .prepare('SELECT id, email, name, role, organization, department FROM users WHERE id = ?')
    .get(Number(userId));
  return user ?? null;
}
