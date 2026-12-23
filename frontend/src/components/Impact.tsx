import { fmt } from '../api.ts';
import type { Impact } from '../types.ts';
import { Panel } from './ui.tsx';

const RISK = { low: '● 근손실 위험 낮음', mid: '▲ 근손실 주의', high: '■ 근손실 위험 높음' };

export function ImpactView({ impact: i, title }: { impact: Impact; title: string }) {
  const signed = (n: number) => `${n > 0 ? '+' : ''}${fmt(n)}`;
  return (
    <Panel title={title}>
      <p className={`risk ${i.risk}`}>{RISK[i.risk]}</p>
      <dl className="facts">
        <dt>유산소</dt><dd>{i.sessions}회 · {fmt(i.weeklyMinutes)}분 · 순 {fmt(i.weeklyNetKcal)}kcal</dd>
        <dt>{i.mode === 'bulk' ? '계획한 주간 잉여' : '계획한 주간 적자'}</dt><dd>{signed(i.plannedBalance)}kcal</dd>
        <dt>유산소 반영 후</dt><dd>{signed(i.balanceAfterCardio)}kcal</dd>
        {i.leanLossG > 0 && <><dt>제지방 손실 상한</dt><dd>주 {fmt(i.leanLossG)}g</dd></>}
      </dl>
      {i.reasons.map((r) => <p key={r}>{r}</p>)}
      {i.extraKcalPerDay > 0 && <p><b>하루 {fmt(i.extraKcalPerDay)}kcal (탄수화물 약 {fmt(i.extraCarbsPerDay)}g)를 더 드세요.</b></p>}
      <p className="muted">목표 칼로리대로 먹고 유산소만큼 더 먹지 않았을 때의 추정이에요.{i.leanLossG > 0 && ' 손실 상한은 근력운동과 단백질 섭취를 하지 않는 사람 기준이라, 실제로는 이보다 적어요.'}</p>
    </Panel>
  );
}
