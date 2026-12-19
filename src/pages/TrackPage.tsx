import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useStore } from '../store';
import { useToast } from '../toast';
import { HoursBar, InlineText, Section, TrackBadges } from '../components/ui';
import { formatDay, formatShort, todayISO } from '../lib/dates';
import { formatMinutes } from '../lib/stats';
import { newId } from '../lib/normalize';
import type { AiPolicy, Milestone, Resource, Track, TrackKind } from '../types';

export function TrackPage() {
  const { id } = useParams();
  const { trackById, sessions, updateTrack, updateTrackWith, deleteTrack } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const track = id ? trackById.get(id) : undefined;
  const trackSessions = useMemo(() => sessions.filter((s) => s.trackId === id), [sessions, id]);

  if (!track)
    return (
      <div className="stack">
        <p className="muted">Track not found.</p>
        <Link to="/tracks" className="link">
          All tracks
        </Link>
      </div>
    );

  const patch = (p: Partial<Omit<Track, 'id'>>) => updateTrack(track.id, p);
  const minutes = trackSessions.reduce((a, s) => a + s.minutes, 0);

  return (
    <div className="stack">
      <Link to="/tracks" className="link small">
        ← Tracks
      </Link>
      <Details track={track} onSave={patch} />

      {track.kind === 'study' && (
        <section className="card">
          <HoursBar minutes={minutes} track={track} />
          <div className="row-between mt-8 small">
            <Link to={`/history?track=${track.id}`} className="link">
              {trackSessions.length} session{trackSessions.length === 1 ? '' : 's'}
            </Link>
            <Link to={`/log?track=${track.id}`} className="btn btn-primary btn-sm">
              Log session
            </Link>
          </div>
        </section>
      )}

      <Milestones track={track} onChange={(fn) => updateTrackWith(track.id, (t) => ({ milestones: fn(t.milestones) }))} />
      <Resources track={track} onChange={(fn) => updateTrackWith(track.id, (t) => ({ resources: fn(t.resources) }))} />
      <Notes key={track.id} value={track.notes} onSave={(notes) => patch({ notes })} />

      {trackSessions.length > 0 && (
        <Section title="Recent sessions">
          <ul className="session-list">
            {trackSessions.slice(0, 5).map((s) => (
              <li key={s.id}>
                <Link to={`/history/${s.id}`} className="session-row">
                  <span className="session-date">{formatDay(s.date)}</span>
                  <span className="session-track">{s.notes ? <span className="session-notes">{s.notes}</span> : <span className="muted">—</span>}</span>
                  <span className="session-min">{formatMinutes(s.minutes)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <button
        className="btn btn-danger btn-block"
        onClick={() => {
          const n = trackSessions.length;
          const msg = n
            ? `Delete "${track.name}" and its ${n} logged session${n === 1 ? '' : 's'}? This cannot be undone. Export a backup first if unsure.`
            : `Delete "${track.name}"? This cannot be undone.`;
          if (!confirm(msg)) return;
          deleteTrack(track.id);
          toast('Track deleted');
          navigate('/tracks');
        }}
      >
        Delete track
      </button>
    </div>
  );
}

function Details({ track, onSave }: { track: Track; onSave: (p: Partial<Omit<Track, 'id'>>) => void }) {
  const [editing, setEditing] = useState(false);
  const [d, setD] = useState(track);

  if (!editing)
    return (
      <section className="card">
        <div className="row-between">
          <h1 className="page-title">{track.name}</h1>
          <button
            className="btn btn-sm"
            onClick={() => {
              setD(track);
              setEditing(true);
            }}
          >
            Edit
          </button>
        </div>
        <div className="badges mt-4">
          <TrackBadges track={track} />
        </div>
        {track.description && <p className="muted">{track.description}</p>}
      </section>
    );

  const numOrNull = (v: string) => (v.trim() === '' || !Number.isFinite(Number(v)) ? null : Math.max(0, Number(v)));

  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        let { estMinHours: lo, estMaxHours: hi } = d;
        if (lo != null && hi != null && lo > hi) [lo, hi] = [hi, lo];
        onSave({
          name: d.name.trim() || track.name,
          description: d.description.trim(),
          kind: d.kind,
          aiPolicy: d.aiPolicy,
          optional: d.optional,
          estMinHours: lo,
          estMaxHours: hi,
        });
        setEditing(false);
      }}
    >
      <label className="field">
        <span className="label">Name</span>
        <input className="input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
      </label>
      <label className="field">
        <span className="label">Description</span>
        <textarea className="input" rows={2} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
      </label>
      <div className="grid-2">
        <label className="field">
          <span className="label">Estimate min (h)</span>
          <input
            className="input"
            inputMode="decimal"
            value={d.estMinHours ?? ''}
            onChange={(e) => setD({ ...d, estMinHours: numOrNull(e.target.value) })}
          />
        </label>
        <label className="field">
          <span className="label">Estimate max (h)</span>
          <input
            className="input"
            inputMode="decimal"
            value={d.estMaxHours ?? ''}
            onChange={(e) => setD({ ...d, estMaxHours: numOrNull(e.target.value) })}
          />
        </label>
      </div>
      <div className="grid-2">
        <label className="field">
          <span className="label">AI policy</span>
          <select className="input" value={d.aiPolicy} onChange={(e) => setD({ ...d, aiPolicy: e.target.value as AiPolicy })}>
            <option value="none">No badge</option>
            <option value="no-ai">No AI (by hand)</option>
            <option value="ai-allowed">AI allowed</option>
          </select>
        </label>
        <label className="field">
          <span className="label">Type</span>
          <select className="input" value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value as TrackKind })}>
            <option value="study">Logs hours</option>
            <option value="checklist">Checklist only</option>
          </select>
        </label>
      </div>
      <label className="check">
        <input type="checkbox" checked={d.optional} onChange={(e) => setD({ ...d, optional: e.target.checked })} />
        Optional track
      </label>
      <div className="row gap-8">
        <button className="btn btn-primary" type="submit">
          Save
        </button>
        <button className="btn" type="button" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

type ListUpdate<T> = (fn: (list: T[]) => T[]) => void;

function Milestones({ track, onChange }: { track: Track; onChange: ListUpdate<Milestone> }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const list = track.milestones;
  const done = list.filter((m) => m.done).length;

  const set = (id: string, p: Partial<Milestone>) => onChange((l) => l.map((m) => (m.id === id ? { ...m, ...p } : m)));
  const move = (id: string, dir: -1 | 1) =>
    onChange((l) => {
      const i = l.findIndex((m) => m.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= l.length) return l;
      const next = [...l];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <Section
      title={`Milestones ${list.length ? `· ${done}/${list.length}` : ''}`}
      action={
        list.length > 0 && (
          <button className="btn btn-sm" onClick={() => setEditing(!editing)}>
            {editing ? 'Done' : 'Edit list'}
          </button>
        )
      }
    >
      <ul className="checklist">
        {list.map((m, i) => (
          <li key={m.id} className={m.done ? 'is-done' : ''}>
            <input
              type="checkbox"
              aria-label={`Mark "${m.title}" ${m.done ? 'not done' : 'done'}`}
              checked={m.done}
              onChange={(e) => set(m.id, { done: e.target.checked, doneAt: e.target.checked ? todayISO() : null })}
            />
            <div className="grow">
              <InlineText value={m.title} onSave={(v) => set(m.id, { title: v })} />
              {m.done && m.doneAt && <div className="tiny muted">Done {formatShort(m.doneAt)}</div>}
            </div>
            {editing && (
              <div className="reorder">
                <button className="btn btn-icon" aria-label="Move up" disabled={i === 0} onClick={() => move(m.id, -1)}>
                  ↑
                </button>
                <button className="btn btn-icon" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(m.id, 1)}>
                  ↓
                </button>
                <button
                  className="btn btn-icon btn-danger-text"
                  aria-label={`Remove "${m.title}"`}
                  onClick={() => confirm(`Remove "${m.title}"?`) && onChange((l) => l.filter((x) => x.id !== m.id))}
                >
                  ✕
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <form
        className="row gap-8 mt-8"
        onSubmit={(e) => {
          e.preventDefault();
          const t = title.trim();
          if (!t) return;
          onChange((l) => [...l, { id: newId(), title: t, done: false, doneAt: null }]);
          setTitle('');
        }}
      >
        <input className="input grow" placeholder="Add a milestone" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="btn" type="submit" disabled={!title.trim()}>
          Add
        </button>
      </form>
    </Section>
  );
}

const normalizeUrl = (u: string) => (/^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`);
const safeHref = (u: string) => (/^https?:\/\//i.test(u) ? u : undefined);

function Resources({ track, onChange }: { track: Track; onChange: ListUpdate<Resource> }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ title: '', url: '' });
  const [adding, setAdding] = useState(false);
  const list = track.resources;

  const start = (r: Resource | null) => {
    setDraft(r ? { title: r.title, url: r.url } : { title: '', url: '' });
    setEditingId(r?.id ?? null);
    setAdding(!r);
  };
  const close = () => {
    setEditingId(null);
    setAdding(false);
  };
  const save = () => {
    const url = draft.url.trim();
    if (!url) return;
    const r = { title: draft.title.trim() || url, url: normalizeUrl(url) };
    if (adding) onChange((l) => [...l, { id: newId(), ...r }]);
    else onChange((l) => l.map((x) => (x.id === editingId ? { ...x, ...r } : x)));
    close();
  };

  const form = (
    <form
      className="stack resource-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <input className="input" placeholder="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
      <input
        className="input"
        placeholder="https://…"
        inputMode="url"
        autoCapitalize="off"
        value={draft.url}
        onChange={(e) => setDraft({ ...draft, url: e.target.value })}
      />
      <div className="row gap-8">
        <button className="btn btn-primary btn-sm" type="submit" disabled={!draft.url.trim()}>
          Save
        </button>
        <button className="btn btn-sm" type="button" onClick={close}>
          Cancel
        </button>
        {!adding && (
          <button
            className="btn btn-sm btn-danger-text push-right"
            type="button"
            onClick={() => {
              onChange((l) => l.filter((x) => x.id !== editingId));
              close();
            }}
          >
            Remove
          </button>
        )}
      </div>
    </form>
  );

  return (
    <Section
      title="Resources"
      action={
        !adding && (
          <button className="btn btn-sm" onClick={() => start(null)}>
            Add
          </button>
        )
      }
    >
      {list.length === 0 && !adding && <p className="muted small">No links yet.</p>}
      <ul className="resource-list">
        {list.map((r) =>
          editingId === r.id ? (
            <li key={r.id}>{form}</li>
          ) : (
            <li key={r.id} className="row gap-8">
              <a className="resource grow" href={safeHref(r.url)} target="_blank" rel="noreferrer noopener">
                <span>{r.title}</span>
                <span className="tiny muted url">{r.url.replace(/^https?:\/\//, '')}</span>
              </a>
              <button className="btn btn-sm" onClick={() => start(r)}>
                Edit
              </button>
            </li>
          ),
        )}
        {adding && <li>{form}</li>}
      </ul>
    </Section>
  );
}

function Notes({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [text, setText] = useState(value);
  const dirty = text !== value;
  return (
    <Section title="Notes" action={<span className="tiny muted">{dirty ? 'Unsaved' : 'Saved'}</span>}>
      <textarea
        className="input notes"
        rows={5}
        value={text}
        placeholder="Anything worth remembering about this track"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => dirty && onSave(text)}
      />
    </Section>
  );
}
