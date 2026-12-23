import { useState } from 'react';
import { go, type PageProps } from '../App.tsx';
import { api, messageOf, useApi } from '../api.ts';
import { LineChart } from '../components/LineChart.tsx';
import { ErrorText, Loading, Page, Panel } from '../components/ui.tsx';
import type { Inbody } from '../types.ts';

export function InbodyUpload({ reload }: PageProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ count: number; planStarted: boolean } | null>(null);
  const upload = async (file: File) => {
    setBusy(true); setError(null); setDone(null);
    try {
      if (file.size > 1024 * 1024) throw new Error('파일이 너무 커요 (최대 1MB).');
      setDone(await api('/inbody', 'POST', { csv: await file.text() }));
      await reload();
    } catch (err) { setError(messageOf(err)); }
    setBusy(false);
  };
  return (
    <Page title="인바디 올리기" onBack={() => go('home')}>
      <Panel title="CSV 파일 받는 법">
        <ol><li>인바디 앱에서 <b>상세</b> 탭을 여세요.</li><li>화면을 <b>맨 아래까지</b> 내리세요.</li><li><b>데이터 내보내기</b>를 누르고 파일을 저장하세요.</li><li>아래에서 그 파일을 고르세요.</li></ol>
        <label className={`btn primary wide file ${busy ? 'disabled' : ''}`}>{busy ? '읽는 중...' : 'CSV 파일 고르기'}
          <input type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f); }} /></label>
        <ErrorText>{error}</ErrorText>
        {done && <div className="success" role="status"><p><b>측정 기록 {done.count}건을 저장했어요!</b></p>
          <p>{done.planStarted ? '식단은 뒤에서 만들고 있어요. 기다리지 않아도 돼요.' : 'AI 식단은 한 주에 한 번만 만들어요. 칼로리와 탄단지 계산은 새 기록으로 바뀌었어요.'}</p>
          <button className="btn wide" onClick={() => go('goals')}>목표 보러 가기</button></div>}
      </Panel>
      <Panel title="개인정보는 안심하세요">
        <p>이 파일에는 이름, 연락처, 생년월일처럼 누구인지 알 수 있는 정보가 없어요. 측정 날짜와 신체 수치만 들어 있어요.</p>
        <p className="muted">식단과 루틴을 만들 때 신체 수치, 활동량, 운동 기록을 Google Gemini로 보내요. 닉네임, 아이디, UID는 보내지 않아요.</p>
      </Panel>
    </Page>
  );
}

const CHARTS: [keyof Inbody, string, string][] = [
  ['weight', '체중', 'kg'], ['skeletalMuscle', '골격근량', 'kg'], ['bodyFatMass', '체지방량', 'kg'], ['bodyFatPct', '체지방률', '%'],
];

export function InbodyChart() {
  const { data, error } = useApi<Inbody[]>('/inbody');
  return (
    <Page title="인바디 그래프" onBack={() => go('home')}>
      <ErrorText>{error}</ErrorText>
      {!data ? !error && <Loading /> : !data.length ? <Panel><p>인바디 데이터를 올리면 변화를 그래프로 보여드려요.</p><button className="btn primary wide" onClick={() => go('upload')}>인바디 올리기</button></Panel>
        : CHARTS.map(([key, name, unit]) => {
          // Several measurements on one day: the last one counts.
          const byDay = new Map(data.filter((r) => r[key] !== null).map((r) => [r.measuredAt.slice(0, 10), r[key] as number]));
          return <Panel key={key} title={`${name} (${unit})`}><LineChart series={[{ id: key, name, color: '#c98500', points: [...byDay].map(([date, value]) => ({ date, value })) }]} unit={unit} height={150} label={`${name} 변화 그래프`} /></Panel>;
        })}
    </Page>
  );
}
