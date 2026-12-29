import { createRoot } from 'react-dom/client';
import { lazy, Suspense } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { applyUiTheme } from './hooks/useUiTheme';
import { purgeStoredProgress } from './utils/sessionMemory';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/dm-sans/wght-italic.css';
import '@fontsource-variable/outfit/wght.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource-variable/source-serif-4/opsz.css';
import '@fontsource-variable/source-serif-4/opsz-italic.css';
import 'katex/dist/katex.min.css';
import './index.css';
import './theme.css';
import './museum.css';
import './reading.css';
import './type.css';

const App = lazy(() => import('./App'));
applyUiTheme();
purgeStoredProgress();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <Suspense fallback={<p role="status">Modell wird geladen …</p>}>
      <App />
    </Suspense>
  </ErrorBoundary>,
);
