import { firebaseConfig } from './firebase.config';

export const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true';

/** False until real values are pasted into firebase.config.ts. */
export const isConfigured =
  useEmulators || !Object.values(firebaseConfig).some((v) => !v || v.includes('PASTE'));
