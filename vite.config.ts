import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves this repo at https://<user>.github.io/learning-tracker/
// If you rename the repo, change this to '/<new-repo-name>/'.
export default defineConfig({
  base: '/learning-tracker/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1000 }, // the Firebase SDK alone is ~700 kB minified
});
