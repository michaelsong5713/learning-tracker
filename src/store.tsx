import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type FirestoreError,
  type WriteBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { DEFAULT_SETTINGS, SEED_TRACKS } from './seed';
import { newId, normalizeSession, normalizeSettings, normalizeTrack } from './lib/normalize';
import { todayISO } from './lib/dates';
import { useToast } from './toast';
import type { ExportData, Session, Settings, Track } from './types';

export type LoadState = 'loading' | 'ready' | 'denied' | 'error';
export type NewSession = Omit<Session, 'id' | 'createdAt'>;

interface StoreValue {
  state: LoadState;
  error: string | null;
  tracks: Track[];
  sessions: Session[]; // newest first
  settings: Settings;
  pending: boolean; // local writes not yet on the server
  trackById: Map<string, Track>;
  addSession(s: NewSession): void;
  updateSession(id: string, patch: Partial<NewSession>): void;
  deleteSession(id: string): void;
  addTrack(name: string): string;
  updateTrack(id: string, patch: Partial<Omit<Track, 'id'>>): void;
  /** Patch computed from the latest local copy, so rapid edits never build on stale data. */
  updateTrackWith(id: string, fn: (t: Track) => Partial<Omit<Track, 'id'>>): void;
  deleteTrack(id: string): void;
  updateSettings(patch: Partial<Settings>): void;
  replaceAll(data: ExportData): Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

const strip = <T extends { id: string }>(x: T): Omit<T, 'id'> => {
  const { id: _id, ...rest } = x;
  return rest;
};

export function StoreProvider({ uid, children }: { uid: string; children: ReactNode }) {
  const toast = useToast();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState({ tracks: false, sessions: false, settings: false });
  const [pendingParts, setPendingParts] = useState({ tracks: false, sessions: false, settings: false });
  const [failure, setFailure] = useState<{ state: 'denied' | 'error'; msg: string } | null>(null);

  const refs = useMemo(
    () => ({
      tracks: collection(db, 'users', uid, 'tracks'),
      sessions: collection(db, 'users', uid, 'sessions'),
      settings: doc(db, 'users', uid, 'meta', 'settings'),
    }),
    [uid],
  );

  // Latest tracks for write handlers that patch milestone arrays. Writes update
  // it immediately, before the local snapshot re-renders.
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  const applyLocal = (id: string, patch: Partial<Track>) => {
    const next = tracksRef.current.map((t) => (t.id === id ? { ...t, ...patch } : t));
    tracksRef.current = next;
    setTracks(next);
  };

  useEffect(() => {
    const fail = (e: FirestoreError) =>
      setFailure(e.code === 'permission-denied' ? { state: 'denied', msg: e.message } : { state: 'error', msg: e.message });
    const opts = { includeMetadataChanges: true };

    const unsubs = [
      onSnapshot(
        refs.tracks,
        opts,
        (snap) => {
          setTracks(snap.docs.map((d) => normalizeTrack(d.id, d.data())).sort((a, b) => a.order - b.order));
          setPendingParts((p) => ({ ...p, tracks: snap.metadata.hasPendingWrites }));
          setLoaded((l) => ({ ...l, tracks: true }));
        },
        fail,
      ),
      onSnapshot(
        refs.sessions,
        opts,
        (snap) => {
          const list = snap.docs
            .map((d) => normalizeSession(d.id, d.data()))
            .filter((s): s is Session => s !== null)
            .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
          setSessions(list);
          setPendingParts((p) => ({ ...p, sessions: snap.metadata.hasPendingWrites }));
          setLoaded((l) => ({ ...l, sessions: true }));
        },
        fail,
      ),
      onSnapshot(
        refs.settings,
        opts,
        (snap) => {
          setSettings(normalizeSettings(snap.data()));
          setPendingParts((p) => ({ ...p, settings: snap.metadata.hasPendingWrites }));
          setLoaded((l) => ({ ...l, settings: true }));
        },
        fail,
      ),
    ];

    // First sign-in: seed tracks + settings. Ask the server (not the cache) so a
    // new device that is offline never seeds over real data.
    let cancelled = false;
    getDocFromServer(refs.settings)
      .then(async (snap) => {
        if (cancelled || snap.exists()) return;
        const batch = writeBatch(db);
        batch.set(refs.settings, { ...DEFAULT_SETTINGS, seededAt: Date.now() });
        for (const t of SEED_TRACKS) batch.set(doc(refs.tracks, t.id), strip(t));
        await batch.commit();
      })
      .catch((e: FirestoreError) => {
        if (e.code === 'permission-denied') fail(e);
        // offline / unavailable: try again next load
      });

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [refs]);

  const value = useMemo<StoreValue>(() => {
    const report = (e: unknown) => toast(`Save failed: ${(e as Error).message}`, 'error');
    // Writes resolve only once the server confirms; offline they stay pending
    // (and are already visible locally), so never block the UI on them.
    const run = (p: Promise<unknown>) => void p.catch(report);

    const markMilestone = (batch: WriteBatch, trackId: string, milestoneId: string, date: string) => {
      const t = tracksRef.current.find((x) => x.id === trackId);
      if (!t) return;
      const milestones = t.milestones.map((m) => (m.id === milestoneId ? { ...m, done: true, doneAt: m.doneAt ?? date } : m));
      batch.update(doc(refs.tracks, trackId), { milestones });
      applyLocal(trackId, { milestones });
    };

    const trackById = new Map(tracks.map((t) => [t.id, t]));

    return {
      state: failure ? failure.state : loaded.tracks && loaded.sessions && loaded.settings ? 'ready' : 'loading',
      error: failure?.msg ?? null,
      tracks,
      sessions,
      settings,
      pending: pendingParts.tracks || pendingParts.sessions || pendingParts.settings,
      trackById,

      addSession(s) {
        const batch = writeBatch(db);
        batch.set(doc(refs.sessions), { ...s, createdAt: Date.now() });
        if (s.milestoneId) markMilestone(batch, s.trackId, s.milestoneId, s.date);
        run(batch.commit());
      },
      updateSession(id, patch) {
        const batch = writeBatch(db);
        batch.update(doc(refs.sessions, id), patch);
        const prev = sessions.find((x) => x.id === id);
        const trackId = patch.trackId ?? prev?.trackId;
        if (patch.milestoneId && trackId && patch.milestoneId !== prev?.milestoneId) {
          markMilestone(batch, trackId, patch.milestoneId, patch.date ?? prev?.date ?? todayISO());
        }
        run(batch.commit());
      },
      deleteSession(id) {
        run(deleteDoc(doc(refs.sessions, id)));
      },
      addTrack(name) {
        const id = newId();
        const order = tracks.reduce((m, t) => Math.max(m, t.order), -1) + 1;
        const t: Track = {
          id,
          name,
          description: '',
          kind: 'study',
          estMinHours: null,
          estMaxHours: null,
          aiPolicy: 'none',
          optional: false,
          resources: [],
          milestones: [],
          notes: '',
          order,
        };
        run(setDoc(doc(refs.tracks, id), strip(t)));
        return id;
      },
      updateTrack(id, patch) {
        applyLocal(id, patch);
        run(updateDoc(doc(refs.tracks, id), patch));
      },
      updateTrackWith(id, fn) {
        const t = tracksRef.current.find((x) => x.id === id);
        if (!t) return;
        const patch = fn(t);
        applyLocal(id, patch);
        run(updateDoc(doc(refs.tracks, id), patch));
      },
      deleteTrack(id) {
        const batch = writeBatch(db);
        batch.delete(doc(refs.tracks, id));
        for (const s of sessions) if (s.trackId === id) batch.delete(doc(refs.sessions, s.id));
        run(batch.commit());
      },
      updateSettings(patch) {
        run(setDoc(refs.settings, patch, { merge: true }));
      },
      async replaceAll(data) {
        const ops: ((b: WriteBatch) => void)[] = [];
        for (const s of sessions) ops.push((b) => b.delete(doc(refs.sessions, s.id)));
        for (const t of tracks) ops.push((b) => b.delete(doc(refs.tracks, t.id)));
        for (const t of data.tracks) ops.push((b) => b.set(doc(refs.tracks, t.id), strip(t)));
        for (const s of data.sessions) ops.push((b) => b.set(doc(refs.sessions, s.id), strip(s)));
        ops.push((b) => b.set(refs.settings, { ...data.settings, seededAt: Date.now() }));
        // Firestore caps a batch at 500 writes.
        for (let i = 0; i < ops.length; i += 400) {
          const b = writeBatch(db);
          ops.slice(i, i + 400).forEach((op) => op(b));
          await b.commit();
        }
      },
    };
  }, [tracks, sessions, settings, loaded, pendingParts, failure, refs, toast]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}
