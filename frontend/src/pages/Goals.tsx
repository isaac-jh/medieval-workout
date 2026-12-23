import { useMemo, useState } from 'react';
import { go, type PageProps } from '../App.tsx';
import { api, dayLabel, fmt, messageOf, today, useApi } from '../api.ts';
import { ImpactView } from '../components/Impact.tsx';
import { ExerciseView } from '../components/Pixel.tsx';
import { Choice, ErrorText, Loading, Page, Panel } from '../components/ui.tsx';
import { MODE } from '../labels.ts';
import type { Impact, Macros, Mode, Nutrition, Plan, Routine } from '../types.ts';

const poll = (status: string) => (status === 'pending' ? 5000 : null);
const MACROS: [keyof Macros, string, number, string][] = [['carbs', '탄수화물', 4, '#c98500'], ['protein', '단백질', 4, '#d95926'], ['fat', '지방', 9, '#199e70']];

export function Goals(props: PageProps) {
  const { me, reload } = props;
  const [tab, setTab] = useState<'food' | 'routine'>('food');
  const [error, setError] = useState<string | null>(null);
  const setMode = async (mode: Mode) => { try { await api('/me', 'PATCH', { mode }); await reload(); } catch (err) { setError(messageOf(err)); } };
  return (
    <Page title="의뢰 게시판" onBack={() => go('home')}>
      <Choice label="목표 모드" value={me.mode} options={[['bulk', `${MODE.bulk} 모드`], ['cut', `${MODE.cut} 모드`]]} onChange={setMode} />
      <ErrorText>{error}</ErrorText>
      {!me.inbody ? <Panel title="봉인된 의뢰"><p>인바디 데이터를 올리면 목표 칼로리, 식단, 이번 주 루틴이 열려요.</p><button className="btn primary wide" onClick={() => go('upload')}>인바디 올리기</button></Panel> : <>
        <Choice label="보기" value={tab} options={[['food', '칼로리 · 식단'], ['routine', '이번 주 루틴']]} onChange={setTab} />
        {tab === 'food' ? <Food mode={me.mode} /> : <RoutineView {...props} />}
      </>}
    </Page>
  );
}

function PlanStatus({ plan, what, onStart, error }: { plan: Plan<unknown>; what: string; onStart: () => void; error: string | null }) {
  return (
    <>
      {plan.status === 'pending' && <p className="success" role="status">AI가 {what}을 만드는 중이에요. 보통 1~2분, AI가 붐비면 한 시간쯤 걸려요. 다른 화면에 다녀와도 돼요.</p>}
      {plan.status === 'failed' && <p className="error">AI가 응답하지 않아 만들지 못했어요. 이번 주 횟수는 쓰지 않았어요.</p>}
      {(plan.status === 'none' || plan.status === 'failed') && <button className="btn primary wide" onClick={onStart}>{plan.status === 'failed' ? '다시 시도' : `이번 주 ${what} 받기`}</button>}
      {plan.status === 'done' && <p className="muted">다음 요청은 {dayLabel(plan.nextAvailable)}부터 할 수 있어요.</p>}
      <ErrorText>{error}</ErrorText>
    </>
  );
}

function Food({ mode }: { mode: Mode }) {
  const { data, error, reload } = useApi<Nutrition>('/nutrition', (d) => poll(d.plan.status));
  const cardio = useApi<{ impact: Impact | null }>(`/cardio/impact?mode=${mode}`);
  const [actionError, setActionError] = useState<string | null>(null);
  if (!data?.targets) return error ? <ErrorText>{error}</ErrorText> : <Loading />;
  const plan = data.plan.result?.[mode];
  const target = plan?.macros ?? data.targets[mode];
  const start = async () => { setActionError(null); try { await api('/nutrition/retry', 'POST'); reload(); } catch (err) { setActionError(messageOf(err)); } };
  return (
    <>
      <Panel title={`${MODE[mode]} 하루 목표`}>
        <div className="tiles"><div><b>{fmt(data.targets.maintenance)}</b><span>유지 kcal</span></div><div className="strong"><b>{fmt(target.kcal)}</b><span>목표 kcal</span></div></div>
        {MACROS.map(([key, name, kcal, color]) => {
          const pct = Math.round(((target[key] * kcal) / target.kcal) * 100);
          return <div className="macro" key={key}><span>{name}</span><div className="bar"><i style={{ width: `${pct}%`, background: color }} /></div><b>{fmt(target[key])}g</b><small>{pct}%</small></div>;
        })}
        <p className="muted">{data.measuredAt!.slice(0, 10)} 인바디 기준 추정치예요 (±200kcal). 2~3주 체중 변화를 보고 조절하세요. 유산소 열량은 따로 더해요.</p>
      </Panel>
      {cardio.data?.impact && cardio.data.impact.sessions > 0 && <ImpactView impact={cardio.data.impact} title="최근 7일 유산소 영향" />}
      <Panel title="하루 식단 예시">
        {plan?.meals.map((m) => (
          <div className="meal" key={m.name}><h3>{m.name}<small>{fmt(Math.round(m.kcal))}kcal</small></h3>
            <ul>{m.items.map((i) => <li key={i}>{i}</li>)}</ul>
            <small>탄 {Math.round(m.carbs)}g · 단 {Math.round(m.protein)}g · 지 {Math.round(m.fat)}g</small></div>
        ))}
        {plan?.tips.map((t) => <p key={t} className="tip">{t}</p>)}
        <PlanStatus plan={data.plan} what="식단" onStart={() => void start()} error={actionError ?? error} />
      </Panel>
    </>
  );
}

function RoutineView({ exercises, me }: PageProps) {
  const { data, error, reload } = useApi<Plan<Routine>>('/routine', (d) => poll(d.status));
  const [actionError, setActionError] = useState<string | null>(null);
  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);
  if (!data) return error ? <ErrorText>{error}</ErrorText> : <Loading />;
  const start = async () => { setActionError(null); try { await api('/routine', 'POST'); reload(); } catch (err) { setActionError(messageOf(err)); } };
  const r = data.result;
  return (
    <>
      <Panel title="이번 주 루틴">
        {r ? <><p>{r.summary}</p><p className="tip">{r.cardioAdvice}</p>
          {r.mode !== me.mode && <p className="muted">{MODE[r.mode]} 모드일 때 만든 루틴이에요.</p>}
          {r.end < today() && <p className="muted">지난 루틴이에요. 새 루틴을 받아보세요.</p>}</>
          : data.status === 'none' && <p>인바디와 최근 4주 운동 기록을 보고 앞으로 7일의 운동 날짜와 루틴을 짜드려요. 한 주에 한 번 받을 수 있어요.</p>}
        <PlanStatus plan={data} what="루틴" onStart={() => void start()} error={actionError ?? error} />
      </Panel>
      {r?.days.map((d) => (
        <Panel key={d.date} title={`${dayLabel(d.date)} · ${d.title}`} className={d.date === today() ? 'today' : ''}>
          <ul className="routine">{d.exercises.map((e, i) => { const ex = byId.get(e.exerciseId); return ex && (
            <li key={i}><ExerciseView exercise={ex} /><div><b>{ex.name}</b>
              <span>{ex.category === 'cardio' ? e.reps : `${e.weight ? `${fmt(e.weight)}kg · ` : ''}${/[가-힣]/.test(e.reps) ? e.reps : `${e.reps}${ex.unit === 'sec' ? '초' : '회'}`} · ${e.sets}세트`}</span>
              <small>{e.note}</small></div></li>); })}</ul>
        </Panel>
      ))}
    </>
  );
}
