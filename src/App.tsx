import { HashRouter, NavLink, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './auth';
import { StoreProvider, useStore } from './store';
import { ToastProvider } from './toast';
import { useEmulators } from './configured';
import { Dashboard } from './pages/Dashboard';
import { LogPage } from './pages/LogPage';
import { History } from './pages/History';
import { EditSession } from './pages/EditSession';
import { TracksPage } from './pages/TracksPage';
import { TrackPage } from './pages/TrackPage';
import { SettingsPage } from './pages/SettingsPage';
import { CopyButton } from './components/ui';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ToastProvider>
  );
}

function Gate() {
  const { user } = useAuth();
  if (user === undefined) return <div className="center-screen muted">Loading…</div>;
  if (user === null) return <SignIn />;
  return (
    <StoreProvider uid={user.uid} key={user.uid}>
      <HashRouter>
        <Shell />
      </HashRouter>
    </StoreProvider>
  );
}

function SignIn() {
  const { signIn, signInEmulator } = useAuth();
  return (
    <main className="center-screen">
      <div className="card narrow">
        <h1>Learning Tracker</h1>
        <p className="muted">Sign in to sync your log across devices.</p>
        <button className="btn btn-primary btn-block" onClick={() => void signIn()}>
          Sign in with Google
        </button>
        {useEmulators && (
          <button className="btn btn-block" onClick={() => void signInEmulator()}>
            Emulator test user
          </button>
        )}
      </div>
    </main>
  );
}

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/history', label: 'History' },
  { to: '/log', label: 'Log', primary: true },
  { to: '/tracks', label: 'Tracks' },
  { to: '/settings', label: 'Settings' },
];

function Shell() {
  const store = useStore();

  if (store.state === 'denied') return <NotAuthorized />;
  if (store.state === 'error')
    return (
      <div className="center-screen">
        <div className="card narrow">
          <h1>Could not load data</h1>
          <p className="muted">{store.error}</p>
        </div>
      </div>
    );

  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand">Learning Tracker</span>
        <nav className="nav-desktop">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `navlink${n.primary ? ' navlink-primary' : ''}${isActive ? ' active' : ''}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <SyncDot />
      </header>
      <main className="content">
        {store.state === 'loading' ? (
          <p className="muted">Loading…</p>
        ) : (
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/log" element={<LogPage />} />
            <Route path="/history" element={<History />} />
            <Route path="/history/:id" element={<EditSession />} />
            <Route path="/tracks" element={<TracksPage />} />
            <Route path="/tracks/:id" element={<TrackPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        )}
      </main>
      <nav className="tabbar">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `tab${n.primary ? ' tab-primary' : ''}${isActive ? ' active' : ''}`}>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function SyncDot() {
  const { pending } = useStore();
  return (
    <span className={`sync ${pending ? 'sync-pending' : ''}`} title={pending ? 'Changes saved on this device, waiting to sync' : 'Synced'}>
      <span className="sync-dot" aria-hidden />
      {pending ? 'Syncing' : 'Synced'}
    </span>
  );
}

function NotAuthorized() {
  const { user, signOut } = useAuth();
  return (
    <main className="center-screen">
      <div className="card narrow">
        <h1>Not authorized yet</h1>
        <p>
          Signed in as <strong>{user?.email}</strong>, but the Firestore rules do not allow this account.
        </p>
        <p className="muted">
          If this is you, put this UID in <code>firestore.rules</code> in place of <code>PASTE_YOUR_UID_HERE</code>, then
          run <code>npm run deploy:rules</code> and reload.
        </p>
        <div className="uid-row">
          <code className="uid">{user?.uid}</code>
          <CopyButton text={user?.uid ?? ''} />
        </div>
        <button className="btn btn-block" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </main>
  );
}
