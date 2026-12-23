import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, messageOf } from './api.ts';
import { Loading } from './components/ui.tsx';
import { Auth } from './pages/Auth.tsx';
import { Goals } from './pages/Goals.tsx';
import { Home } from './pages/Home.tsx';
import { InbodyChart, InbodyUpload } from './pages/Inbody.tsx';
import { LogPage } from './pages/Log.tsx';
import { MyPage } from './pages/MyPage.tsx';
import { WorkoutChart } from './pages/WorkoutChart.tsx';
import type { Exercise, Me } from './types.ts';

export type Route = 'home' | 'log' | 'chart' | 'upload' | 'body' | 'goals' | 'me';
const ROUTES: Route[] = ['home', 'log', 'chart', 'upload', 'body', 'goals', 'me'];
const readRoute = (): Route => ROUTES.find((r) => r === location.hash.slice(1)) ?? 'home';
export const go = (route: Route) => { location.hash = route === 'home' ? '' : route; };

export interface PageProps { me: Me; exercises: Exercise[]; reload: () => Promise<void> }

export function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [state, setState] = useState<'loading' | 'out' | 'in' | 'error'>('loading');
  const [error, setError] = useState('');
  const [route, setRoute] = useState(readRoute);

  const reload = useCallback(async () => {
    try {
      const [user, list] = await Promise.all([api<Me>('/me'), api<Exercise[]>('/exercises')]);
      setMe(user); setExercises(list); setState('in');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setState('out');
      else { setError(messageOf(err)); setState((s) => (s === 'in' ? s : 'error')); }
    }
  }, []);

  useEffect(() => {
    void reload();
    const onHash = () => { setRoute(readRoute()); scrollTo(0, 0); };
    const onOut = () => setState('out');
    addEventListener('hashchange', onHash);
    addEventListener('signed-out', onOut);
    return () => { removeEventListener('hashchange', onHash); removeEventListener('signed-out', onOut); };
  }, [reload]);

  if (state === 'loading') return <main className="page"><Loading /></main>;
  if (state === 'error') return <main className="page"><p className="error">{error}</p><button className="btn" onClick={() => void reload()}>다시 시도</button></main>;
  if (state === 'out' || !me) return <Auth onDone={async () => { go('home'); await reload(); }} />;

  const props: PageProps = { me, exercises, reload };
  switch (route) {
    case 'home': return <Home {...props} />;
    case 'log': return <LogPage {...props} />;
    case 'chart': return <WorkoutChart {...props} />;
    case 'upload': return <InbodyUpload {...props} />;
    case 'body': return <InbodyChart />;
    case 'goals': return <Goals {...props} />;
    case 'me': return <MyPage {...props} onLogout={() => { go('home'); setMe(null); setState('out'); }} />;
  }
}
