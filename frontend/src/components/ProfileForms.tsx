import { useState } from 'react';
import { api } from '../api.ts';
import { AVATAR } from '../labels.ts';
import type { Activity, Avatar } from '../types.ts';
import { AvatarView } from './Pixel.tsx';
import { Choice, NumberField } from './ui.tsx';

export function AvatarEditor({ value, tier, onChange }: { value: Avatar; tier: number; onChange: (a: Avatar) => void }) {
  return (
    <>
      <div className="avatar-stage"><AvatarView avatar={value} tier={tier} /></div>
      {(Object.keys(AVATAR) as (keyof Avatar)[]).map((key) => (
        <div className="field" key={key}>
          <span>{AVATAR[key].label}</span>
          <Choice<string> label={AVATAR[key].label} value={value[key]} options={AVATAR[key].options}
            onChange={(v) => onChange({ ...value, [key]: v } as Avatar)} />
        </div>
      ))}
    </>
  );
}

export function NicknameField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const suggest = async () => {
    setBusy(true);
    try { onChange((await api<{ nickname: string }>('/nickname', 'POST')).nickname); } catch { /* typing one still works */ }
    setBusy(false);
  };
  return (
    <div className="field">
      <label htmlFor="nickname">닉네임</label>
      <div className="row">
        <input id="nickname" value={value} maxLength={20} placeholder="아길레아 반 레온하르트" onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="btn small" disabled={busy} onClick={suggest}>{busy ? '작명 중' : '추천'}</button>
      </div>
    </div>
  );
}

export type ActivityDraft = { [K in keyof Activity]: Activity[K] | null };
export const completeActivity = (a: ActivityDraft): a is Activity => Object.values(a).every((v) => v !== null);

export function ActivityForm({ value, onChange }: { value: ActivityDraft; onChange: (a: ActivityDraft) => void }) {
  const set = (patch: Partial<ActivityDraft>) => onChange({ ...value, ...patch });
  return (
    <>
      <NumberField label="하루 평균 걸음 수" unit="보" step={1} max={60000} value={value.stepsPerDay} onChange={(v) => set({ stepsPerDay: v })} />
      <div className="field">
        <span>일할 때 주로 어떻게 지내나요?</span>
        <Choice label="직업 활동량" value={value.job} onChange={(job) => set({ job })}
          options={[['sedentary', '앉아서 일해요'], ['mixed', '반반이에요'], ['physical', '몸을 많이 써요']]} />
      </div>
      <div className="grid2">
        <NumberField label="근력운동 주" unit="회" step={1} max={7} value={value.workoutsPerWeek} onChange={(v) => set({ workoutsPerWeek: v })} />
        <NumberField label="한 번에" unit="분" step={1} max={240} value={value.workoutMinutes} onChange={(v) => set({ workoutMinutes: v })} />
      </div>
      <p className="muted">유산소는 여기 넣지 마세요. 기록할 때 따로 계산해요.</p>
    </>
  );
}
