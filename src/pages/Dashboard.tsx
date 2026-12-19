import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useStore } from '../store';
import { addDays, daysBetween, formatDay, formatLong, phaseStatus, todayISO, weekKey, type PhaseStatus } from '../lib/dates';
import { formatHours, formatMinutes, minutesByTrack, minutesInWeek, nextMilestone, weeklySeries } from '../lib/stats';
import { HoursBar, Meter, Section, TrackBadges } from '../components/ui';
import { WeeklyChart } from '../components/WeeklyChart';
import type { Track } from '../types';

const RANGES = [
  { label: '12 wk', weeks: 12 },
  { label: '26 wk', weeks: 26 },
  { label: '1 yr', weeks: 52 },
];

export function Dashboard() {
  const { tracks, sessions, settings, trackById } = useStore();
  const today = todayISO();
  const status = phaseStatus(settings.phases, today);
  const [range, setRange] = useState(12);

  const week = weekKey(today);
  const weekMin = minutesInWeek(sessions, week);
  const target = settings.weeklyTargetHours;
  const daysLeft = 7 - daysBetween(week, today); // including today
  const byTrack = useMemo(() => minutesByTrack(sessions), [sessions]);
  const series = useMemo(() => weeklySeries(sessions, today, range), [sessions, today, range]);
  const totalMin = sessions.reduce((a, s) => a + s.minutes, 0);

  // Current phase's focus tracks first, then the rest in their saved order.
  const focus = status.kind === 'in' ? new Set(status.phase.trackIds) : new Set<string>();
  const ordered = [...tracks].sort((a, b) => Number(focus.has(b.id)) - Number(focus.has(a.id)) || a.order - b.order);

  return (
    <div className="stack">
      <PhaseCard status={status} trackById={trackById} />

      <section className="card">
        <div className="card-head">
          <h2>This week</h2>
          <span className="muted small">
            {formatDay(week)} – {formatDay(addDays(week, 6))}
          </span>
        </div>
        <div className="big-number">
          {formatHours(weekMin)} <span className="muted">/ {target} h</span>
        </div>
        <Meter value={weekMin / 60} max={target} label={`This week: ${formatHours(weekMin)} of ${target} h`} />
        <div className="row-between small muted mt-8">
          <span>
            {weekMin / 60 >= target
              ? 'Target reached'
              : `${formatHours(Math.max(0, target * 60 - weekMin))} to go, ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
          </span>
          <Link to="/log" className="btn btn-primary btn-sm">
            Log session
          </Link>
        </div>
      </section>

      <Section
        title="Weekly hours"
        action={
          <div className="seg" role="group" aria-label="Chart range">
            {RANGES.map((r) => (
              <button key={r.weeks} className={`seg-btn ${range === r.weeks ? 'active' : ''}`} onClick={() => setRange(r.weeks)}>
                {r.label}
              </button>
            ))}
          </div>
        }
      >
        <WeeklyChart data={series} targetHours={target} />
        <div className="row-between small muted">
          <span>Total logged: {formatHours(totalMin)}</span>
          <details className="table-toggle">
            <summary>Table</summary>
            <table className="mini-table">
              <thead>
                <tr>
                  <th>Week of</th>
                  <th>Hours</th>
                </tr>
              </thead>
              <tbody>
                {[...series].reverse().map((p) => (
                  <tr key={p.week}>
                    <td>{formatLong(p.week)}</td>
                    <td>{(p.minutes / 60).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>
      </Section>

      <Section title="Tracks" action={<Link to="/tracks" className="link small">Manage</Link>}>
        <ul className="track-list">
          {ordered.map((t) => (
            <TrackRow key={t.id} track={t} minutes={byTrack.get(t.id) ?? 0} inFocus={focus.has(t.id)} />
          ))}
        </ul>
      </Section>

      {sessions.length > 0 && (
        <Section title="Recent" action={<Link to="/history" className="link small">All sessions</Link>}>
          <ul className="session-list">
            {sessions.slice(0, 4).map((s) => (
              <li key={s.id}>
                <Link to={`/history/${s.id}`} className="session-row">
                  <span className="session-date">{formatDay(s.date)}</span>
                  <span className="session-track">{trackById.get(s.trackId)?.name ?? 'Deleted track'}</span>
                  <span className="session-min">{formatMinutes(s.minutes)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

function PhaseCard({ status, trackById }: { status: PhaseStatus; trackById: Map<string, Track> }) {
  if (status.kind === 'none')
    return (
      <section className="card">
        <p className="muted">No phases set. Add them in Settings.</p>
      </section>
    );
  if (status.kind === 'in') {
    const { phase, next, daysLeft } = status;
    return (
      <section className="card phase">
        <div className="eyebrow">Current phase</div>
        <h1 className="phase-name">{phase.name}</h1>
        <div className="muted small">
          {formatLong(phase.start)} – {formatLong(phase.end)} · {daysLeft} day{daysLeft === 1 ? '' : 's'} left
        </div>
        {phase.focus && <p className="phase-focus">{phase.focus}</p>}
        {phase.trackIds.length > 0 && (
          <div className="chips">
            {phase.trackIds.map((id) => {
              const t = trackById.get(id);
              return t ? (
                <Link key={id} to={`/tracks/${id}`} className="chip">
                  {t.name}
                </Link>
              ) : null;
            })}
          </div>
        )}
        {next && (
          <div className="muted small mt-8">
            Next: {next.name}, from {formatLong(next.start)}
          </div>
        )}
      </section>
    );
  }
  const text =
    status.kind === 'before'
      ? `First phase, ${status.next.name}, starts in ${status.daysUntil} days.`
      : status.kind === 'between'
        ? `Between phases. ${status.next.name} starts in ${status.daysUntil} days.`
        : `All phases done. Last was ${status.prev.name}.`;
  return (
    <section className="card phase">
      <div className="eyebrow">Phase</div>
      <p>{text}</p>
    </section>
  );
}

function TrackRow({ track, minutes, inFocus }: { track: Track; minutes: number; inFocus: boolean }) {
  const next = nextMilestone(track);
  const done = track.milestones.filter((m) => m.done).length;
  return (
    <li>
      <Link to={`/tracks/${track.id}`} className={`track-row ${inFocus ? 'in-focus' : ''}`}>
        <div className="row-between">
          <span className="track-name">
            {track.name}
            {inFocus && <span className="focus-tag">focus</span>}
          </span>
          <span className="badges">
            <TrackBadges track={track} />
          </span>
        </div>
        {track.kind === 'study' && <HoursBar minutes={minutes} track={track} />}
        <div className="small next-ms">
          <span className="muted">
            {done}/{track.milestones.length}
          </span>{' '}
          {next ? (
            <>
              <span className="muted">Next:</span> {next.title}
            </>
          ) : track.milestones.length ? (
            <span className="muted">All milestones done</span>
          ) : (
            <span className="muted">No milestones</span>
          )}
        </div>
      </Link>
    </li>
  );
}
