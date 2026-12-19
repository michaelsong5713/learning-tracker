import type { Phase } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

export function addDays(iso: string, n: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** Whole days from a to b (b - a). DST-safe because both are local midnights rounded. */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / 86_400_000);
}

/** Monday of the week containing iso, as YYYY-MM-DD. */
export function weekKey(iso: string): string {
  const d = parseISODate(iso);
  const offset = (d.getDay() + 6) % 7; // Mon=0 … Sun=6
  d.setDate(d.getDate() - offset);
  return toISODate(d);
}

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  parseISODate(iso).toLocaleDateString('en-US', opts);

export const formatDay = (iso: string) => fmt(iso, { weekday: 'short', month: 'short', day: 'numeric' });
export const formatShort = (iso: string) => fmt(iso, { month: 'short', day: 'numeric' });
export const formatLong = (iso: string) => fmt(iso, { month: 'short', day: 'numeric', year: 'numeric' });

export type PhaseStatus =
  | { kind: 'in'; phase: Phase; next: Phase | null; daysLeft: number }
  | { kind: 'between'; prev: Phase; next: Phase; daysUntil: number }
  | { kind: 'before'; next: Phase; daysUntil: number }
  | { kind: 'after'; prev: Phase }
  | { kind: 'none' };

export function phaseStatus(phases: Phase[], today: string): PhaseStatus {
  const sorted = [...phases].sort((a, b) => a.start.localeCompare(b.start));
  if (sorted.length === 0) return { kind: 'none' };
  const idx = sorted.findIndex((p) => p.start <= today && today <= p.end);
  if (idx >= 0) {
    const phase = sorted[idx];
    return { kind: 'in', phase, next: sorted[idx + 1] ?? null, daysLeft: daysBetween(today, phase.end) };
  }
  const nextIdx = sorted.findIndex((p) => p.start > today);
  if (nextIdx === 0) return { kind: 'before', next: sorted[0], daysUntil: daysBetween(today, sorted[0].start) };
  if (nextIdx === -1) return { kind: 'after', prev: sorted[sorted.length - 1] };
  const next = sorted[nextIdx];
  return { kind: 'between', prev: sorted[nextIdx - 1], next, daysUntil: daysBetween(today, next.start) };
}
