import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { HttpError, requireUser } from '../auth.ts';
import { transaction } from '../db.ts';
import { InbodyFormatError, parseInbodyCsv } from '../services/inbody.ts';
import { latestPlan, requestPlan } from '../services/plans.ts';
import { bodyProfile, listInbody } from '../services/profile.ts';

export async function bodyRoutes(app: FastifyInstance) {
  app.addHook('onRequest', requireUser);

  app.get('/inbody', async (req) => (await listInbody(req.uid)).reverse());

  app.post('/inbody', async (req) => {
    const { csv } = z.object({ csv: z.string().min(1) }).parse(req.body);
    let records;
    try {
      records = parseInbodyCsv(csv);
    } catch (err) {
      if (err instanceof InbodyFormatError) throw new HttpError(400, err.message);
      throw err;
    }
    // Exports overlap: the same measurement is updated in place rather than duplicated.
    await transaction(async (c) => {
      for (const r of records) {
        await c.query(
          `INSERT INTO inbody_records (uid, measured_at, weight, skeletal_muscle, body_fat_mass, body_fat_pct, bmi, bmr,
             score, visceral_level, waist_hip_ratio, body_water, raw)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
           ON CONFLICT (uid, measured_at) DO UPDATE SET weight=$3, skeletal_muscle=$4, body_fat_mass=$5, body_fat_pct=$6,
             bmi=$7, bmr=$8, score=$9, visceral_level=$10, waist_hip_ratio=$11, body_water=$12, raw=$13`,
          [req.uid, r.measuredAt, r.weight, r.skeletalMuscle, r.bodyFatMass, r.bodyFatPct, r.bmi, r.bmr, r.score,
            r.visceralLevel, r.waistHipRatio, r.bodyWater, r.raw]);
      }
    });
    return { count: records.length, planStarted: await requestPlan(req.uid, 'nutrition') };
  });

  app.get('/nutrition', async (req) => {
    const [{ mode, latest, targets }, plan] = await Promise.all([bodyProfile(req.uid), latestPlan(req.uid, 'nutrition')]);
    return { mode, measuredAt: latest?.measuredAt ?? null, targets, plan };
  });

  app.post('/nutrition/retry', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (req) => {
    if (!(await bodyProfile(req.uid)).latest) throw new HttpError(409, '인바디 데이터를 먼저 올려주세요.');
    if (!(await requestPlan(req.uid, 'nutrition'))) throw new HttpError(409, '이번 주 식단은 이미 요청했어요.');
    return { ok: true };
  });
}
