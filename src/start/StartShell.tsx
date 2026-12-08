import { Suspense, useCallback, useEffect, useState } from 'react';
import { App } from '../App.tsx';
import { GrajScreen } from '../graj/GrajScreen.tsx';
import { LazyMelodyCheckScreen } from '../melodia/lazy.ts';
import type { PracticeStore } from '../practice/index.ts';
import { UpdateBanner } from '../pwa/index.ts';
import { parseRoute, routeHash, type Route } from './route.ts';
import { StartScreen } from './StartScreen.tsx';

interface StartShellProps {
  practiceStore: PracticeStore;
}

function currentRoute(): Route {
  return parseRoute(window.location.hash);
}

/** The app shell: start screen, Graj, or the practice log, chosen by the URL hash (Back and reload keep working). */
export function StartShell({ practiceStore }: StartShellProps) {
  const [route, setRoute] = useState<Route>(currentRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(currentRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: Route) => {
    window.location.hash = routeHash(next);
  }, []);

  if (route === 'dziennik') {
    return <App practiceStore={practiceStore} onHome={() => navigate('start')} />;
  }

  return (
    <>
      <main
        className="flex h-full flex-col items-center overflow-y-auto px-6 text-center"
        style={{
          paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1.5rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.5rem, env(safe-area-inset-right))',
        }}
      >
        {route === 'graj' ? (
          <div className="m-auto flex w-full flex-col items-center">
            <GrajScreen onBack={() => navigate('start')} onCheckMelody={() => navigate('melodia')} />
          </div>
        ) : route === 'melodia' ? (
          <div className="m-auto flex w-full flex-col items-center">
            <Suspense fallback={null}>
              <LazyMelodyCheckScreen onBack={() => navigate('graj')} />
            </Suspense>
          </div>
        ) : (
          <StartScreen onNavigate={navigate} />
        )}
      </main>
      <UpdateBanner />
    </>
  );
}
