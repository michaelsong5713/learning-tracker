import { useState, type ReactNode } from 'react';
import type { Track } from '../types';
import { estimateLabel, formatHours } from '../lib/stats';

export function AiBadge({ policy }: { policy: Track['aiPolicy'] }) {
  if (policy === 'none') return null;
  return policy === 'no-ai' ? (
    <span className="badge badge-noai" title="Learning exercise: done by hand, no AI">
      No AI
    </span>
  ) : (
    <span className="badge badge-ai" title="AI tools allowed">
      AI allowed
    </span>
  );
}

export function TrackBadges({ track }: { track: Track }) {
  return (
    <>
      <AiBadge policy={track.aiPolicy} />
      {track.optional && <span className="badge">Optional</span>}
      {track.kind === 'checklist' && <span className="badge">Checklist</span>}
    </>
  );
}

/** Hours against an estimate range. The bar fills toward the top of the range; a tick marks the bottom. */
export function HoursBar({ minutes, track }: { minutes: number; track: Track }) {
  const lo = track.estMinHours;
  const hi = track.estMaxHours ?? lo;
  const label = estimateLabel(track);
  const hours = minutes / 60;
  if (hi == null || hi <= 0) {
    return (
      <div className="hoursbar">
        <div className="hoursbar-text">
          <span>{formatHours(minutes)}</span>
          <span className="muted">no estimate</span>
        </div>
      </div>
    );
  }
  const pct = Math.min(100, (hours / hi) * 100);
  const loPct = lo != null && lo < hi ? (lo / hi) * 100 : null;
  return (
    <div className="hoursbar">
      <div className="hoursbar-text">
        <span>{formatHours(minutes)}</span>
        <span className="muted">of {label}</span>
      </div>
      <div
        className="bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={hi}
        aria-valuenow={Math.round(hours * 10) / 10}
        aria-label={`${formatHours(minutes)} of ${label}`}
      >
        <div className="bar-fill" style={{ width: `${pct}%` }} />
        {loPct != null && <div className="bar-tick" style={{ left: `${loPct}%` }} title={`${lo} h`} />}
      </div>
    </div>
  );
}

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="bar bar-lg" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
      <div className={`bar-fill ${value >= max ? 'bar-fill-done' : ''}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn btn-sm"
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
    >
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Text that turns into an input when tapped. Saves on Enter or blur, Escape cancels. */
export function InlineText({
  value,
  onSave,
  className,
  placeholder,
}: {
  value: string;
  onSave: (v: string) => void;
  className?: string;
  placeholder?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (!editing)
    return (
      <button
        type="button"
        className={`inline-text ${className ?? ''}`}
        onClick={() => {
          setDraft(value);
          setEditing(true);
        }}
      >
        {value || <span className="muted">{placeholder}</span>}
      </button>
    );
  const commit = () => {
    setEditing(false);
    const v = draft.trim();
    if (v && v !== value) onSave(v);
  };
  return (
    <input
      className={`input inline-input ${className ?? ''}`}
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        if (e.key === 'Escape') setEditing(false);
      }}
    />
  );
}
