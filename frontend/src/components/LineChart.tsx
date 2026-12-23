import { useState, type PointerEvent } from 'react';
import { fmt, shortDate } from '../api.ts';

export interface Series { id: string; name: string; color: string; points: { date: string; value: number; detail?: string }[] }

/** Eight hues validated for colour-blind separation and contrast on the chart surface (#1f1510). Order is fixed. */
export const PALETTE = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300', '#9085e9', '#e66767'];

const W = 360;
const PAD = { l: 44, r: 22, t: 12, b: 24 };

function ticks(lo: number, hi: number): number[] {
  const raw = (hi - lo) / 3 || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.floor(lo / step) * step; v < hi + step; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

export function LineChart({ series, unit, height = 220, label }: { series: Series[]; unit: string; height?: number; label: string }) {
  const [active, setActive] = useState<string | null>(null);
  const [table, setTable] = useState(false);
  const all = series.flatMap((s) => s.points);
  const dates = [...new Set(all.map((p) => p.date))].sort();
  if (!dates.length) return <p className="muted center">아직 기록이 없어요.</p>;

  const values = all.map((p) => p.value);
  const spread = Math.max(...values) - Math.min(...values);
  const pad = spread * 0.12 || Math.abs(values[0]!) * 0.05 || 1;
  const ys = ticks(Math.max(0, Math.min(...values) - pad), Math.max(...values) + pad);
  const [y0, y1] = [ys[0]!, ys.at(-1)!];
  const [t0, t1] = [Date.parse(dates[0]!), Date.parse(dates.at(-1)!)];
  const x = (d: string) => (t1 === t0 ? (PAD.l + W - PAD.r) / 2 : PAD.l + ((Date.parse(d) - t0) / (t1 - t0)) * (W - PAD.l - PAD.r));
  const y = (v: number) => height - PAD.b - ((v - y0) / (y1 - y0)) * (height - PAD.t - PAD.b);
  // Label dates left to right, skipping any that would touch the previous label.
  const labelled = dates.reduce<string[]>((acc, d) => (!acc.length || x(d) - x(acc.at(-1)!) > 44 ? [...acc, d] : acc), []);

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setActive(dates.reduce((a, b) => (Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a)));
  };
  const rows = active ? series.flatMap((s) => { const p = s.points.find((q) => q.date === active); return p ? [{ s, p }] : []; }) : [];

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label} onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}>
        {ys.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="gridline" />
            <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end">{fmt(v)}</text>
          </g>
        ))}
        {labelled.map((d) => <text key={d} x={x(d)} y={height - 7} textAnchor="middle">{shortDate(d)}</text>)}
        {active && <line x1={x(active)} x2={x(active)} y1={PAD.t} y2={height - PAD.b} className="crosshair" />}
        {series.map((s) => (
          <g key={s.id}>
            <polyline points={s.points.map((p) => `${x(p.date)},${y(p.value)}`).join(' ')} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" />
            {s.points.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={p.date === active ? 5.5 : 4} fill={s.color} stroke="#1f1510" strokeWidth="2" />)}
          </g>
        ))}
      </svg>
      <div className="tooltip" aria-live="polite">
        {active ? <><b>{active}</b>{rows.map(({ s, p }) => (
          <div key={s.id}><i style={{ background: s.color }} />{s.name} <b>{fmt(p.value)}{unit}</b>{p.detail && <small>{p.detail}</small>}</div>
        ))}</> : <span>그래프를 누르면 그날의 기록이 보여요.</span>}
      </div>
      {series.length > 1 && <ul className="legend">{series.map((s) => <li key={s.id}><i style={{ background: s.color }} />{s.name}</li>)}</ul>}
      <button className="link" onClick={() => setTable(!table)} aria-expanded={table}>{table ? '표 닫기' : '표로 보기'}</button>
      {table && (
        <div className="table"><table><thead><tr><th>날짜</th>{series.length > 1 && <th>항목</th>}<th>값</th></tr></thead>
          <tbody>{series.flatMap((s) => s.points.map((p) => ({ s, p }))).sort((a, b) => b.p.date.localeCompare(a.p.date)).map(({ s, p }) => (
            <tr key={s.id + p.date}><td>{p.date}</td>{series.length > 1 && <td>{s.name}</td>}<td>{fmt(p.value)}{unit}</td></tr>
          ))}</tbody></table></div>
      )}
    </figure>
  );
}
