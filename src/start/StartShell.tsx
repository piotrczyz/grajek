import { Suspense, useCallback, useEffect, useState } from 'react';
import { App } from '../App.tsx';
import { DograjScreen } from '../dograj/DograjScreen.tsx';
import { GrajScreen } from '../graj/GrajScreen.tsx';
import { LazyMelodyCheckScreen } from '../melodia/lazy.ts';
import type { PracticeStore } from '../practice/index.ts';
import { UpdateBanner } from '../pwa/index.ts';
import { parseRoomHash, TogetherScreen } from '../together/index.ts';
import { LazyPiecesScreen } from '../utwory/lazy.ts';
import { parseRoute, routeHash, type Route } from './route.ts';
import { WeeklyReportCard } from '../weekly-report/index.ts';
import { StartScreen } from './StartScreen.tsx';

interface StartShellProps {
  practiceStore: PracticeStore;
}

/** The app shell: start screen, Graj, Dograj się, Together or the practice log, chosen by the URL hash (Back and reload keep working). */
export function StartShell({ practiceStore }: StartShellProps) {
  // The hash is the state: a new room link while Together is open reaches the screen too.
  const [hash, setHash] = useState(() => window.location.hash);
  const route = parseRoute(hash);

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: Route) => {
    window.location.hash = routeHash(next);
  }, []);

  if (route === 'dziennik' || route === 'profil') {
    return (
      <App
        key={route}
        practiceStore={practiceStore}
        onHome={() => navigate('start')}
        onProfileCreated={route === 'profil' ? () => navigate('graj') : undefined}
      />
    );
  }

  return (
    <>
      <main key={route} className={`poster-app poster-app--${route}`}>
        {route === 'graj' ? (
          <div className="poster-route">
            <GrajScreen onBack={() => navigate('start')} onCheckMelody={() => navigate('melodia')} />
          </div>
        ) : route === 'melodia' ? (
          <div className="poster-route">
            <Suspense fallback={null}>
              <LazyMelodyCheckScreen onBack={() => navigate('graj')} />
            </Suspense>
          </div>
        ) : route === 'utwory' ? (
          <div className="poster-route">
            <Suspense fallback={null}>
              <LazyPiecesScreen onBack={() => navigate('start')} />
            </Suspense>
          </div>
        ) : route === 'dograj' ? (
          <div className="poster-route">
            <DograjScreen onBack={() => navigate('start')} />
          </div>
        ) : route === 'razem' ? (
          <div className="poster-route">
            <TogetherScreen key={hash} onBack={() => navigate('start')} initialCode={parseRoomHash(hash)} />
          </div>
        ) : route === 'raport' ? (
          <WeeklyReportCard />
        ) : (
          <StartScreen onNavigate={navigate} />
        )}
      </main>
      <UpdateBanner />
    </>
  );
}
