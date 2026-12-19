import type { Session, Track } from '../types';
import { addDays, weekKey } from './dates';

export function minutesByTrack(sessions: Session[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of sessions) m.set(s.trackId, (m.get(s.trackId) ?? 0) + s.minutes);
  return m;
}

export function minutesInWeek(sessions: Session[], week: string): number {
  let total = 0;
  for (const s of sessions) if (weekKey(s.date) === week) total += s.minutes;
  return total;
}

export interface WeekPoint {
  week: string; // Monday, YYYY-MM-DD
  minutes: number;
}

/** `count` consecutive weeks ending with the week that contains `endDate`, oldest first. */
export function weeklySeries(sessions: Session[], endDate: string, count: number): WeekPoint[] {
  const byWeek = new Map<string, number>();
  for (const s of sessions) {
    const k = weekKey(s.date);
    byWeek.set(k, (byWeek.get(k) ?? 0) + s.minutes);
  }
  const last = weekKey(endDate);
  const out: WeekPoint[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const week = addDays(last, -7 * i);
    out.push({ week, minutes: byWeek.get(week) ?? 0 });
  }
  return out;
}

/** "2.5 h", "12 h", "0 h". */
export function formatHours(minutes: number): string {
  const h = Math.round((minutes / 60) * 10) / 10;
  return `${Number.isInteger(h) ? h : h.toFixed(1)} h`;
}

/** "45 min" under an hour, otherwise "1 h 30 min". */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function estimateLabel(t: Pick<Track, 'estMinHours' | 'estMaxHours'>): string | null {
  const { estMinHours: lo, estMaxHours: hi } = t;
  if (lo == null && hi == null) return null;
  if (lo != null && hi != null && lo !== hi) return `${lo}–${hi} h`;
  return `${hi ?? lo} h`;
}

export function nextMilestone(t: Track) {
  return t.milestones.find((m) => !m.done) ?? null;
}
