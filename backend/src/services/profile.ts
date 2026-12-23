import { query } from '../db.ts';
import { calcTargets, type Activity, type Mode, type Targets } from './nutrition.ts';

export interface InbodyRow {
  measuredAt: string; weight: number; skeletalMuscle: number | null; bodyFatMass: number | null;
  bodyFatPct: number | null; bmi: number | null; bmr: number | null; score: number | null;
  visceralLevel: number | null; waistHipRatio: number | null;
}

export const listInbody = (uid: number, limit = 1000) => query<InbodyRow & Record<string, unknown>>(
  `SELECT measured_at AS "measuredAt", weight, skeletal_muscle AS "skeletalMuscle", body_fat_mass AS "bodyFatMass",
          body_fat_pct AS "bodyFatPct", bmi, bmr, score, visceral_level AS "visceralLevel",
          waist_hip_ratio AS "waistHipRatio"
   FROM inbody_records WHERE uid = $1 ORDER BY measured_at DESC LIMIT $2`, [uid, limit]);

export interface BodyProfile {
  mode: Mode;
  activity: Activity;
  latest: InbodyRow | null;
  targets: Targets | null;
}

export async function bodyProfile(uid: number): Promise<BodyProfile> {
  const [[user], [latest]] = await Promise.all([
    query<{ mode: Mode; activity: Activity }>('SELECT mode, activity FROM users WHERE uid = $1', [uid]),
    listInbody(uid, 1),
  ]);
  return { ...user!, latest: latest ?? null, targets: latest ? calcTargets(latest, user!.activity) : null };
}
