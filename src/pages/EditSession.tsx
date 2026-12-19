import { Link, useNavigate, useParams } from 'react-router';
import { useStore } from '../store';
import { useToast } from '../toast';
import { SessionForm } from '../components/SessionForm';

export function EditSession() {
  const { id } = useParams();
  const { sessions, updateSession, deleteSession } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const s = sessions.find((x) => x.id === id);

  if (!s)
    return (
      <div className="stack">
        <p className="muted">Session not found.</p>
        <Link to="/history" className="link">
          Back to history
        </Link>
      </div>
    );

  return (
    <div className="stack">
      <div className="row-between">
        <h1 className="page-title">Edit session</h1>
        <Link to="/history" className="link small">
          Cancel
        </Link>
      </div>
      <SessionForm
        key={s.id}
        initial={s}
        submitLabel="Save changes"
        onSubmit={(patch) => {
          updateSession(s.id, patch);
          toast('Session updated');
          navigate('/history');
        }}
        footer={
          <button
            type="button"
            className="btn btn-danger btn-block"
            onClick={() => {
              if (!confirm('Delete this session? This cannot be undone.')) return;
              deleteSession(s.id);
              toast('Session deleted');
              navigate('/history');
            }}
          >
            Delete session
          </button>
        }
      />
    </div>
  );
}
