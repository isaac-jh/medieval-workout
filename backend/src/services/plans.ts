import { setTimeout as sleep } from 'node:timers/promises';
import { z } from 'zod';
import { query } from '../db.ts';
import { addDays, today, weekStart } from '../dates.ts';
import { EXERCISES } from '../seed/exercises.ts';
import { generateJson, GeminiError, PLAN_MODEL } from './gemini.ts';
import { macroKcal, type Macros } from './nutrition.ts';
import { bodyProfile, listInbody } from './profile.ts';

export type PlanKind = 'routine' | 'nutrition';
/** About an hour in total: the model can be overloaded for long stretches, and nobody is waiting on screen. */
const RETRY_DELAYS_S = [5, 15, 45, 120, 300, 900, 1800];

const obj = (properties: Record<string, object>) => ({ type: 'OBJECT', properties, required: Object.keys(properties) });
const arr = (items: object) => ({ type: 'ARRAY', items });
const STR = { type: 'STRING' };
const NUM = { type: 'NUMBER' };
const INT = { type: 'INTEGER' };

const JOB = { sedentary: '주로 앉아서 일함', mixed: '앉기와 서기 반반', physical: '몸을 많이 쓰는 일' } as const;

// ---------------------------------------------------------------- nutrition

const amount = z.number().min(0).max(10_000);
const ModePlan = z.object({
  protein: amount, carbs: amount, fat: amount,
  meals: z.array(z.object({
    name: z.string().max(40),
    items: z.array(z.string().max(120)).min(1).max(12),
    kcal: amount, protein: amount, carbs: amount, fat: amount,
  })).min(2).max(8),
  tips: z.array(z.string().max(300)).max(6),
});
const NutritionReply = z.object({ bulk: ModePlan, cut: ModePlan });

const modeSchema = obj({
  protein: NUM, carbs: NUM, fat: NUM,
  meals: arr(obj({ name: STR, items: arr(STR), kcal: NUM, protein: NUM, carbs: NUM, fat: NUM })),
  tips: arr(STR),
});

async function makeNutrition(uid: number) {
  const { latest, targets, activity } = await bodyProfile(uid);
  if (!latest || !targets) throw new GeminiError('no InBody data', false);
  const history = await listInbody(uid, 8);
  const line = (m: Macros) => `${m.kcal}kcal (단백질 ${m.protein}g, 탄수화물 ${m.carbs}g, 지방 ${m.fat}g)`;
  const reply = NutritionReply.parse(await generateJson(PLAN_MODEL, `당신은 스포츠 영양사입니다. 아래 데이터로 벌크업(bulk)과 컷팅(cut) 각각의 하루 탄단지 목표와 하루 식단 예시를 만드세요.

[인바디 기록, 최신순]
${history.map((r) => `${r.measuredAt.slice(0, 10)} 체중 ${r.weight}kg, 골격근 ${r.skeletalMuscle}kg, 체지방 ${r.bodyFatMass}kg (${r.bodyFatPct}%), 기초대사량 ${r.bmr}kcal`).join('\n')}

[활동량] 하루 ${activity.stepsPerDay}보, ${JOB[activity.job]}, 근력운동 주 ${activity.workoutsPerWeek}회 ${activity.workoutMinutes}분

[공식으로 계산한 기준값]
유지 칼로리 ${targets.maintenance}kcal
벌크업 ${line(targets.bulk)}
컷팅 ${line(targets.cut)}

규칙
- 총열량은 기준값에서 5% 이내로 유지하고, 탄단지 비율은 인바디 추세를 근거로 미세 조정할 수 있습니다.
- 식단은 한국에서 쉽게 구하는 음식으로 아침, 점심, 저녁, 간식을 구성하고 각 항목에 음식과 분량(g 또는 인분)을 함께 적으세요.
- 끼니별 탄단지의 합이 하루 목표와 거의 같아야 합니다.
- tips는 이 사람의 수치에 근거한 짧은 조언 2~3개, 한국어 존댓말로 쓰세요. 의학적 진단은 하지 마세요.`,
    obj({ bulk: modeSchema, cut: modeSchema }), { timeoutMs: 180_000 }));

  // The model may drift: if its total is off by more than 10%, keep the calculated macros instead.
  const settle = (plan: z.infer<typeof ModePlan>, base: Macros) => {
    const kcal = macroKcal(plan);
    const trusted = Math.abs(kcal - base.kcal) <= base.kcal * 0.1;
    const macros = trusted
      ? { protein: Math.round(plan.protein), carbs: Math.round(plan.carbs), fat: Math.round(plan.fat), kcal: Math.round(kcal) }
      : base;
    return { macros, meals: plan.meals, tips: plan.tips };
  };
  return { bulk: settle(reply.bulk, targets.bulk), cut: settle(reply.cut, targets.cut) };
}

// ---------------------------------------------------------------- routine

const RoutineReply = z.object({
  summary: z.string().max(1000),
  cardioAdvice: z.string().max(600),
  days: z.array(z.object({
    date: z.string(),
    title: z.string().max(60),
    exercises: z.array(z.object({
      exerciseId: z.string(),
      sets: z.number().int().min(1).max(10),
      reps: z.string().max(20),
      weight: z.number().min(0).max(1000),
      note: z.string().max(200),
    })).max(12),
  })).max(7),
});

interface LogRow { date: string; id: string; sets: { weight: number; reps: number }[] | null; cardio: { minutes: number; net: number } | null }

async function makeRoutine(uid: number) {
  const start = today();
  const end = addDays(start, 6);
  const { latest, activity, mode } = await bodyProfile(uid);
  if (!latest) throw new GeminiError('no InBody data', false);
  const logs = await query<LogRow & Record<string, unknown>>(
    `SELECT performed_on AS date, exercise_id AS id, sets, cardio FROM workout_logs
     WHERE uid = $1 AND performed_on >= $2 ORDER BY performed_on DESC, id LIMIT 250`, [uid, addDays(start, -28)]);
  const byId = new Map(EXERCISES.map((e) => [e.id, e]));

  const reply = RoutineReply.parse(await generateJson(PLAN_MODEL, `당신은 근비대 전문 트레이너입니다. ${start}부터 ${end}까지 7일간의 운동 날짜와 루틴을 짜세요.

[목표] ${mode === 'bulk' ? '벌크업 (근육 증가, 지방 최소화)' : '컷팅 (근손실 없이 체지방 감량)'}
[인바디 최신] ${latest.measuredAt.slice(0, 10)} 체중 ${latest.weight}kg, 골격근 ${latest.skeletalMuscle}kg, 체지방률 ${latest.bodyFatPct}%
[운동 가능] 주 ${activity.workoutsPerWeek}회, 회당 약 ${activity.workoutMinutes}분. 직업: ${JOB[activity.job]}

[최근 4주 기록: 날짜 | 운동id | 무게kg x 횟수]
${logs.map((l) => `${l.date} | ${l.id} | ${l.sets ? l.sets.map((s) => `${s.weight}x${s.reps}`).join(', ') : `유산소 ${l.cardio!.minutes}분 순소모 ${l.cardio!.net}kcal`}`).join('\n') || '기록 없음 (초보자로 보고 가볍게 시작)'}

[사용 가능한 운동: id = 이름 (부위, 기구)]
${EXERCISES.map((e) => `${e.id} = ${e.name} (${e.subcategory ?? '유산소'}, ${e.equipment})`).join('\n')}

규칙
- exerciseId는 위 목록의 id만 사용하고, date는 YYYY-MM-DD로 위 기간 안에서만 고르세요.
- 운동일 수는 주 ${activity.workoutsPerWeek}회에 맞추고, 마지막으로 자극한 날짜를 보고 부위별 48시간 회복을 지키세요.
- 부위마다 주 10~15세트, 가능하면 주 2회. 큰 근육에서 작은 근육 순서로 배치하세요.
- 최근 기록이 있는 운동은 이중 점진(횟수 상단을 채우면 증량)으로 다음 목표를 정하고, 정체나 과한 피로가 보이면 유지 또는 감량하세요.
- 기록이 없는 운동의 weight는 0으로 두고 note에 시작 무게를 고르는 법을 적으세요. 유산소는 sets 1, reps에 시간, weight 0.
- weight는 덤벨이면 양손 합계 kg입니다.
- ${mode === 'bulk' ? '유산소는 심폐 건강을 위한 최소한만 권하세요.' : '유산소는 근력운동 뒤나 휴식일에 배치하세요.'}
- summary, cardioAdvice, title, note는 한국어 존댓말로 짧게 쓰세요.`,
    obj({
      summary: STR, cardioAdvice: STR,
      days: arr(obj({
        date: STR, title: STR,
        exercises: arr(obj({ exerciseId: STR, sets: INT, reps: STR, weight: NUM, note: STR })),
      })),
    }), { timeoutMs: 180_000 }));

  const days = reply.days
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date) && d.date >= start && d.date <= end)
    .map((d) => ({ ...d, exercises: d.exercises.filter((e) => byId.has(e.exerciseId)) }))
    .filter((d) => d.exercises.length)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!days.length) throw new GeminiError('routine had no usable days', true);
  return { summary: reply.summary, cardioAdvice: reply.cardioAdvice, mode, start, end, days };
}

// ---------------------------------------------------------------- jobs

async function run(uid: number, kind: PlanKind, week: string): Promise<void> {
  const save = (status: string, result: unknown, error: string | null) => query(
    `UPDATE ai_plans SET status=$4, result=COALESCE($5, result), error=$6, updated_at=now()
     WHERE uid=$1 AND kind=$2 AND week_start=$3`,
    [uid, kind, week, status, result === null ? null : JSON.stringify(result), error]);
  for (let attempt = 0; ; attempt++) {
    try {
      await query('UPDATE ai_plans SET attempts = attempts + 1 WHERE uid=$1 AND kind=$2 AND week_start=$3', [uid, kind, week]);
      await save('done', await (kind === 'nutrition' ? makeNutrition(uid) : makeRoutine(uid)), null);
      return;
    } catch (err) {
      const message = (err as Error).message.slice(0, 300);
      const retryable = err instanceof GeminiError ? err.retryable : err instanceof z.ZodError;
      console.warn(`${kind} plan attempt ${attempt + 1} failed: ${message}`);
      const delay = RETRY_DELAYS_S[attempt];
      if (!retryable || delay === undefined) {
        await save('failed', null, message);
        return;
      }
      await sleep(delay * 1000, undefined, { ref: false });
    }
  }
}

const start = (uid: number, kind: PlanKind, week: string) =>
  void run(uid, kind, week).catch((err) => console.error('plan job crashed:', err.message));

/** Starts this week's job. Returns false if it was already used; a failed job does not count as used. */
export async function requestPlan(uid: number, kind: PlanKind): Promise<boolean> {
  const week = weekStart(today());
  const claimed = await query(
    `INSERT INTO ai_plans (uid, kind, week_start, status) VALUES ($1, $2, $3, 'pending')
     ON CONFLICT (uid, kind, week_start) DO UPDATE SET status = 'pending', error = NULL, updated_at = now()
       WHERE ai_plans.status = 'failed'
     RETURNING uid`, [uid, kind, week]);
  if (!claimed.length) return false;
  start(uid, kind, week);
  return true;
}

/** Jobs live in this process, so whatever was pending when it stopped is picked up again at startup. */
export async function resumePlans(): Promise<void> {
  const rows = await query<{ uid: number; kind: PlanKind; week: string }>(
    `SELECT uid, kind, week_start AS week FROM ai_plans WHERE status = 'pending'`);
  for (const r of rows) start(r.uid, r.kind, r.week);
}

export async function latestPlan(uid: number, kind: PlanKind) {
  const week = weekStart(today());
  const [[current], [done]] = await Promise.all([
    query<{ status: string }>('SELECT status FROM ai_plans WHERE uid=$1 AND kind=$2 AND week_start=$3', [uid, kind, week]),
    query<{ result: unknown; updatedAt: Date }>(
      `SELECT result, updated_at AS "updatedAt" FROM ai_plans
       WHERE uid=$1 AND kind=$2 AND status='done' ORDER BY week_start DESC LIMIT 1`, [uid, kind]),
  ]);
  return {
    status: (current?.status ?? 'none') as 'none' | 'pending' | 'done' | 'failed',
    result: done?.result ?? null,
    updatedAt: done?.updatedAt ?? null,
    nextAvailable: addDays(week, 7),
  };
}
