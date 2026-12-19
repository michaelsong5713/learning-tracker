import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useStore, type NewSession } from '../store';
import { addDays, todayISO } from '../lib/dates';

const PRESETS = [15, 30, 45, 60, 90];

export function SessionForm({
  initial,
  submitLabel,
  onSubmit,
  footer,
}: {
  initial: NewSession;
  submitLabel: string;
  onSubmit: (s: NewSession) => void;
  footer?: ReactNode;
}) {
  const { tracks } = useStore();
  const studyTracks = tracks.filter((t) => t.kind === 'study' || t.id === initial.trackId);
  const [trackId, setTrackId] = useState(initial.trackId);
  const [minutes, setMinutes] = useState(initial.minutes ? String(initial.minutes) : '');
  const [date, setDate] = useState(initial.date);
  const [notes, setNotes] = useState(initial.notes);
  const [milestoneId, setMilestoneId] = useState(initial.milestoneId ?? '');
  const [showMore, setShowMore] = useState(Boolean(initial.notes || initial.milestoneId || initial.date !== todayISO()));
  const minutesRef = useRef<HTMLInputElement>(null);

  const track = tracks.find((t) => t.id === trackId);
  const milestoneOptions = track?.milestones.filter((m) => !m.done || m.id === initial.milestoneId) ?? [];
  const mins = Number.parseInt(minutes, 10);
  const valid = Boolean(track) && Number.isFinite(mins) && mins > 0 && mins <= 24 * 60 && /^\d{4}-\d{2}-\d{2}$/.test(date);
  const today = todayISO();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSubmit({ trackId, minutes: mins, date, notes: notes.trim(), milestoneId: milestoneId || null });
  };

  return (
    <form className="stack" onSubmit={submit}>
      <fieldset className="field">
        <legend className="label">Track</legend>
        <div className="track-picker">
          {studyTracks.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`pick ${trackId === t.id ? 'active' : ''}`}
              aria-pressed={trackId === t.id}
              onClick={() => {
                setTrackId(t.id);
                setMilestoneId('');
                minutesRef.current?.focus(); // opens the keypad on phones
              }}
            >
              {t.name}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label className="label" htmlFor="minutes">
          Minutes
        </label>
        <input
          id="minutes"
          ref={minutesRef}
          className="input input-big"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="done"
          autoComplete="off"
          placeholder="0"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value.replace(/\D/g, '').slice(0, 4))}
        />
        <div className="chips">
          {PRESETS.map((p) => (
            <button key={p} type="button" className={`chip ${mins === p ? 'active' : ''}`} onClick={() => setMinutes(String(p))}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {!showMore ? (
        <button type="button" className="link left" onClick={() => setShowMore(true)}>
          Date, notes, milestone
        </button>
      ) : (
        <>
          <div className="field">
            <label className="label" htmlFor="date">
              Date
            </label>
            <div className="row gap-8">
              <input id="date" className="input" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
              <button type="button" className={`chip ${date === today ? 'active' : ''}`} onClick={() => setDate(today)}>
                Today
              </button>
              <button
                type="button"
                className={`chip ${date === addDays(today, -1) ? 'active' : ''}`}
                onClick={() => setDate(addDays(today, -1))}
              >
                Yesterday
              </button>
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="notes">
              Notes <span className="muted">(optional)</span>
            </label>
            <textarea id="notes" className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="milestone">
              Milestone completed <span className="muted">(optional)</span>
            </label>
            <select id="milestone" className="input" value={milestoneId} onChange={(e) => setMilestoneId(e.target.value)} disabled={!track}>
              <option value="">None</option>
              {milestoneOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
        </>
      )}

      <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={!valid}>
        {submitLabel}
      </button>
      {footer}
    </form>
  );
}
