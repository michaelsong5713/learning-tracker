import { useNavigate, useSearchParams } from 'react-router';
import { useStore } from '../store';
import { useToast } from '../toast';
import { SessionForm } from '../components/SessionForm';
import { todayISO } from '../lib/dates';
import { formatMinutes } from '../lib/stats';

const LAST_TRACK = 'lt:lastTrack';

export function LogPage() {
  const { tracks, addSession, trackById } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const isStudy = (id: string | null) => Boolean(id && trackById.get(id)?.kind === 'study');
  const fromUrl = params.get('track');
  const last = localStorage.getItem(LAST_TRACK);
  const trackId = isStudy(fromUrl) ? fromUrl! : isStudy(last) ? last! : (tracks.find((t) => t.kind === 'study')?.id ?? '');

  return (
    <div className="stack">
      <h1 className="page-title">Log a session</h1>
      <SessionForm
        initial={{ trackId, minutes: 0, date: todayISO(), notes: '', milestoneId: null }}
        submitLabel="Save session"
        onSubmit={(s) => {
          addSession(s);
          localStorage.setItem(LAST_TRACK, s.trackId);
          toast(`Logged ${formatMinutes(s.minutes)} · ${trackById.get(s.trackId)?.name ?? ''}`);
          navigate('/');
        }}
      />
    </div>
  );
}
