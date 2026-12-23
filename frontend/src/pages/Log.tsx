import { useEffect, useMemo, useState } from 'react';
import { go, type PageProps } from '../App.tsx';
import { api, dayLabel, fmt, messageOf, today, useApi } from '../api.ts';
import { ImpactView } from '../components/Impact.tsx';
import { ExerciseView } from '../components/Pixel.tsx';
import { Choice, ErrorText, Loading, NumberField, Page, Panel } from '../components/ui.tsx';
import { CATEGORY, EQUIPMENT, SUBCATEGORY, SUBS } from '../labels.ts';
import type { CardioInput, CardioResult, Category, Exercise, Impact, Log, SetEntry, Subcategory } from '../types.ts';

export function describe(log: Log, exercise?: Exercise): string {
  if (log.cardio) {
    const c = log.cardio;
    return [`${fmt(c.minutes)}분`, c.distanceKm && `${fmt(c.distanceKm)}km`, c.floors && `${c.floors}층`, c.inclinePct && `경사 ${c.inclinePct}%`, `${c.gross}kcal`].filter(Boolean).join(' · ');
  }
  const unit = exercise?.unit === 'sec' ? '초' : '회';
  // Equal neighbouring sets are folded: 70kg 9회, 70kg 8회 ×2
  const groups: { set: SetEntry; n: number }[] = [];
  for (const set of log.sets!) {
    const last = groups.at(-1);
    if (last && last.set.weight === set.weight && last.set.reps === set.reps) last.n++;
    else groups.push({ set, n: 1 });
  }
  return groups.map(({ set, n }) => `${set.weight ? `${fmt(set.weight)}kg ` : ''}${set.reps}${unit} ×${n}세트`).join(', ');
}

export function LogPage({ me, exercises, reload }: PageProps) {
  const [date, setDate] = useState(today());
  const [category, setCategory] = useState<Category>('upper');
  const [sub, setSub] = useState<Subcategory>('chest');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Exercise | null>(null);
  const [error, setError] = useState<string | null>(null);
  const logs = useApi<Log[]>(`/logs?date=${date}`);
  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  const term = search.replace(/\s/g, '');
  const list = exercises.filter((e) => (term ? e.name.replace(/\s/g, '').includes(term) : e.category === category && (category === 'cardio' || e.subcategory === sub)));
  const refresh = () => { logs.reload(); void reload(); };
  const remove = async (log: Log) => {
    if (!confirm(`${byId.get(log.exerciseId)?.name} 기록을 지울까요?`)) return;
    try { await api(`/logs/${log.id}`, 'DELETE'); refresh(); } catch (err) { setError(messageOf(err)); }
  };

  if (selected) {
    return (
      <Page title={selected.name} onBack={() => setSelected(null)}>
        <Entry key={selected.id} exercise={selected} date={date} defaultWeight={me.inbody?.weight ?? null}
          onSaved={() => { setSelected(null); refresh(); }} />
      </Page>
    );
  }
  return (
    <Page title="운동 기록" onBack={() => go('home')}>
      <Panel>
        <label className="field"><span>날짜</span><input type="date" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
        <ErrorText>{error ?? logs.error}</ErrorText>
        {logs.data?.length ? <ul className="logs">{logs.data.map((log) => (
          <li key={log.id}><div><b>{byId.get(log.exerciseId)?.name}</b><span>{describe(log, byId.get(log.exerciseId))}</span></div>
            <button className="btn small" aria-label="기록 삭제" onClick={() => void remove(log)}>✕</button></li>
        ))}</ul> : logs.data && <p className="muted">이 날의 기록이 없어요. 아래에서 기구를 골라주세요.</p>}
      </Panel>
      <Panel title="기구 선택">
        <input type="search" placeholder="이름으로 찾기 (예: 벤치)" aria-label="운동 검색" value={search} onChange={(e) => setSearch(e.target.value)} />
        {!term && <>
          <Choice label="대분류" value={category} options={(Object.keys(CATEGORY) as Category[]).map((c) => [c, CATEGORY[c]] as const)}
            onChange={(c) => { setCategory(c); if (SUBS[c][0]) setSub(SUBS[c][0]); }} />
          {SUBS[category].length > 0 && <Choice label="중분류" value={sub} options={SUBS[category].map((s) => [s, SUBCATEGORY[s]] as const)} onChange={setSub} />}
        </>}
        <div className="cards">{list.map((e) => (
          <button key={e.id} className="card" onClick={() => { setSelected(e); scrollTo(0, 0); }}>
            <ExerciseView exercise={e} /><b>{e.name}</b><small>{EQUIPMENT[e.equipment]}</small>
          </button>
        ))}</div>
        {!list.length && <p className="muted center">찾는 운동이 없어요.</p>}
      </Panel>
    </Page>
  );
}

function Entry({ exercise, date, defaultWeight, onSaved }: { exercise: Exercise; date: string; defaultWeight: number | null; onSaved: () => void }) {
  const recent = useApi<Log[]>(`/logs/recent/${exercise.id}`);
  return (
    <>
      <div className="demo"><ExerciseView exercise={exercise} /></div>
      <Panel title="최근 기록">
        <ErrorText>{recent.error}</ErrorText>
        {!recent.data ? !recent.error && <Loading /> : recent.data.length
          ? <ul className="logs">{recent.data.map((l) => <li key={l.id}><div><b>{dayLabel(l.date)}</b><span>{describe(l, exercise)}</span></div></li>)}</ul>
          : <p className="muted">이 운동은 처음이에요. 가볍게 시작해보세요!</p>}
      </Panel>
      {(recent.data || recent.error) && (exercise.category === 'cardio'
        ? <CardioForm exercise={exercise} date={date} last={recent.data?.[0]?.cardio ?? null} defaultWeight={defaultWeight} onSaved={onSaved} />
        : <StrengthForm exercise={exercise} date={date} last={recent.data?.[0]?.sets ?? null} onSaved={onSaved} />)}
    </>
  );
}

type SetDraft = { [K in keyof SetEntry]: number | null };

function StrengthForm({ exercise, date, last, onSaved }: { exercise: Exercise; date: string; last: SetEntry[] | null; onSaved: () => void }) {
  const seconds = exercise.unit === 'sec';
  const [sets, setSets] = useState<SetDraft[]>(last ?? Array.from({ length: 3 }, () => ({ weight: exercise.equipment === 'bodyweight' ? 0 : null, reps: seconds ? 30 : 10 })));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const weightLabel = { dumbbell: '무게 (양손 합계)', bodyweight: '추가 중량', assisted: '보조 무게' }[exercise.equipment as string] ?? '무게';
  const resize = (n: number) => setSets((s) => (n < s.length ? s.slice(0, n) : [...s, { ...s.at(-1)! }]));
  const edit = (i: number, patch: Partial<SetDraft>) => setSets((s) => s.map((row, j) => {
    // Editing a set also fills the still-empty ones below, so equal sets are typed once.
    if (j === i) return { ...row, ...patch };
    return j > i && row.weight === null && patch.weight != null && s[i]!.weight === null ? { ...row, weight: patch.weight } : row;
  }));
  const copyDown = () => setSets((s) => s.map(() => ({ ...s[0]! })));
  const save = async () => {
    if (sets.some((s) => s.weight === null || !s.reps)) return setError('무게와 횟수를 모두 입력해주세요.');
    setBusy(true);
    try { await api('/logs', 'POST', { exerciseId: exercise.id, date, sets }); onSaved(); } catch (err) { setError(messageOf(err)); setBusy(false); }
  };
  return (
    <Panel title={`${dayLabel(date)} 기록`}>
      {last && <p className="muted">지난 기록을 불러왔어요. 바뀐 부분만 고치세요.</p>}
      <div className="stepper"><span>세트 수</span>
        <button className="btn small" disabled={sets.length <= 1} aria-label="세트 줄이기" onClick={() => resize(sets.length - 1)}>−</button><b>{sets.length}</b>
        <button className="btn small" disabled={sets.length >= 30} aria-label="세트 늘리기" onClick={() => resize(sets.length + 1)}>+</button></div>
      {sets.map((s, i) => (
        <div className="set" key={i}><b>{i + 1}</b>
          <NumberField label={weightLabel} unit="kg" max={1000} value={s.weight} onChange={(weight) => edit(i, { weight })} />
          <NumberField label={seconds ? '시간' : '횟수'} unit={seconds ? '초' : '회'} step={1} min={1} value={s.reps} onChange={(reps) => edit(i, { reps })} /></div>
      ))}
      {sets.length > 1 && <button className="link" onClick={copyDown}>1세트와 모두 같게</button>}
      <ErrorText>{error}</ErrorText>
      <button className="btn primary wide" disabled={busy} onClick={() => void save()}>기록하기</button>
    </Panel>
  );
}

type FieldKey = 'distanceKm' | 'inclinePct' | 'watts' | 'floors';
const FIELD: Record<FieldKey, [label: string, unit: string]> = {
  distanceKm: ['거리', 'km'], inclinePct: ['경사도', '%'], watts: ['평균 파워 (선택)', 'W'], floors: ['오른 층수', '층'],
};
const FIELDS: Record<string, FieldKey[]> = {
  treadmill: ['distanceKm', 'inclinePct'], incline: ['distanceKm', 'inclinePct'], run: ['distanceKm', 'inclinePct'], walk: ['distanceKm', 'inclinePct'],
  hike: ['distanceKm'], cycle: ['distanceKm', 'watts'], bike_outdoor: ['distanceKm'], rower: ['distanceKm'], stairs: ['floors'],
  elliptical: ['distanceKm'], swim: ['distanceKm'], rope: [],
};
const NEEDS_DISTANCE = new Set(['treadmill', 'incline', 'run', 'walk', 'bike_outdoor', 'rower']);
const ACCURACY = { good: '오차 약 ±10%', fair: '오차 약 ±15~20%', rough: '오차 약 ±25%, 참고용' };

function CardioForm({ exercise, date, last, defaultWeight, onSaved }: {
  exercise: Exercise; date: string; last: CardioInput | null; defaultWeight: number | null; onSaved: () => void;
}) {
  const kind = exercise.cardioKind!;
  const fields = FIELDS[kind]!;
  const [v, setV] = useState<Record<FieldKey | 'minutes' | 'bodyWeight', number | null>>({
    minutes: last?.minutes ?? 30, bodyWeight: defaultWeight ?? last?.bodyWeight ?? null, distanceKm: last?.distanceKm ?? null,
    inclinePct: last?.inclinePct ?? (kind === 'incline' ? 15 : 0), watts: last?.watts ?? null, floors: last?.floors ?? null,
  });
  const [intensity, setIntensity] = useState<'low' | 'mid' | 'high'>(last?.intensity ?? 'mid');
  const [handrail, setHandrail] = useState(last?.handrail ?? false);
  const [preview, setPreview] = useState<{ result: CardioResult; impact: Impact | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const usesIntensity = ['hike', 'elliptical', 'rope'].includes(kind) || (kind === 'cycle' && !v.watts) || (kind === 'swim' && !v.distanceKm);
  const usesHandrail = ['treadmill', 'incline', 'stairs'].includes(kind);

  const ready = !!v.minutes && !!v.bodyWeight && (!NEEDS_DISTANCE.has(kind) || !!v.distanceKm) && (kind !== 'stairs' || !!v.floors);
  const cardio = JSON.stringify({
    minutes: v.minutes, bodyWeight: v.bodyWeight, ...Object.fromEntries(fields.filter((f) => v[f]).map((f) => [f, v[f]])),
    ...(usesIntensity && { intensity }), ...(usesHandrail && { handrail }),
  });
  useEffect(() => {
    setPreview(null);
    if (!ready) return;
    let live = true;
    const timer = setTimeout(() => {
      api<{ result: CardioResult; impact: Impact | null }>('/cardio/preview', 'POST', { exerciseId: exercise.id, date, cardio: JSON.parse(cardio) })
        .then((p) => { if (live) { setPreview(p); setError(null); } }, (err) => { if (live) setError(messageOf(err)); });
    }, 400);
    return () => { live = false; clearTimeout(timer); };
  }, [cardio, ready, date, exercise.id]);

  const save = async () => {
    setBusy(true);
    try { await api('/logs', 'POST', { exerciseId: exercise.id, date, cardio: JSON.parse(cardio) }); onSaved(); } catch (err) { setError(messageOf(err)); setBusy(false); }
  };
  const r = preview?.result;
  return (
    <>
      <Panel title={`${dayLabel(date)} 기록`}>
        <div className="grid2">
          <NumberField label="시간" unit="분" value={v.minutes} onChange={(minutes) => setV({ ...v, minutes })} />
          {fields.map((f) => <NumberField key={f} label={FIELD[f][0]} unit={FIELD[f][1]} value={v[f]} onChange={(n) => setV({ ...v, [f]: n })} />)}
          <NumberField label="체중" unit="kg" value={v.bodyWeight} onChange={(bodyWeight) => setV({ ...v, bodyWeight })} />
        </div>
        {usesIntensity && <div className="field"><span>강도</span><Choice label="강도" value={intensity} onChange={setIntensity} options={[['low', '대화 가능'], ['mid', '숨이 참'], ['high', '매우 힘듦']]} /></div>}
        {usesHandrail && <label className="check"><input type="checkbox" checked={handrail} onChange={(e) => setHandrail(e.target.checked)} />손잡이를 잡고 했어요</label>}
      </Panel>
      {r && (
        <Panel title="소모 칼로리">
          <div className="tiles"><div><b>{fmt(r.gross)}</b><span>총 소모 kcal</span></div><div><b>{fmt(r.net)}</b><span>순 소모 kcal</span></div>
            {r.kcalPerKm !== null && <div><b>{fmt(r.kcalPerKm)}</b><span>1km당 kcal</span></div>}</div>
          <p className="muted">순 소모는 가만히 있어도 쓰는 열량을 뺀 값이라, 식사량을 맞출 때는 이 값을 쓰세요. {r.speedKmh !== null && `평균 ${r.speedKmh}km/h, `}{r.method}, {ACCURACY[r.accuracy]}.</p>
        </Panel>
      )}
      {preview && (preview.impact ? <ImpactView impact={preview.impact} title="이 운동까지 더한 7일 영향" /> : <Panel><p className="muted">인바디 데이터를 올리면 근손실 위험도 함께 계산해요.</p></Panel>)}
      <ErrorText>{error}</ErrorText>
      <button className="btn primary wide" disabled={busy || !ready} onClick={() => void save()}>기록하기</button>
    </>
  );
}
