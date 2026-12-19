export type AiPolicy = 'none' | 'no-ai' | 'ai-allowed';

/** 'study' tracks take logged hours; 'checklist' tracks are milestones only. */
export type TrackKind = 'study' | 'checklist';

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
  doneAt: string | null; // YYYY-MM-DD
}

export interface Resource {
  id: string;
  title: string;
  url: string;
}

export interface Track {
  id: string;
  name: string;
  description: string;
  kind: TrackKind;
  estMinHours: number | null;
  estMaxHours: number | null;
  aiPolicy: AiPolicy;
  optional: boolean;
  resources: Resource[];
  milestones: Milestone[];
  notes: string;
  order: number;
}

export interface Session {
  id: string;
  date: string; // YYYY-MM-DD, local
  trackId: string;
  minutes: number;
  notes: string;
  milestoneId: string | null;
  createdAt: number;
}

export interface Phase {
  id: string;
  name: string;
  start: string; // YYYY-MM-DD inclusive
  end: string; // YYYY-MM-DD inclusive
  focus: string;
  trackIds: string[];
}

export interface Settings {
  weeklyTargetHours: number;
  phases: Phase[];
}

export interface ExportData {
  app: 'learning-tracker';
  version: 1;
  exportedAt: string;
  settings: Settings;
  tracks: Track[];
  sessions: Session[];
}
