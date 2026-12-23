import { useCallback, useEffect, useState } from 'react';

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      ...(body !== undefined && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(0, '서버에 연결할 수 없어요. 인터넷 연결을 확인해주세요.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && path !== '/login' && path !== '/me') window.dispatchEvent(new Event('signed-out'));
    throw new ApiError(res.status, data?.error ?? '서버 오류가 발생했어요.');
  }
  return data as T;
}

export const messageOf = (err: unknown) => (err instanceof Error ? err.message : '알 수 없는 오류예요.');

/** Loads `path` and reloads on demand. Pass null to skip. `pollMs` repeats the request while it is set. */
export function useApi<T>(path: string | null, pollMs?: (data: T) => number | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () => api<T>(path).then((d) => {
      if (!live) return;
      setData(d); setError(null);
      const wait = pollMs?.(d);
      if (wait) timer = setTimeout(load, wait);
    }, (err) => { if (live) setError(messageOf(err)); });
    void load();
    return () => { live = false; clearTimeout(timer); };
    // pollMs is a pure function of the data, so it does not need to restart the request.
  }, [path, version]);
  return { data, error, reload: useCallback(() => setVersion((v) => v + 1), []) };
}

// The server counts days in Korean time, so the client does too.
const seoul = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' });
export const today = () => seoul.format(new Date());
const WEEKDAYS = '일월화수목금토';
export const shortDate = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
export const dayLabel = (d: string) => `${shortDate(d)} (${WEEKDAYS[new Date(d.slice(0, 10)).getUTCDay()]})`;
export const fmt = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
