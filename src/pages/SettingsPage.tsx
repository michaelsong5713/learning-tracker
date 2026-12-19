import { useRef, useState } from 'react';
import { useStore } from '../store';
import { useAuth } from '../auth';
import { useToast } from '../toast';
import { CopyButton, Section } from '../components/ui';
import { newId, parseExport } from '../lib/normalize';
import { todayISO } from '../lib/dates';
import type { ExportData, Phase } from '../types';

export function SettingsPage() {
  return (
    <div className="stack">
      <h1 className="page-title">Settings</h1>
      <WeeklyTarget />
      <Phases />
      <Backup />
      <Account />
    </div>
  );
}

function WeeklyTarget() {
  const { settings, updateSettings } = useStore();
  const toast = useToast();
  const [v, setV] = useState(String(settings.weeklyTargetHours));
  const n = Number(v);
  const valid = Number.isFinite(n) && n > 0 && n <= 80;
  return (
    <Section title="Weekly target">
      <form
        className="row gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          updateSettings({ weeklyTargetHours: Math.round(n * 2) / 2 });
          toast('Weekly target saved');
        }}
      >
        <input className="input w-num" inputMode="decimal" aria-label="Hours per week" value={v} onChange={(e) => setV(e.target.value)} />
        <span className="muted">hours / week</span>
        <button className="btn push-right" type="submit" disabled={!valid || n === settings.weeklyTargetHours}>
          Save
        </button>
      </form>
    </Section>
  );
}

function Phases() {
  const { settings, updateSettings, tracks } = useStore();
  const toast = useToast();
  const [draft, setDraft] = useState<Phase[] | null>(null);
  const list = draft ?? settings.phases;
  const editing = draft !== null;

  const set = (id: string, p: Partial<Phase>) => setDraft(list.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const invalid = list.some((p) => !p.name.trim() || !p.start || !p.end || p.start > p.end);

  return (
    <Section
      title="Phases"
      action={
        !editing && (
          <button className="btn btn-sm" onClick={() => setDraft(settings.phases.map((p) => ({ ...p })))}>
            Edit
          </button>
        )
      }
    >
      {!editing ? (
        <ul className="phase-list">
          {[...list]
            .sort((a, b) => a.start.localeCompare(b.start))
            .map((p) => (
              <li key={p.id}>
                <div className="row-between">
                  <strong>{p.name}</strong>
                  <span className="small muted">
                    {p.start} → {p.end}
                  </span>
                </div>
                {p.focus && <div className="small muted">{p.focus}</div>}
              </li>
            ))}
        </ul>
      ) : (
        <div className="stack">
          {list.map((p) => (
            <fieldset key={p.id} className="phase-edit stack">
              <input className="input" aria-label="Phase name" value={p.name} onChange={(e) => set(p.id, { name: e.target.value })} />
              <div className="grid-2">
                <label className="field">
                  <span className="label">Start</span>
                  <input className="input" type="date" value={p.start} onChange={(e) => set(p.id, { start: e.target.value })} />
                </label>
                <label className="field">
                  <span className="label">End</span>
                  <input className="input" type="date" value={p.end} onChange={(e) => set(p.id, { end: e.target.value })} />
                </label>
              </div>
              <label className="field">
                <span className="label">Focus</span>
                <textarea className="input" rows={2} value={p.focus} onChange={(e) => set(p.id, { focus: e.target.value })} />
              </label>
              <div className="field">
                <span className="label">Focus tracks</span>
                <div className="chips">
                  {tracks.map((t) => {
                    const on = p.trackIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`chip ${on ? 'active' : ''}`}
                        aria-pressed={on}
                        onClick={() => set(p.id, { trackIds: on ? p.trackIds.filter((x) => x !== t.id) : [...p.trackIds, t.id] })}
                      >
                        {t.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-danger-text left" onClick={() => setDraft(list.filter((x) => x.id !== p.id))}>
                Remove phase
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="btn btn-sm left"
            onClick={() => setDraft([...list, { id: newId(), name: 'New phase', start: todayISO(), end: todayISO(), focus: '', trackIds: [] }])}
          >
            Add phase
          </button>
          {invalid && <p className="small error-text">Each phase needs a name, and its start must be on or before its end.</p>}
          <div className="row gap-8">
            <button
              className="btn btn-primary"
              disabled={invalid}
              onClick={() => {
                updateSettings({ phases: list });
                setDraft(null);
                toast('Phases saved');
              }}
            >
              Save phases
            </button>
            <button className="btn" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </Section>
  );
}

function Backup() {
  const store = useStore();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const exportJson = () => {
    const data: ExportData = {
      app: 'learning-tracker',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: store.settings,
      tracks: store.tracks,
      sessions: store.sessions,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learning-tracker-${todayISO()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importJson = async (file: File) => {
    let data: ExportData;
    try {
      data = parseExport(await file.text());
    } catch (e) {
      toast((e as Error).message, 'error');
      return;
    }
    const ok = confirm(
      `Replace ALL current data with this backup?\n\nBackup: ${data.tracks.length} tracks, ${data.sessions.length} sessions` +
        `${data.exportedAt ? ` (from ${data.exportedAt.slice(0, 10)})` : ''}.\n` +
        `Current: ${store.tracks.length} tracks, ${store.sessions.length} sessions.\n\nThis cannot be undone. Export first if unsure.`,
    );
    if (!ok) return;
    setBusy(true);
    try {
      await store.replaceAll(data);
      toast('Backup imported');
    } catch (e) {
      toast(`Import failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="Backup">
      <p className="small muted">Download everything as JSON, or restore from a file. Import replaces all current data.</p>
      <div className="row gap-8">
        <button className="btn" onClick={exportJson}>
          Export JSON
        </button>
        <button className="btn" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? 'Importing…' : 'Import JSON'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void importJson(f);
          }}
        />
      </div>
    </Section>
  );
}

function Account() {
  const { user, signOut } = useAuth();
  return (
    <Section title="Account">
      <div className="small">
        Signed in as <strong>{user?.email}</strong>
      </div>
      <div className="uid-row mt-8">
        <span className="small muted">UID</span>
        <code className="uid">{user?.uid}</code>
        <CopyButton text={user?.uid ?? ''} />
      </div>
      <button className="btn mt-8" onClick={() => void signOut()}>
        Sign out
      </button>
    </Section>
  );
}
