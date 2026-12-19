import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, phaseStatus, weekKey } from './dates';
import { estimateLabel, formatHours, minutesInWeek, weeklySeries } from './stats';
import { parseExport } from './normalize';
import { DEFAULT_SETTINGS, SEED_TRACKS } from '../seed';
import type { Session } from '../types';

const s = (date: string, minutes: number, trackId = 'c-memory'): Session => ({
  id: date + minutes,
  date,
  trackId,
  minutes,
  notes: '',
  milestoneId: null,
  createdAt: 0,
});

describe('dates', () => {
  it('weeks start on Monday', () => {
    expect(weekKey('2026-12-18')).toBe('2026-12-14'); // Fri → Mon
    expect(weekKey('2026-12-14')).toBe('2026-12-14'); // Mon
    expect(weekKey('2026-12-20')).toBe('2026-12-14'); // Sun
    expect(weekKey('2027-01-01')).toBe('2026-12-28'); // across a year
  });
  it('adds days across month and DST boundaries', () => {
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2027-03-13', 2)).toBe('2027-03-15');
    expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2);
  });
});

describe('phases', () => {
  const phases = DEFAULT_SETTINGS.phases;
  it('finds the phase for today (Dec 18 2026)', () => {
    const st = phaseStatus(phases, '2026-12-18');
    expect(st.kind).toBe('in');
    if (st.kind === 'in') {
      expect(st.phase.id).toBe('p1');
      expect(st.next?.id).toBe('p2');
    }
  });
  it('handles inclusive boundaries and the outside', () => {
    expect(phaseStatus(phases, '2027-02-14')).toMatchObject({ kind: 'in', phase: { id: 'p1' } });
    expect(phaseStatus(phases, '2027-02-15')).toMatchObject({ kind: 'in', phase: { id: 'p2' } });
    expect(phaseStatus(phases, '2027-08-31')).toMatchObject({ kind: 'in', phase: { id: 'p4' } });
    expect(phaseStatus(phases, '2027-09-01').kind).toBe('after');
    expect(phaseStatus(phases, '2026-11-01')).toMatchObject({ kind: 'before', daysUntil: 30 });
    expect(phaseStatus([], '2026-12-18').kind).toBe('none');
  });
  it('reports gaps between phases', () => {
    const gap = [phases[0], { ...phases[1], start: '2027-02-20' }];
    expect(phaseStatus(gap, '2027-02-16')).toMatchObject({ kind: 'between', daysUntil: 4 });
  });
});

describe('stats', () => {
  const list = [s('2026-12-14', 60), s('2026-12-20', 30), s('2026-12-21', 45), s('2026-11-30', 90)];
  it('sums a week', () => {
    expect(minutesInWeek(list, '2026-12-14')).toBe(90);
  });
  it('builds a contiguous weekly series ending this week', () => {
    const series = weeklySeries(list, '2026-12-22', 4);
    expect(series.map((p) => p.week)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21']);
    expect(series.map((p) => p.minutes)).toEqual([90, 0, 90, 45]);
  });
  it('formats hours and estimates', () => {
    expect(formatHours(90)).toBe('1.5 h');
    expect(formatHours(120)).toBe('2 h');
    expect(estimateLabel({ estMinHours: 20, estMaxHours: 30 })).toBe('20–30 h');
    expect(estimateLabel({ estMinHours: null, estMaxHours: null })).toBeNull();
  });
});

describe('seed', () => {
  it('has the eight tracks with unique ids and milestone ids', () => {
    expect(SEED_TRACKS.map((t) => t.id)).toEqual([
      'admin',
      'math-placement',
      'c-memory',
      'pico',
      'nand2tetris',
      'leetcode',
      'ship',
      'competition-math',
    ]);
    const msIds = SEED_TRACKS.flatMap((t) => t.milestones.map((m) => m.id));
    expect(new Set(msIds).size).toBe(msIds.length);
    expect(SEED_TRACKS.filter((t) => t.aiPolicy === 'no-ai').map((t) => t.id)).toEqual(['c-memory', 'pico', 'nand2tetris']);
    expect(SEED_TRACKS.find((t) => t.id === 'ship')?.aiPolicy).toBe('ai-allowed');
    expect(SEED_TRACKS.find((t) => t.id === 'admin')?.kind).toBe('checklist');
  });
  it('phase focus tracks all exist', () => {
    const ids = new Set(SEED_TRACKS.map((t) => t.id));
    for (const p of DEFAULT_SETTINGS.phases) for (const id of p.trackIds) expect(ids.has(id)).toBe(true);
  });
});

describe('import', () => {
  it('round-trips an export and drops bad sessions', () => {
    const json = JSON.stringify({
      app: 'learning-tracker',
      version: 1,
      exportedAt: '2026-12-18T00:00:00Z',
      settings: DEFAULT_SETTINGS,
      tracks: SEED_TRACKS,
      sessions: [s('2026-12-18', 45), { id: 'bad', date: 'nope', minutes: 5, trackId: 'x' }],
    });
    const data = parseExport(json);
    expect(data.tracks).toHaveLength(8);
    expect(data.sessions).toHaveLength(1);
    expect(data.settings.weeklyTargetHours).toBe(5);
  });
  it('rejects other files', () => {
    expect(() => parseExport('{"foo":1}')).toThrow(/Not a learning-tracker backup/);
    expect(() => parseExport('not json')).toThrow(/Not valid JSON/);
  });
});
