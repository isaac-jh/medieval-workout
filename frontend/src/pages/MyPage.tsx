import { useState } from 'react';
import { go, type PageProps } from '../App.tsx';
import { api, messageOf } from '../api.ts';
import { ActivityForm, AvatarEditor, completeActivity, NicknameField, type ActivityDraft } from '../components/ProfileForms.tsx';
import { ErrorText, Modal, Page, Panel } from '../components/ui.tsx';

export function MyPage({ me, reload, onLogout }: PageProps & { onLogout: () => void }) {
  const [nickname, setNickname] = useState(me.nickname);
  const [avatar, setAvatar] = useState(me.avatar);
  const [activity, setActivity] = useState<ActivityDraft>(me.activity);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [asking, setAsking] = useState(false);
  const save = async () => {
    setError(null); setSaved(false);
    if (!nickname.trim() || !completeActivity(activity)) return setError('빈칸을 채워주세요.');
    try { await api('/me', 'PATCH', { nickname, avatar, activity }); await reload(); setSaved(true); } catch (err) { setError(messageOf(err)); }
  };
  const logout = async () => { try { await api('/logout', 'POST'); onLogout(); } catch (err) { setAsking(false); setError(messageOf(err)); } };
  const recovery = <>아이디나 비밀번호를 잊으면 로그인된 기기에서 UID를 확인해 <a href="mailto:icetime963@gmail.com">icetime963@gmail.com</a>으로 보내주세요.</>;
  return (
    <Page title="마이페이지" onBack={() => go('home')}>
      <Panel title="모험가 증표">
        <dl className="facts"><dt>UID</dt><dd className="uid">{me.uid}</dd><dt>아이디</dt><dd>{me.loginId}</dd></dl>
        <p className="muted">{recovery} 로그인된 기기가 하나도 없으면 계정을 찾을 수 없으니 UID를 따로 적어두세요.</p>
      </Panel>
      <Panel title="모습 바꾸기"><NicknameField value={nickname} onChange={setNickname} /><AvatarEditor value={avatar} tier={me.outfit.tier} onChange={setAvatar} /></Panel>
      <Panel title="활동량"><ActivityForm value={activity} onChange={setActivity} /></Panel>
      <ErrorText>{error}</ErrorText>
      {saved && <p className="success" role="status">저장했어요!</p>}
      <button className="btn primary wide" onClick={() => void save()}>저장하기</button>
      <button className="link logout" onClick={() => setAsking(true)}>로그아웃</button>
      {asking && <Modal title="정말 떠나시겠어요?" onClose={() => setAsking(false)}>
        <p>로그아웃한 뒤 아이디나 비밀번호를 잊으면 <b>그동안의 기록을 모두 잃을 수 있어요.</b></p>
        <p>지금 아이디는 <b>{me.loginId}</b>, UID는 <b className="uid">{me.uid}</b>예요. 적어두셨나요?</p>
        <div className="row"><button className="btn primary grow" onClick={() => setAsking(false)}>머무르기</button><button className="btn" onClick={() => void logout()}>로그아웃</button></div>
      </Modal>}
    </Page>
  );
}
