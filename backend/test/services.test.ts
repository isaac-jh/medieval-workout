import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, weekStart } from '../src/dates.ts';
import { EXERCISES } from '../src/seed/exercises.ts';
import { calcCardio, cardioImpact, CardioInputError, leanLossGrams } from '../src/services/cardio.ts';
import { InbodyFormatError, parseInbodyCsv } from '../src/services/inbody.ts';
import { calcTargets, macroKcal } from '../src/services/nutrition.ts';
import { outfitProgress } from '../src/services/outfit.ts';

const close = (a: number, b: number, tolerance: number) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ~${b}`);

test('exercise ids are unique', () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
});

test('running 10 km/h: ACSM VO2 36.8, about 1 kcal/kg/km', () => {
  const r = calcCardio('treadmill', { minutes: 60, distanceKm: 10, bodyWeight: 80 });
  close(r.gross, 36.83 * 80 * 60 * 5 / 1000, 2);
  close(r.net, 800, 2);
});

test('walking 5 km/h at 0% and 12%', () => {
  const flat = calcCardio('walk', { minutes: 60, distanceKm: 5, bodyWeight: 80 });
  close(flat.gross, (8.333 + 3.5) * 24, 2);
  const steep = calcCardio('incline', { minutes: 60, distanceKm: 5, inclinePct: 12, bodyWeight: 80 });
  close(steep.gross, (8.333 + 18 + 3.5) * 24, 2);
  assert.ok(calcCardio('incline', { minutes: 60, distanceKm: 5, inclinePct: 12, bodyWeight: 80, handrail: true }).net < steep.net);
});

test('cycling at 150 W and rowing 2:00/500m', () => {
  close(calcCardio('cycle', { minutes: 60, watts: 150, bodyWeight: 75 }).gross, 28.6 * 75 * 0.3, 2);
  // 2:00/500m is 202.5 W: 697 kcal/h + body-weight term (300 kcal/h at 175 lb)
  close(calcCardio('rower', { minutes: 60, distanceKm: 15, bodyWeight: 79.38 }).gross, 997, 4);
});

test('distance is required where the formula needs it', () => {
  assert.throws(() => calcCardio('run', { minutes: 30, bodyWeight: 70 }), CardioInputError);
});

test('cardio beyond the bulking surplus is flagged as muscle loss', () => {
  const body = { mode: 'bulk' as const, dailyBalance: 250, weight: 80, fatMass: 15 };
  const none = cardioImpact([], body);
  assert.deepEqual([none.risk, none.leanLossG, none.extraKcalPerDay], ['low', 0, 0]);
  const heavy = cardioImpact(Array(5).fill({ net: 600, minutes: 45, interferenceMinutes: 45 }), body);
  assert.equal(heavy.risk, 'high');
  assert.equal(heavy.balanceAfterCardio, 1750 - 3000);
  close(heavy.leanLossG, leanLossGrams(1250, 15), 1);
  assert.equal(heavy.extraKcalPerDay, 430);
});

test('energy of fat and lean loss adds up to the deficit', () => {
  const lean = leanLossGrams(7000, 15) / 1000;
  close(lean * 1807 + (lean * 15 / 10.4) * 9441, 7000, 1);
});

test('nutrition targets are consistent', () => {
  const t = calcTargets({ weight: 80, bodyFatMass: 15, bmr: 1770 }, { stepsPerDay: 8000, job: 'sedentary', workoutsPerWeek: 4, workoutMinutes: 60 });
  assert.ok(t.maintenance > 2400 && t.maintenance < 2800);
  assert.ok(t.cut.kcal < t.maintenance && t.maintenance < t.bulk.kcal);
  close(macroKcal(t.bulk), t.bulk.kcal, 5);
});

test('InBody CSV: BOM, dashes and bad input', () => {
  const csv = '\uFEFF날짜,측정장비,체중(kg),골격근량(kg),체지방량(kg),내장지방레벨(Level)\r\n20260105193000,270,70.5,33.1,12.0,-\r\n';
  const [r] = parseInbodyCsv(csv);
  assert.deepEqual([r!.measuredAt, r!.weight, r!.skeletalMuscle, r!.visceralLevel], ['2026-01-05T19:30:00', 70.5, 33.1, null]);
  assert.throws(() => parseInbodyCsv('a,b\n1,2'), InbodyFormatError);
  assert.throws(() => parseInbodyCsv('날짜,체중(kg)\n20260231120000,70'), InbodyFormatError);
});

test('outfit: 2 weeks per tier up, twice as long down', () => {
  const day0 = '2026-01-01';
  const workouts = Array.from({ length: 30 }, (_, i) => addDays(day0, i * 2));
  const last = workouts.at(-1)!;
  const peak = outfitProgress(workouts, last);
  assert.equal(peak.tier, 4);
  // Seven days of grace, then one tier per 28 days.
  const total = (d: string) => { const o = outfitProgress(workouts, d); return o.tier + o.progress; };
  close(total(addDays(last, 7)) - total(addDays(last, 35)), 1, 0.001);
  assert.equal(outfitProgress(workouts, addDays(last, 400)).tier, 0);
  assert.equal(outfitProgress([], day0).tier, 0);
});

test('weeks start on Monday', () => {
  assert.equal(weekStart('2026-12-27'), '2026-12-21');
  assert.equal(weekStart('2026-12-21'), '2026-12-21');
});
