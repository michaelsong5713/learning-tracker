import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { isConfigured } from './configured';
import { SetupNeeded } from './pages/SetupNeeded';

const root = createRoot(document.getElementById('root')!);

if (!isConfigured) {
  root.render(<SetupNeeded />);
} else {
  // Firebase is only loaded once there is a config to load it with.
  import('./App').then(({ App }) =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  );
}
