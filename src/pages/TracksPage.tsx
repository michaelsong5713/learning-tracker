import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useStore } from '../store';
import { minutesByTrack, formatHours, estimateLabel } from '../lib/stats';
import { TrackBadges } from '../components/ui';

export function TracksPage() {
  const { tracks, sessions, addTrack, updateTrack } = useStore();
  const byTrack = useMemo(() => minutesByTrack(sessions), [sessions]);
  const [name, setName] = useState('');
  const [reorder, setReorder] = useState(false);
  const navigate = useNavigate();

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= tracks.length) return;
    const a = tracks[i];
    const b = tracks[j];
    // Re-number everything so ties from older data cannot stick.
    tracks.forEach((t, k) => {
      const order = t.id === a.id ? j : t.id === b.id ? i : k;
      if (order !== t.order) updateTrack(t.id, { order });
    });
  };

  return (
    <div className="stack">
      <div className="row-between">
        <h1 className="page-title">Tracks</h1>
        <button className="btn btn-sm" onClick={() => setReorder(!reorder)}>
          {reorder ? 'Done' : 'Reorder'}
        </button>
      </div>
      <ul className="card track-list">
        {tracks.map((t, i) => {
          const done = t.milestones.filter((m) => m.done).length;
          const est = estimateLabel(t);
          return (
            <li key={t.id} className="row gap-8">
              <Link to={`/tracks/${t.id}`} className="track-row grow">
                <div className="row-between">
                  <span className="track-name">{t.name}</span>
                  <span className="badges">
                    <TrackBadges track={t} />
                  </span>
                </div>
                <div className="small muted">
                  {t.kind === 'study' ? `${formatHours(byTrack.get(t.id) ?? 0)}${est ? ` of ${est}` : ''} · ` : ''}
                  {done}/{t.milestones.length} milestones
                </div>
              </Link>
              {reorder && (
                <div className="reorder">
                  <button className="btn btn-icon" aria-label={`Move ${t.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button
                    className="btn btn-icon"
                    aria-label={`Move ${t.name} down`}
                    disabled={i === tracks.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <form
        className="card row gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (!n) return;
          const id = addTrack(n);
          setName('');
          navigate(`/tracks/${id}`);
        }}
      >
        <input className="input grow" placeholder="New track name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn" type="submit" disabled={!name.trim()}>
          Add track
        </button>
      </form>
    </div>
  );
}
