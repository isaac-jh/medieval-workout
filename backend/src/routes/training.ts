import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { HttpError, requireUser } from '../auth.ts';
import { addDays, today } from '../dates.ts';
import { query } from '../db.ts';
import { EXERCISES } from '../seed/exercises.ts';
import { calcCardio, cardioImpact, type CardioResult } from '../services/cardio.ts';
import { latestPlan, requestPlan } from '../services/plans.ts';
import { bodyProfile } from '../services/profile.ts';

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
const DateStr = z.iso.date().refine((d) => d <= today() && d >= '2000-01-01', '미래 날짜는 기록할 수 없어요.');
const Sets = z.array(z.object({
  weight: z.number().min(0).max(1000),
  reps: z.number().int().min(1).max(3600),
})).min(1).max(30);
const Cardio = z.object({
  minutes: z.number().positive().max(1440),
  bodyWeight: z.number().min(20).max(400),
  distanceKm: z.number().positive().max(500).optional(),
  inclinePct: z.number().min(0).max(60).optional(),
  watts: z.number().positive().max(1500).optional(),
  floors: z.number().positive().max(2000).optional(),
  intensity: z.enum(['low', 'mid', 'high']).optional(),
  handrail: z.boolean().optional(),
});
const LogBody = z.object({ exerciseId: z.string(), date: DateStr, sets: Sets.optional(), cardio: Cardio.optional() });
type SavedCardio = z.infer<typeof Cardio> & CardioResult;

function exerciseOf(id: string) {
  const exercise = byId.get(id);
  if (!exercise) throw new HttpError(404, '없는 운동이에요.');
  return exercise;
}

function computeCardio(exerciseId: string, input: z.infer<typeof Cardio>): SavedCardio {
  const kind = exerciseOf(exerciseId).cardioKind;
  if (!kind) throw new HttpError(400, '유산소 운동이 아니에요.');
  return { ...input, ...calcCardio(kind, input) };
}

/** Cardio of the 7 days ending on `date`, optionally with one more session, weighed against the user's goal. */
async function impact(uid: number, date: string, extra?: SavedCardio) {
  const { mode, latest, targets } = await bodyProfile(uid);
  if (!latest || !targets) return null;
  const rows = await query<{ cardio: SavedCardio }>(
    'SELECT cardio FROM workout_logs WHERE uid=$1 AND cardio IS NOT NULL AND performed_on > $2 AND performed_on <= $3',
    [uid, addDays(date, -7), date]);
  return {
    mode,
    ...cardioImpact([...rows.map((r) => r.cardio), ...(extra ? [extra] : [])], {
      mode,
      dailyBalance: targets[mode].kcal - targets.maintenance,
      weight: latest.weight,
      fatMass: latest.bodyFatMass ?? latest.weight * 0.22,
    }),
  };
}

export async function trainingRoutes(app: FastifyInstance) {
  app.addHook('onRequest', requireUser);

  app.get('/exercises', async () => EXERCISES);

  app.get('/logs', async (req) => {
    const { date } = z.object({ date: z.iso.date() }).parse(req.query);
    return query(
      `SELECT id, exercise_id AS "exerciseId", performed_on AS date, sets, cardio FROM workout_logs
       WHERE uid=$1 AND performed_on=$2 ORDER BY id`, [req.uid, date]);
  });

  app.get('/logs/recent/:exerciseId', async (req) => {
    const { exerciseId } = z.object({ exerciseId: z.string() }).parse(req.params);
    return query(
      `SELECT id, exercise_id AS "exerciseId", performed_on AS date, sets, cardio FROM workout_logs
       WHERE uid=$1 AND exercise_id=$2 ORDER BY performed_on DESC, id DESC LIMIT 5`, [req.uid, exerciseId]);
  });

  app.post('/logs', async (req) => {
    const body = LogBody.parse(req.body);
    const isCardio = exerciseOf(body.exerciseId).category === 'cardio';
    if (isCardio ? !body.cardio : !body.sets) throw new HttpError(400, '기록할 내용을 입력해주세요.');
    const cardio = isCardio ? computeCardio(body.exerciseId, body.cardio!) : null;
    const [row] = await query<{ id: number }>(
      'INSERT INTO workout_logs (uid, exercise_id, performed_on, sets, cardio) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [req.uid, body.exerciseId, body.date, isCardio ? null : JSON.stringify(body.sets), cardio && JSON.stringify(cardio)]);
    return row;
  });

  app.delete('/logs/:id', async (req) => {
    const { id } = z.object({ id: z.coerce.number().int().positive() }).parse(req.params);
    await query('DELETE FROM workout_logs WHERE id=$1 AND uid=$2', [id, req.uid]);
    return { ok: true };
  });

  app.post('/cardio/preview', async (req) => {
    const { exerciseId, date, cardio } = z.object({ exerciseId: z.string(), date: DateStr, cardio: Cardio }).parse(req.body);
    const result = computeCardio(exerciseId, cardio);
    return { result, impact: await impact(req.uid, date, result) };
  });

  app.get('/cardio/impact', async (req) => ({ impact: await impact(req.uid, today()) }));

  /** One point per exercise and day. Strength: total load (kg x reps over all sets). Cardio: net kcal. */
  app.get('/stats', async (req) => {
    const [rows, { latest }] = await Promise.all([
      query<{ id: string; date: string; sets: z.infer<typeof Sets> | null; cardio: SavedCardio | null }>(
        'SELECT exercise_id AS id, performed_on AS date, sets, cardio FROM workout_logs WHERE uid=$1 ORDER BY performed_on, id',
        [req.uid]),
      bodyProfile(req.uid),
    ]);
    const bodyWeight = latest?.weight ?? 70;
    const series = new Map<string, Map<string, { value: number; detail: string[] }>>();
    for (const r of rows) {
      const ex = byId.get(r.id);
      if (!ex) continue;
      // Body weight counts as load, and an assist machine takes its weight off it.
      const load = (w: number) =>
        ex.equipment === 'bodyweight' ? bodyWeight + w : ex.equipment === 'assisted' ? Math.max(1, bodyWeight - w) : w;
      const value = r.cardio ? r.cardio.net
        : r.sets!.reduce((a, s) => a + (ex.unit === 'sec' ? s.reps * Math.max(1, s.weight) : (load(s.weight) || 1) * s.reps), 0);
      const detail = r.cardio
        ? `${r.cardio.minutes}분${r.cardio.distanceKm ? ` ${r.cardio.distanceKm}km` : ''}`
        : r.sets!.map((s) => (ex.unit === 'sec' ? `${s.reps}초` : s.weight ? `${s.weight}kg×${s.reps}` : `${s.reps}회`)).join(', ');
      const days = series.get(r.id) ?? new Map();
      series.set(r.id, days);
      const day = days.get(r.date) ?? { value: 0, detail: [] };
      days.set(r.date, { value: day.value + value, detail: [...day.detail, detail] });
    }
    return [...series].map(([exerciseId, days]) => ({
      exerciseId,
      points: [...days].map(([date, d]) => ({ date, value: Math.round(d.value), detail: d.detail.join(' / ') })),
    }));
  });

  app.get('/routine', async (req) => latestPlan(req.uid, 'routine'));
  app.post('/routine', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (req) => {
    if (!(await bodyProfile(req.uid)).latest) throw new HttpError(409, '인바디 데이터를 먼저 올려주세요.');
    if (!(await requestPlan(req.uid, 'routine'))) throw new HttpError(409, '이번 주 루틴은 이미 요청했어요.');
    return { ok: true };
  });
}
