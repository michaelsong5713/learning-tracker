import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { firebaseConfig } from './firebase.config';
import { useEmulators } from './configured';

const app = initializeApp(
  useEmulators
    ? { apiKey: 'demo-key', authDomain: 'demo-tracker.firebaseapp.com', projectId: 'demo-tracker', appId: 'demo' }
    : firebaseConfig,
);

export const auth = getAuth(app);

// Persistent cache: the app keeps working offline (e.g. logging on the phone
// with no signal) and syncs when the connection comes back.
export const db = initializeFirestore(app, {
  localCache: useEmulators
    ? memoryLocalCache()
    : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
