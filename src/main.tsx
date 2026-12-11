import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { registerAppUpdates } from './pwa/index.ts';
import { requestPersistentStorage } from './storage/index.ts';
import { createIndexedDbPracticeStore } from './practice/index.ts';
import { startReminderSync, withReminderSync } from './reminder/index.ts';
import { StartShell } from './start/index.ts';
import { initTheme } from './theme/index.ts';
// Hidden note-recognition spike (?spike=nuty): a lazy chunk, never in the main bundle.
import { LazySpikeScreen } from './spike-nuty/lazy.ts';
import { isSpikeRoute } from './spike-nuty/route.ts';

// Keeps following the system theme until the visitor picks one (index.html applied it before paint).
initTheme();

// Best effort, fire-and-forget: never blocks or breaks rendering.
void requestPersistentStorage();

// Sends the reminder state now and whenever the network comes back (S-08).
startReminderSync();

// The service worker precaches the app shell so it opens offline. It exists only
// in the production build. registerAppUpdates also asks for a new version on every
// return to the foreground and every 15 minutes, and reloads onto it unless a form
// holds unsaved input (then a "Jest nowa wersja" bar offers the reload).
if (import.meta.env.PROD) {
  registerAppUpdates();
}

const root = document.getElementById('root');
if (!root) {
  throw new Error('Missing #root element');
}

createRoot(root).render(
  <StrictMode>
    {isSpikeRoute(window.location.search) ? (
      <Suspense fallback={null}>
        <LazySpikeScreen />
      </Suspense>
    ) : (
      <StartShell practiceStore={withReminderSync(createIndexedDbPracticeStore())} />
    )}
  </StrictMode>,
);
