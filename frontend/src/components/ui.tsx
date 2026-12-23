import { useEffect, useRef, type ReactNode } from 'react';

export function Page({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <main className="page">
      <header className="topbar">
        <button className="btn small" onClick={onBack} aria-label="뒤로">◀</button>
        <h1>{title}</h1>
      </header>
      {children}
    </main>
  );
}

export const Panel = ({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`panel ${className}`}>{title && <h2>{title}</h2>}{children}</section>
);

export function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T | null; options: readonly (readonly [T, string])[]; onChange: (v: T) => void;
}) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button type="button" key={v} className={`chip ${v === value ? 'on' : ''}`} aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current!.showModal(); }, []);
  return (
    <dialog ref={ref} className="panel modal" onCancel={onClose} aria-label={title}><h2>{title}</h2>{children}</dialog>
  );
}

/** Number field that lets the user clear it while typing. `null` means empty. */
export function NumberField({ label, value, onChange, step = 'any', unit, min = 0, max }: {
  label: string; value: number | null; onChange: (v: number | null) => void; step?: number | 'any'; unit?: string; min?: number; max?: number;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="with-unit">
        <input type="number" inputMode={step === 1 ? 'numeric' : 'decimal'} min={min} max={max} step={step} value={value ?? ''}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(e.target.value === '' || Number.isNaN(e.target.valueAsNumber) ? null : e.target.valueAsNumber)} />
        {unit && <em>{unit}</em>}
      </span>
    </label>
  );
}

export const ErrorText = ({ children }: { children: string | null }) => (children ? <p className="error" role="alert">{children}</p> : null);
export const Loading = () => <p className="muted center" role="status">두루마리를 펼치는 중...</p>;
