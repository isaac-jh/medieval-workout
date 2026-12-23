import { useState, type FormEvent } from 'react';
import { api, messageOf } from '../api.ts';
import { Emblem } from '../components/Pixel.tsx';
import { ActivityForm, AvatarEditor, completeActivity, NicknameField, type ActivityDraft } from '../components/ProfileForms.tsx';
import { ErrorText, Panel } from '../components/ui.tsx';
import { DEFAULT_ACTIVITY, DEFAULT_AVATAR } from '../labels.ts';

const STEPS = ['계정', '아바타', '활동량'];

export function Auth({ onDone }: { onDone: () => Promise<void> }) {
  const [join, setJoin] = useState(false);
  const [step, setStep] = useState(0);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState(DEFAULT_AVATAR);
  const [activity, setActivity] = useState<ActivityDraft>(DEFAULT_ACTIVITY);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (join && step === 0) {
      if (!/^[A-Za-z0-9_.-]{4,20}$/.test(loginId)) return setError('아이디는 영문, 숫자, _ . - 로 4~20자여야 해요.');
      if (password.length < 8) return setError('비밀번호는 8자 이상이어야 해요.');
      if (password !== again) return setError('비밀번호가 서로 달라요.');
      if (!nickname.trim()) return setError('닉네임을 정해주세요.');
    }
    if (join && step < STEPS.length - 1) return setStep(step + 1);
    if (join && !completeActivity(activity)) return setError('빈칸을 채워주세요.');
    setBusy(true);
    try {
      await api(join ? '/register' : '/login', 'POST', join ? { loginId, password, nickname, avatar, activity } : { loginId, password });
      await onDone();
    } catch (err) {
      setError(messageOf(err));
      if (join) setStep(0);
    }
    setBusy(false);
  };

  return (
    <main className="page auth">
      <div className="logo"><Emblem /><h1>중세 단련소</h1><p>MEDIEVAL WORKOUT</p></div>
      <Panel title={join ? `모험가 등록 ${step + 1}/${STEPS.length} · ${STEPS[step]}` : '성문을 두드리세요'}>
        <form onSubmit={submit}>
          {(!join || step === 0) && <>
            <label className="field"><span>아이디</span><input value={loginId} onChange={(e) => setLoginId(e.target.value)} autoComplete="username" autoCapitalize="none" required /></label>
            <label className="field"><span>비밀번호</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={join ? 'new-password' : 'current-password'} required /></label>
          </>}
          {join && step === 0 && <>
            <label className="field"><span>비밀번호 확인</span><input type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required /></label>
            <NicknameField value={nickname} onChange={setNickname} />
          </>}
          {join && step === 1 && <AvatarEditor value={avatar} tier={0} onChange={setAvatar} />}
          {join && step === 1 && <p className="muted">처음엔 누구나 면 튜닉이에요. 꾸준히 운동하면 직업에 맞는 장비가 생겨요.</p>}
          {join && step === 2 && <ActivityForm value={activity} onChange={setActivity} />}
          <ErrorText>{error}</ErrorText>
          <div className="row">
            {join && step > 0 && <button type="button" className="btn" onClick={() => setStep(step - 1)}>이전</button>}
            <button className="btn primary grow" disabled={busy}>{busy ? '여는 중...' : !join ? '입장하기' : step < STEPS.length - 1 ? '다음' : '모험 시작'}</button>
          </div>
        </form>
        <button className="link" onClick={() => { setJoin(!join); setStep(0); setError(null); }}>{join ? '이미 계정이 있어요' : '처음이에요. 모험가 등록하기'}</button>
        {!join && <details><summary>아이디나 비밀번호를 잊었어요</summary>
          <p>로그인되어 있는 다른 기기의 마이페이지에서 UID를 확인한 뒤, <a href="mailto:icetime963@gmail.com">icetime963@gmail.com</a>으로 보내주세요. 로그인된 기기가 하나도 없으면 계정을 찾을 수 없어요.</p></details>}
      </Panel>
    </main>
  );
}
