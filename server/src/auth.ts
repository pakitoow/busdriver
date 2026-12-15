import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import { createMiddleware } from 'hono/factory';

import type { Db } from './db.ts';
import { HttpError } from './errors.ts';

const SESSION_DAYS = 30;

// Passwords ------------------------------------------------------------------

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(actual, expected);
}

// Sessions (opaque bearer tokens, only their hash is stored) ------------------

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export function createSession(db: Db, driverId: string, now = new Date()): string {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 86_400_000).toISOString();
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now.toISOString());
  db.prepare('INSERT INTO sessions (token_hash, driver_id, expires_at) VALUES (?, ?, ?)').run(
    hashToken(token),
    driverId,
    expiresAt
  );
  return token;
}

export function deleteSession(db: Db, token: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

function findSessionDriver(db: Db, token: string, now: Date): string | null {
  const row = db
    .prepare('SELECT driver_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(hashToken(token)) as { driver_id: string; expires_at: string } | undefined;
  if (!row || row.expires_at < now.toISOString()) return null;
  return row.driver_id;
}

export type AuthEnv = { Variables: { driverId: string; token: string } };

/** Requires "Authorization: Bearer <token>" and exposes c.get('driverId'). */
export const requireAuth = (db: Db, clock: () => Date = () => new Date()) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    const header = c.req.header('Authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const driverId = token ? findSessionDriver(db, token, clock()) : null;
    if (!driverId) {
      throw new HttpError(401, 'unauthorized', 'Session expirée. Reconnectez-vous.');
    }
    c.set('driverId', driverId);
    c.set('token', token);
    await next();
  });

// Brute-force protection -------------------------------------------------------

const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60_000;

/** In-memory limiter: 5 failed logins on a matricule lock it for 15 minutes. */
export class LoginLimiter {
  private failures = new Map<string, { count: number; lockedUntil: number }>();

  assertAllowed(key: string, now = Date.now()): void {
    const entry = this.failures.get(key);
    if (entry && entry.lockedUntil > now) {
      const minutes = Math.ceil((entry.lockedUntil - now) / 60_000);
      throw new HttpError(
        429,
        'too_many_attempts',
        `Trop de tentatives. Réessayez dans ${minutes} min ou contactez le dépôt.`
      );
    }
  }

  recordFailure(key: string, now = Date.now()): void {
    const entry = this.failures.get(key) ?? { count: 0, lockedUntil: 0 };
    entry.count += 1;
    if (entry.count >= MAX_FAILURES) {
      entry.count = 0;
      entry.lockedUntil = now + LOCK_MS;
    }
    this.failures.set(key, entry);
  }

  reset(key: string): void {
    this.failures.delete(key);
  }
}
