# Learning Tracker

Personal study log for Dec 2026 – Aug 2027. Vite + React + TypeScript, Firebase Auth (Google) and Firestore, deployed to GitHub Pages.

Live: https://michaelsong5713.github.io/learning-tracker/

## One-time Firebase setup

1. **Create the project.** Go to https://console.firebase.google.com and click *Create a project*. Any name works. Google Analytics is not needed.
2. **Add a web app.** On the project overview, click the `</>` (Web) icon, register an app (any nickname, skip Firebase Hosting). Copy the `firebaseConfig` values it shows into [`src/firebase.config.ts`](src/firebase.config.ts). Also put the project ID in [`.firebaserc`](.firebaserc).
3. **Enable Google sign-in.** *Build → Authentication → Get started → Sign-in method → Google → Enable*, choose a support email, Save.
4. **Authorize the Pages domain.** *Authentication → Settings → Authorized domains → Add domain* → `michaelsong5713.github.io`. (`localhost` is there by default.)
5. **Create Firestore.** *Build → Firestore Database → Create database*, pick a location close to you (e.g. `nam5` / `us-east1`), start in **production mode**.
6. **Push the config.** Commit and push `src/firebase.config.ts`; the Action redeploys in about a minute. These values are not secret; the security rules protect the data.
7. **Get your UID.** Open the site, sign in with Google. You will see *Not authorized yet* with your UID and a Copy button.
8. **Lock the rules to you.** In [`firestore.rules`](firestore.rules), replace `PASTE_YOUR_UID_HERE` with that UID, then deploy the rules:

   ```sh
   npx firebase-tools login      # once, opens a browser
   npm run deploy:rules
   ```

   Reload the site. The first load seeds your tracks and phases. Commit the rules file too.

## Development

```sh
npm install
npm test            # unit tests (dates, phases, stats, import)
npm run dev         # against the real Firebase project
```

Local emulators (no real project needed):

```sh
npm run emulators   # firebase-tools 15 (v16 needs Java 25; 15 runs on Java 21)
npm run dev:emu     # second terminal; use "Emulator test user"
```

The emulator loads `firestore.rules` with the placeholder UID, so the test user sees *Not authorized* until you put its UID in the rules (the emulator reloads the file on save; do not commit that UID).

## Notes

- Data lives at `users/{uid}/tracks`, `users/{uid}/sessions` and `users/{uid}/meta/settings`.
- Firestore keeps an offline cache, so logging works with no signal and syncs later. The header dot shows *Syncing* while local changes wait for the server.
- Tracks, milestones, resources, the weekly target and phases are all data: edit them in the app. `src/seed.ts` only matters for the very first sign-in.
- Settings → Backup exports everything as JSON. Import replaces all data.
- If the repo is renamed, change `base` in `vite.config.ts`.
