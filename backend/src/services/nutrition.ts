export type Mode = 'bulk' | 'cut';

export interface Activity {
  stepsPerDay: number;
  job: 'sedentary' | 'mixed' | 'physical';
  workoutsPerWeek: number;
  workoutMinutes: number;
}

export interface BodyData {
  weight: number;
  bodyFatMass: number | null;
  bmr: number | null;
}

export interface Macros { kcal: number; protein: number; fat: number; carbs: number }
export interface Targets { bmr: number; maintenance: number; bulk: Macros; cut: Macros }

// Rest, digestion and incidental movement. Steps and lifting are added separately; cardio is tracked per session.
const JOB_FACTOR = { sedentary: 1.25, mixed: 1.35, physical: 1.5 } as const;
const KM_PER_STEP = 0.0007;
const WALK_NET_KCAL_PER_KG_KM = 0.5;
const LIFTING_NET_MET = 3.5;

const round10 = (n: number) => Math.round(n / 10) * 10;
const round5 = (n: number) => Math.round(n / 5) * 5;

export const macroKcal = (m: Omit<Macros, 'kcal'>) => m.protein * 4 + m.carbs * 4 + m.fat * 9;

function macros(kcal: number, weight: number, proteinPerKg: number, fatPerKg: number): Macros {
  const protein = round5(weight * proteinPerKg);
  const fat = round5(weight * fatPerKg);
  const carbs = Math.max(50, round5((kcal - protein * 4 - fat * 9) / 4));
  return { protein, fat, carbs, kcal: round10(macroKcal({ protein, fat, carbs })) };
}

export function calcTargets(body: BodyData, activity: Activity): Targets {
  const { weight } = body;
  const leanMass = weight - (body.bodyFatMass ?? weight * 0.22);
  const bmr = Math.round(body.bmr ?? 370 + 21.6 * leanMass);
  const steps = activity.stepsPerDay * KM_PER_STEP * WALK_NET_KCAL_PER_KG_KM * weight;
  const lifting = (activity.workoutsPerWeek * activity.workoutMinutes / 60 * LIFTING_NET_MET * weight) / 7;
  const maintenance = round10(bmr * JOB_FACTOR[activity.job] + steps + lifting);
  return {
    bmr,
    maintenance,
    bulk: macros(maintenance * 1.1, weight, 1.9, 1),
    cut: macros(Math.max(bmr, maintenance * 0.8), weight, 2.2, 0.8),
  };
}
