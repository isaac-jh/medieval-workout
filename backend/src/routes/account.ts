import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { COOKIE, endSession, hashPassword, HttpError, randomUid, requireUser, setSessionCookie, startSession, verifyPassword } from '../auth.ts';
import { today } from '../dates.ts';
import { query } from '../db.ts';
import { suggestNickname } from '../services/nickname.ts';
import { outfitProgress } from '../services/outfit.ts';
import { listInbody } from '../services/profile.ts';

const Avatar = z.strictObject({
  gender: z.enum(['male', 'female']),
  hair: z.enum(['short', 'long', 'ponytail', 'curly', 'braid', 'bald']),
  hairColor: z.enum(['black', 'brown', 'blond', 'red', 'silver', 'blue', 'green']),
  skin: z.enum(['pale', 'light', 'tan', 'brown', 'dark']),
  job: z.enum(['knight', 'mage', 'archer', 'priest', 'rogue', 'smith']),
});
const Activity = z.strictObject({
  stepsPerDay: z.number().int().min(0).max(60_000),
  job: z.enum(['sedentary', 'mixed', 'physical']),
  workoutsPerWeek: z.number().int().min(0).max(7),
  workoutMinutes: z.number().int().min(0).max(240),
});
const Nickname = z.string().trim().min(1).max(20);
const Credentials = z.object({
  loginId: z.string().trim().regex(/^[A-Za-z0-9_.-]{4,20}$/, '아이디는 영문, 숫자, _ . - 로 4~20자여야 해요.'),
  password: z.string().min(8, '비밀번호는 8자 이상이어야 해요.').max(100),
});
const Register = Credentials.extend({ nickname: Nickname, avatar: Avatar, activity: Activity });
const Patch = z.strictObject({ nickname: Nickname, avatar: Avatar, activity: Activity, mode: z.enum(['bulk', 'cut']) }).partial();

const strict = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };

export async function publicAccountRoutes(app: FastifyInstance) {
  app.post('/nickname', strict, async () => ({ nickname: await suggestNickname() }));

  app.post('/register', strict, async (req, reply) => {
    const body = Register.parse(req.body);
    const hash = await hashPassword(body.password);
    for (let i = 0; i < 5; i++) {
      const uid = randomUid();
      try {
        await query('INSERT INTO users (uid, login_id, password_hash, nickname, avatar, activity) VALUES ($1,$2,$3,$4,$5,$6)',
          [uid, body.loginId, hash, body.nickname, body.avatar, body.activity]);
      } catch (err) {
        const { code, constraint } = err as { code?: string; constraint?: string };
        if (code === '23505' && constraint === 'users_pkey') continue;
        if (code === '23505') throw new HttpError(409, '이미 사용 중인 아이디예요.');
        throw err;
      }
      await startSession(reply, uid);
      return { ok: true };
    }
    throw new HttpError(503, '잠시 후 다시 시도해주세요.');
  });

  app.post('/login', strict, async (req, reply) => {
    const { loginId, password } = z.object({ loginId: z.string().trim().max(50), password: z.string().max(100) }).parse(req.body);
    const [user] = await query<{ uid: number; password_hash: string }>(
      'SELECT uid, password_hash FROM users WHERE lower(login_id) = lower($1)', [loginId]);
    if (!(await verifyPassword(password, user?.password_hash))) throw new HttpError(401, '아이디 또는 비밀번호가 맞지 않아요.');
    await startSession(reply, user!.uid);
    return { ok: true };
  });

  app.post('/logout', async (req, reply) => {
    await endSession(req, reply);
    return { ok: true };
  });
}

export async function accountRoutes(app: FastifyInstance) {
  app.addHook('onRequest', requireUser);

  app.get('/me', async (req, reply) => {
    setSessionCookie(reply, req.cookies[COOKIE]!);
    const [[user], days, inbody] = await Promise.all([
      query('SELECT uid, login_id AS "loginId", nickname, avatar, activity, mode FROM users WHERE uid = $1', [req.uid]),
      query<{ d: string }>('SELECT DISTINCT performed_on AS d FROM workout_logs WHERE uid = $1', [req.uid]),
      listInbody(req.uid, 2),
    ]);
    const dates = days.map((r) => r.d).sort();
    return {
      ...user,
      outfit: outfitProgress(dates, today()),
      lastWorkout: dates.at(-1) ?? null,
      inbody: inbody[0] ?? null,
      previousInbody: inbody[1] ?? null,
    };
  });

  app.patch('/me', async (req) => {
    const p = Patch.parse(req.body);
    await query(
      `UPDATE users SET nickname=COALESCE($2,nickname), avatar=COALESCE($3,avatar), activity=COALESCE($4,activity),
         mode=COALESCE($5,mode) WHERE uid=$1`,
      [req.uid, p.nickname ?? null, p.avatar ?? null, p.activity ?? null, p.mode ?? null]);
    return { ok: true };
  });
}
