import { useMemo, useState } from 'react';
import { go, type PageProps } from '../App.tsx';
import { useApi } from '../api.ts';
import { LineChart, PALETTE, type Series } from '../components/LineChart.tsx';
import { ErrorText, Loading, Page, Panel } from '../components/ui.tsx';
import { CATEGORY, SUBCATEGORY } from '../labels.ts';
import type { StatSeries } from '../types.ts';

export function WorkoutChart({ exercises }: PageProps) {
  const { data, error } = useApi<StatSeries[]>('/stats');
  const [pick, setPick] = useState('all');
  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);
  // The most trained exercises get the eight colours, and keep them when one is picked on its own.
  const ranked = useMemo(() => [...(data ?? [])].sort((a, b) => b.points.length - a.points.length || a.exerciseId.localeCompare(b.exerciseId)), [data]);
  const toSeries = (s: StatSeries, indexed: boolean): Series => {
    const first = s.points[0]!.value || 1;
    return {
      id: s.exerciseId, name: byId.get(s.exerciseId)?.name ?? s.exerciseId, color: PALETTE[ranked.indexOf(s)] ?? PALETTE[0]!,
      points: indexed ? s.points.map((p) => ({ ...p, value: Math.round((p.value / first) * 1000) / 10 })) : s.points,
    };
  };
  const one = ranked.find((s) => s.exerciseId === pick);
  const cardio = one && byId.get(one.exerciseId)?.category === 'cardio';
  const seconds = one && byId.get(one.exerciseId)?.unit === 'sec';
  const groups = new Map<string, StatSeries[]>();
  for (const s of ranked) {
    const sub = byId.get(s.exerciseId)!.subcategory;
    const name = sub ? SUBCATEGORY[sub] : CATEGORY.cardio;
    groups.set(name, [...(groups.get(name) ?? []), s]);
  }

  return (
    <Page title="운동 그래프" onBack={() => go('home')}>
      <ErrorText>{error}</ErrorText>
      {!data ? !error && <Loading /> : !data.length ? <Panel><p>아직 기록이 없어요. 첫 운동을 남겨보세요!</p><button className="btn primary wide" onClick={() => go('log')}>운동 기록하기</button></Panel> : (
        <Panel title={one ? byId.get(one.exerciseId)!.name : '종목별 성장률'}>
          <label className="field"><span>종목</span>
            <select value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="all">전체</option>
              {[...groups].map(([name, list]) => <optgroup key={name} label={name}>{list.map((s) => <option key={s.exerciseId} value={s.exerciseId}>{byId.get(s.exerciseId)!.name}</option>)}</optgroup>)}
            </select></label>
          {one
            ? <LineChart key={pick} series={[toSeries(one, false)]} unit={cardio ? 'kcal' : seconds ? '' : 'kg'} label={`${byId.get(one.exerciseId)!.name} 기록 그래프`} />
            : <LineChart key="all" series={ranked.slice(0, PALETTE.length).map((s) => toSeries(s, true))} unit="%" height={260} label="종목별 성장률 그래프" />}
          <p className="muted">{one
            ? cardio ? '하루 순 소모 칼로리예요.' : seconds ? '버틴 시간(초) × 무게의 합이에요. 맨몸이면 시간만 더해요.' : '볼륨 = 무게 × 횟수를 모든 세트에서 더한 값이에요. 맨몸 운동은 체중을 무게로 봐요.'
            : `종목마다 무게 단위가 달라, 첫 기록의 볼륨(무게 × 횟수 × 세트)을 100%로 맞췄어요.${ranked.length > PALETTE.length ? ` 많이 한 ${PALETTE.length}종목만 보여요. 나머지는 위에서 골라주세요.` : ''}`}</p>
        </Panel>
      )}
    </Page>
  );
}
