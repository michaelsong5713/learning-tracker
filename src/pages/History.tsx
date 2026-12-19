import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useStore } from '../store';
import { addDays, formatDay, formatShort, weekKey } from '../lib/dates';
import { formatHours, formatMinutes } from '../lib/stats';
import type { Session } from '../types';

export function History() {
  const { sessions, tracks, trackById } = useStore();
  const [params, setParams] = useSearchParams();
  const filter = params.get('track') ?? '';

  const groups = useMemo(() => {
    const list = filter ? sessions.filter((s) => s.trackId === filter) : sessions;
    const out: { week: string; minutes: number; items: Session[] }[] = [];
    for (const s of list) {
      const w = weekKey(s.date);
      let g = out[out.length - 1];
      if (!g || g.week !== w) out.push((g = { week: w, minutes: 0, items: [] }));
      g.items.push(s);
      g.minutes += s.minutes;
    }
    return out;
  }, [sessions, filter]);

  const total = groups.reduce((a, g) => a + g.minutes, 0);
  const count = groups.reduce((a, g) => a + g.items.length, 0);

  return (
    <div className="stack">
      <div className="row-between">
        <h1 className="page-title">History</h1>
        <span className="muted small">
          {count} session{count === 1 ? '' : 's'} · {formatHours(total)}
        </span>
      </div>
      <select
        className="input"
        aria-label="Filter by track"
        value={filter}
        onChange={(e) => setParams(e.target.value ? { track: e.target.value } : {}, { replace: true })}
      >
        <option value="">All tracks</option>
        {tracks
          .filter((t) => t.kind === 'study')
          .map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
      </select>

      {groups.length === 0 && (
        <div className="card">
          <p className="muted">No sessions yet.</p>
          <Link to="/log" className="btn btn-primary btn-sm">
            Log one
          </Link>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.week} className="card card-tight">
          <div className="card-head">
            <h2>
              {formatShort(g.week)} – {formatShort(addDays(g.week, 6))}
            </h2>
            <span className="muted small">{formatHours(g.minutes)}</span>
          </div>
          <ul className="session-list">
            {g.items.map((s) => {
              const t = trackById.get(s.trackId);
              const ms = s.milestoneId ? t?.milestones.find((m) => m.id === s.milestoneId) : null;
              return (
                <li key={s.id}>
                  <Link to={`/history/${s.id}`} className="session-row">
                    <span className="session-date">{formatDay(s.date)}</span>
                    <span className="session-track">
                      {t?.name ?? 'Deleted track'}
                      {s.notes && <span className="session-notes">{s.notes}</span>}
                      {ms && <span className="session-ms">Completed: {ms.title}</span>}
                    </span>
                    <span className="session-min">{formatMinutes(s.minutes)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
