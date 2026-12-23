import { useState } from 'react';
import { go, type PageProps, type Route } from '../App.tsx';
import { api, fmt, messageOf, today } from '../api.ts';
import { AvatarView, Icon, Scene } from '../components/Pixel.tsx';
import { Choice, ErrorText } from '../components/ui.tsx';
import { AVATAR, MODE, TIERS } from '../labels.ts';
import type { IconName } from '../pixel/icons.ts';
import type { Inbody, Me, Mode } from '../types.ts';

type Metric = [key: keyof Inbody, label: string, unit: string, min: number, max: number, color: string];
// Bars run over a typical adult range, so they show where the value sits, not a target.
const LEFT: Metric[] = [
  ['skeletalMuscle', '골격근', 'kg', 15, 50, '#d95926'],
  ['weight', '체중', 'kg', 40, 120, '#c98500'],
  ['score', '점수', '점', 40, 100, '#9085e9'],
];
const RIGHT: Metric[] = [
  ['bodyFatMass', '체지방', 'kg', 2, 40, '#199e70'],
  ['bodyFatPct', '체지방률', '%', 3, 45, '#3987e5'],
  ['bmr', '기초대사', '', 1000, 2400, '#d55181'],
];

function Status({ me, metrics }: { me: Me; metrics: Metric[] }) {
  return (
    <div className="stats">
      {metrics.map(([key, label, unit, min, max, color]) => {
        const value = me.inbody?.[key] as number | null | undefined;
        const before = me.previousInbody?.[key] as number | null | undefined;
        const diff = value != null && before != null ? value - before : 0;
        return (
          <div className="stat" key={key}>
            <span>{label}</span>
            <div className="bar"><i style={{ width: `${value == null ? 0 : Math.min(100, Math.max(4, ((value - min) / (max - min)) * 100))}%`, background: color }} /></div>
            <b>{value == null ? '???' : `${fmt(value)}${unit}`}</b>
            <small>{Math.abs(diff) >= 0.05 ? `${diff > 0 ? '▲' : '▼'}${fmt(Math.abs(diff))}` : '\u00a0'}</small>
          </div>
        );
      })}
    </div>
  );
}

const MENU: [Route, IconName, string][] = [
  ['log', 'record', '운동 기록'], ['chart', 'chart', '운동 그래프'], ['upload', 'upload', '인바디 올리기'], ['body', 'body', '인바디 그래프'],
];

export function Home({ me, reload }: PageProps) {
  const [error, setError] = useState<string | null>(null);
  const setMode = async (mode: Mode) => {
    try { await api('/me', 'PATCH', { mode }); await reload(); } catch (err) { setError(messageOf(err)); }
  };
  const idle = me.lastWorkout ? Math.round((Date.parse(today()) - Date.parse(me.lastWorkout)) / 86_400_000) : null;
  const { tier, progress } = me.outfit;
  return (
    <main className="page home">
      <header className="topbar">
        <Choice label="목표 모드" value={me.mode} options={[['bulk', MODE.bulk], ['cut', MODE.cut]]} onChange={setMode} />
        <button className="btn small icon-btn" onClick={() => go('me')} aria-label="마이페이지"><Icon name="person" /></button>
      </header>
      <ErrorText>{error}</ErrorText>
      <div className="stage">
        <Scene />
        <div className="hero">
          <Status me={me} metrics={LEFT} />
          <div className="figure"><h1 className="nameplate">{me.nickname}</h1><AvatarView avatar={me.avatar} tier={tier} /></div>
          <Status me={me} metrics={RIGHT} />
        </div>
      </div>
      <div className="outfit">
        <span>{AVATAR.job.options.find(([j]) => j === me.avatar.job)![1]} · {TIERS[tier]}</span>
        <div className="bar" role="progressbar" aria-label="다음 복장까지" aria-valuenow={Math.round(progress * 100)}><i style={{ width: `${progress * 100}%`, background: '#e8b93a' }} /></div>
        <small>{idle === null ? '첫 운동을 기록하면 여정이 시작돼요.' : idle > 6 ? `${idle}일째 쉬는 중이에요. 장비가 조금씩 낡고 있어요.` : tier === TIERS.length - 1 ? '최고 등급이에요. 지금처럼 이어가세요!' : '일주일에 3일 이상 운동하면 가장 빨리 성장해요.'}</small>
      </div>
      <button className="btn primary quest" onClick={() => go('goals')}><Icon name="quest" />{MODE[me.mode]} 목표 · 식단 · 이번 주 루틴</button>
      <nav className="menu">
        {MENU.map(([route, icon, label]) => <button key={route} className="btn" onClick={() => go(route)}><Icon name={icon} /><span>{label}</span></button>)}
      </nav>
    </main>
  );
}
