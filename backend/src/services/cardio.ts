import type { CardioKind } from '../seed/exercises.ts';

/**
 * Cardio energy cost.
 *
 * Sources
 *  - Walking / running / stepping / leg cycling: ACSM metabolic equations (VO2 in ml/kg/min), 5 kcal per litre O2.
 *  - Rowing: Concept2 pace -> watts -> kcal, with its body-weight correction.
 *  - Everything else: MET values from the Compendium of Physical Activities.
 *
 * `gross` is what a machine display would show. `net` leaves out the energy the body burns at rest anyway, and is
 * the number to use for energy balance: resting energy is already part of maintenance calories.
 */
export interface CardioInput {
  minutes: number;
  bodyWeight: number;
  distanceKm?: number;
  inclinePct?: number;
  watts?: number;
  floors?: number;
  intensity?: 'low' | 'mid' | 'high';
  handrail?: boolean;
}

export interface CardioResult {
  gross: number;
  net: number;
  kcalPerKm: number | null;
  speedKmh: number | null;
  met: number;
  /** Minutes scaled by how strongly this kind of cardio interferes with muscle growth. */
  interferenceMinutes: number;
  method: string;
  accuracy: 'good' | 'fair' | 'rough';
}

export class CardioInputError extends Error {}

const REST_VO2 = 3.5;
const FLOOR_STEPS = 16;
const STEP_HEIGHT_M = 0.2032;
const WALK_MAX_KMH = 6.4;
const RUN_MIN_KMH = 8;

const walkVo2 = (mPerMin: number, grade: number) => 0.1 * mPerMin + 1.8 * mPerMin * grade + REST_VO2;
const runVo2 = (mPerMin: number, grade: number) => 0.2 * mPerMin + 0.9 * mPerMin * grade + REST_VO2;

/** 0 = walking, 1 = running. Between the two equations' valid ranges the gait is unknown, so blend. */
const runShare = (kmh: number) =>
  Math.min(1, Math.max(0, (kmh - WALK_MAX_KMH) / (RUN_MIN_KMH - WALK_MAX_KMH)));

const bikeMet = (kmh: number) =>
  kmh < 16 ? 4 : kmh < 19.3 ? 6.8 : kmh < 22.5 ? 8 : kmh < 25.7 ? 10 : kmh < 30.6 ? 12 : 15.8;

const swimMet = (mPerMin: number) => (mPerMin < 40 ? 5.8 : mPerMin < 60 ? 8.3 : 10);

const INTENSITY_MET = {
  cycle: { low: 4.8, mid: 6.8, high: 8.8 },
  elliptical: { low: 4, mid: 5, high: 9 },
  swim: { low: 5.8, mid: 8.3, high: 9.8 },
  rope: { low: 8.8, mid: 11.8, high: 12.3 },
  hike: { low: 5.3, mid: 6.5, high: 7.8 },
} as const;

// Heuristic weights: running hurts hypertrophy most, low-impact and concentric-only work less.
const INTERFERENCE: Record<Exclude<CardioKind, 'treadmill' | 'run' | 'walk'>, number> = {
  incline: 0.6, hike: 0.6, stairs: 0.6, cycle: 0.5, bike_outdoor: 0.5, rower: 0.5, elliptical: 0.4, swim: 0.4, rope: 0.9,
};
const WALK_INTERFERENCE = 0.15;

function need(value: number | undefined, message: string): number {
  if (value === undefined || !(value > 0)) throw new CardioInputError(message);
  return value;
}

export function calcCardio(kind: CardioKind, input: CardioInput): CardioResult {
  const { minutes, bodyWeight } = input;
  need(minutes, '운동 시간을 입력해주세요.');
  need(bodyWeight, '체중을 입력해주세요.');
  const intensity = input.intensity ?? 'mid';
  const speedKmh = input.distanceKm ? input.distanceKm / (minutes / 60) : null;
  const mPerMin = speedKmh ? (speedKmh * 1000) / 60 : 0;

  let vo2: number;
  let method: string;
  let accuracy: CardioResult['accuracy'];
  let interference: number;

  switch (kind) {
    case 'treadmill':
    case 'run':
    case 'walk':
    case 'incline': {
      need(input.distanceKm, '거리를 입력해주세요.');
      const grade = (input.inclinePct ?? 0) / 100;
      const run = kind === 'incline' ? 0 : runShare(speedKmh!);
      vo2 = (1 - run) * walkVo2(mPerMin, grade) + run * runVo2(mPerMin, grade);
      // Leaning on the handrail unloads the legs; studies report roughly a fifth to a third less oxygen use.
      if (input.handrail) vo2 = REST_VO2 + (vo2 - REST_VO2) * 0.75;
      method = run === 0 ? 'ACSM 걷기 공식' : run === 1 ? 'ACSM 달리기 공식' : 'ACSM 걷기·달리기 혼합';
      accuracy = input.handrail || (run > 0 && run < 1) ? 'fair' : 'good';
      interference = kind === 'incline'
        ? INTERFERENCE.incline
        : WALK_INTERFERENCE + run * (1 - WALK_INTERFERENCE) + (1 - run) * Math.min(0.45, grade * 3);
      break;
    }
    case 'stairs': {
      const steps = (need(input.floors, '오른 층수를 입력해주세요.') * FLOOR_STEPS) / minutes;
      vo2 = 0.2 * steps + 1.33 * 1.8 * STEP_HEIGHT_M * steps + REST_VO2;
      if (input.handrail) vo2 = REST_VO2 + (vo2 - REST_VO2) * 0.75;
      method = 'ACSM 스텝 공식 (1층 = 16계단)';
      accuracy = input.handrail ? 'fair' : 'good';
      interference = INTERFERENCE.stairs;
      break;
    }
    case 'cycle':
      if (input.watts) {
        vo2 = (10.8 * input.watts) / bodyWeight + 7;
        method = 'ACSM 사이클 공식 (평균 와트)';
        accuracy = 'good';
      } else {
        // An indoor bike's distance says nothing about resistance, so effort is the better predictor.
        vo2 = INTENSITY_MET.cycle[intensity] * REST_VO2;
        method = '강도별 MET (와트 입력 시 더 정확)';
        accuracy = 'rough';
      }
      interference = INTERFERENCE.cycle;
      break;
    case 'bike_outdoor':
      need(input.distanceKm, '거리를 입력해주세요.');
      vo2 = bikeMet(speedKmh!) * REST_VO2;
      method = '속도별 MET';
      accuracy = 'fair';
      interference = INTERFERENCE.bike_outdoor;
      break;
    case 'rower': {
      need(input.distanceKm, '거리를 입력해주세요.');
      const secPerMeter = (minutes * 60) / (input.distanceKm! * 1000);
      const watts = 2.8 / secPerMeter ** 3;
      const kcalPerHour = watts * 4 * 0.8604 + 1.714 * bodyWeight * 2.20462;
      vo2 = (kcalPerHour / 60 / 5 / bodyWeight) * 1000;
      method = 'Concept2 페이스 공식';
      accuracy = 'good';
      interference = INTERFERENCE.rower;
      break;
    }
    case 'swim':
      vo2 = (mPerMin ? swimMet(mPerMin) : INTENSITY_MET.swim[intensity]) * REST_VO2;
      method = mPerMin ? '속도별 MET (자유형 기준)' : '강도별 MET';
      accuracy = 'rough';
      interference = INTERFERENCE.swim;
      break;
    case 'elliptical':
    case 'rope':
    case 'hike':
      vo2 = INTENSITY_MET[kind][intensity] * REST_VO2;
      method = '강도별 MET';
      accuracy = 'rough';
      interference = INTERFERENCE[kind];
      break;
  }

  const kcal = (v: number) => (v * bodyWeight * minutes * 5) / 1000;
  const gross = kcal(vo2);
  return {
    gross: Math.round(gross),
    net: Math.round(kcal(Math.max(0, vo2 - REST_VO2))),
    kcalPerKm: input.distanceKm ? Math.round(gross / input.distanceKm) : null,
    speedKmh: speedKmh && Math.round(speedKmh * 10) / 10,
    met: Math.round((vo2 / REST_VO2) * 10) / 10,
    interferenceMinutes: Math.round(minutes * interference),
    method,
    accuracy,
  };
}

export interface CardioImpact {
  weeklyNetKcal: number;
  weeklyMinutes: number;
  sessions: number;
  /** Planned weekly surplus (+) or deficit (-) before cardio. */
  plannedBalance: number;
  /** The same after cardio, if none of it is eaten back. */
  balanceAfterCardio: number;
  /** Upper-bound lean mass loss in grams per week if none of the cardio is eaten back. */
  leanLossG: number;
  extraKcalPerDay: number;
  extraCarbsPerDay: number;
  risk: 'low' | 'mid' | 'high';
  reasons: string[];
}

const FAT_KCAL_PER_KG = 9441;
const LEAN_KCAL_PER_KG = 1807;
const FORBES = 10.4;

/**
 * Lean mass lost for an energy deficit, using the Forbes curve (dFFM/dFM = 10.4 / FM) with Hall's energy densities.
 * It describes people who do not lift or eat extra protein, so for lifters it is an upper bound.
 */
export function leanLossGrams(deficitKcal: number, fatMassKg: number): number {
  if (deficitKcal <= 0) return 0;
  const ratio = FORBES / Math.max(3, fatMassKg);
  return ((ratio * deficitKcal) / (FAT_KCAL_PER_KG + LEAN_KCAL_PER_KG * ratio)) * 1000;
}

export function cardioImpact(
  sessions: { net: number; minutes: number; interferenceMinutes: number }[],
  body: { mode: 'bulk' | 'cut'; dailyBalance: number; weight: number; fatMass: number },
): CardioImpact {
  const sum = (f: (s: (typeof sessions)[number]) => number) => sessions.reduce((a, s) => a + f(s), 0);
  const weeklyNetKcal = sum((s) => s.net);
  const interference = sum((s) => s.interferenceMinutes);
  const plannedBalance = Math.round(body.dailyBalance * 7);
  const balanceAfterCardio = plannedBalance - weeklyNetKcal;
  const reasons: string[] = [];
  let level = 0;
  const flag = (l: number, reason: string) => { level = Math.max(level, l); reasons.push(reason); };

  if (body.mode === 'bulk' && weeklyNetKcal > 0) {
    if (balanceAfterCardio < 0) flag(2, '유산소로 쓴 열량이 벌크업 잉여 열량보다 많아요. 더 먹지 않으면 근손실 구간이에요.');
    else if (weeklyNetKcal > plannedBalance / 2) flag(1, '벌크업 잉여 열량의 절반 이상을 유산소로 쓰고 있어요.');
  }
  if (body.mode === 'cut') {
    const lossPct = (-balanceAfterCardio / 7700 / body.weight) * 100;
    if (lossPct > 1) flag(2, `예상 감량 속도가 주당 체중의 ${lossPct.toFixed(1)}%예요. 1%를 넘으면 근손실이 커져요.`);
    else if (lossPct > 0.8) flag(1, `예상 감량 속도가 주당 체중의 ${lossPct.toFixed(1)}%로 상한에 가까워요.`);
  }
  if (interference > 150) flag(2, '유산소 시간이 길어 근성장 신호와 하체 회복을 방해할 수 있어요.');
  else if (interference > 75) flag(1, '유산소 시간이 조금 많아요. 하체 운동 직전은 피하세요.');

  // In a bulk all of it should be eaten back; in a cut only what pushes the deficit past the plan's safe limit.
  const safeDeficit = 0.008 * body.weight * 7700;
  const eatBack = body.mode === 'bulk' ? weeklyNetKcal : Math.max(0, -balanceAfterCardio - safeDeficit);
  const extraKcalPerDay = Math.round(eatBack / 7 / 10) * 10;
  return {
    weeklyNetKcal,
    weeklyMinutes: sum((s) => s.minutes),
    sessions: sessions.length,
    plannedBalance,
    balanceAfterCardio,
    leanLossG: Math.round(leanLossGrams(-balanceAfterCardio, body.fatMass)),
    extraKcalPerDay,
    extraCarbsPerDay: Math.round(extraKcalPerDay / 4),
    risk: (['low', 'mid', 'high'] as const)[level]!,
    reasons,
  };
}
