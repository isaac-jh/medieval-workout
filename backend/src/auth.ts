import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { query } from './db.ts';

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
export const COOKIE = 'mw_session';
// Browsers cap cookie lifetime at 400 days, so it is renewed on every app start. The server side never expires.
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

declare module 'fastify' {
  interface FastifyRequest { uid: number }
}

export class HttpError extends Error {
  readonly statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('base64')}:${(await scryptAsync(password, salt, 64)).toString('base64')}`;
}

const DUMMY_HASH = await hashPassword(randomBytes(16).toString('hex'));

/** Pass undefined for an unknown user: the same work is done, so timing does not reveal which ids exist. */
export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  const [salt, hash] = (stored ?? DUMMY_HASH).split(':').map((p) => Buffer.from(p, 'base64')) as [Buffer, Buffer];
  return timingSafeEqual(await scryptAsync(password, salt, 64), hash) && stored !== undefined;
}

export const randomUid = () => randomInt(100_000_000, 1_000_000_000);
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export function setSessionCookie(reply: FastifyReply, token: string): void {
  reply.setCookie(COOKIE, token, { path: '/', httpOnly: true, sameSite: 'lax', secure: 'auto', maxAge: COOKIE_MAX_AGE });
}

export async function startSession(reply: FastifyReply, uid: number): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  await query('INSERT INTO sessions (token_hash, uid) VALUES ($1, $2)', [hashToken(token), uid]);
  setSessionCookie(reply, token);
}

export async function endSession(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const token = req.cookies[COOKIE];
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  reply.clearCookie(COOKIE, { path: '/' });
}

export async function requireUser(req: FastifyRequest): Promise<void> {
  const token = req.cookies[COOKIE];
  const [session] = token
    ? await query<{ uid: number }>('SELECT uid FROM sessions WHERE token_hash = $1', [hashToken(token)])
    : [];
  if (!session) throw new HttpError(401, '로그인이 필요해요.');
  req.uid = session.uid;
}
