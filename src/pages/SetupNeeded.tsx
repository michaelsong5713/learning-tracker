export function SetupNeeded() {
  return (
    <main className="center-screen">
      <div className="card narrow">
        <h1>Learning Tracker</h1>
        <p className="muted">Firebase is not configured yet.</p>
        <p>
          Paste your Firebase web app config into <code>src/firebase.config.ts</code>, commit and push. The site
          redeploys on its own.
        </p>
      </div>
    </main>
  );
}
