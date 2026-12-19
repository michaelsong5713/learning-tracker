import type { AiPolicy, ExportData, Milestone, Phase, Resource, Session, Settings, Track, TrackKind } from '../types';
import { DEFAULT_SETTINGS } from '../seed';

// Firestore documents and imported JSON are untrusted shapes: fill gaps with
// defaults so the UI never sees undefined fields.

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const rid = () => Math.random().toString(36).slice(2, 10);

export const newId = rid;

function milestone(v: unknown): Milestone | null {
  if (!isObj(v)) return null;
  const doneAt = str(v.doneAt);
  return { id: str(v.id) || rid(), title: str(v.title), done: v.done === true, doneAt: ISO.test(doneAt) ? doneAt : null };
}

function resource(v: unknown): Resource | null {
  if (!isObj(v)) return null;
  return { id: str(v.id) || rid(), title: str(v.title), url: str(v.url) };
}

export function normalizeTrack(id: string, v: unknown): Track {
  const o = isObj(v) ? v : {};
  const ai = str(o.aiPolicy);
  const kind = str(o.kind);
  return {
    id,
    name: str(o.name, 'Untitled track'),
    description: str(o.description),
    kind: (kind === 'checklist' ? 'checklist' : 'study') as TrackKind,
    estMinHours: num(o.estMinHours),
    estMaxHours: num(o.estMaxHours),
    aiPolicy: (ai === 'no-ai' || ai === 'ai-allowed' ? ai : 'none') as AiPolicy,
    optional: o.optional === true,
    resources: arr(o.resources).map(resource).filter((x): x is Resource => x !== null),
    milestones: arr(o.milestones).map(milestone).filter((x): x is Milestone => x !== null),
    notes: str(o.notes),
    order: num(o.order) ?? 999,
  };
}

export function normalizeSession(id: string, v: unknown): Session | null {
  if (!isObj(v)) return null;
  const date = str(v.date);
  const minutes = num(v.minutes);
  const trackId = str(v.trackId);
  if (!ISO.test(date) || minutes == null || minutes <= 0 || !trackId) return null;
  const milestoneId = str(v.milestoneId);
  return {
    id,
    date,
    trackId,
    minutes: Math.round(minutes),
    notes: str(v.notes),
    milestoneId: milestoneId || null,
    createdAt: num(v.createdAt) ?? 0,
  };
}

function phase(v: unknown): Phase | null {
  if (!isObj(v)) return null;
  const start = str(v.start);
  const end = str(v.end);
  if (!ISO.test(start) || !ISO.test(end)) return null;
  return {
    id: str(v.id) || rid(),
    name: str(v.name, 'Phase'),
    start,
    end,
    focus: str(v.focus),
    trackIds: arr(v.trackIds).filter((x): x is string => typeof x === 'string'),
  };
}

export function normalizeSettings(v: unknown): Settings {
  if (!isObj(v)) return DEFAULT_SETTINGS;
  const target = num(v.weeklyTargetHours);
  return {
    weeklyTargetHours: target != null && target > 0 ? target : DEFAULT_SETTINGS.weeklyTargetHours,
    phases: Array.isArray(v.phases)
      ? v.phases.map(phase).filter((x): x is Phase => x !== null)
      : DEFAULT_SETTINGS.phases,
  };
}

/** Parse a backup file. Throws with a readable message if it is not one. */
export function parseExport(text: string): ExportData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Not valid JSON.');
  }
  if (!isObj(raw) || raw.app !== 'learning-tracker' || !Array.isArray(raw.tracks) || !Array.isArray(raw.sessions)) {
    throw new Error('Not a learning-tracker backup file.');
  }
  const tracks = raw.tracks.filter(isObj).map((t) => normalizeTrack(str(t.id) || rid(), t));
  const sessions = raw.sessions
    .filter(isObj)
    .map((s) => normalizeSession(str(s.id) || rid(), s))
    .filter((s): s is Session => s !== null);
  return {
    app: 'learning-tracker',
    version: 1,
    exportedAt: str(raw.exportedAt),
    settings: normalizeSettings(raw.settings),
    tracks,
    sessions,
  };
}
