import { Suspense, useCallback, useEffect, useState } from 'react';
import { App } from '../App.tsx';
import { DesignFrame, useDesign } from '../design-choice/index.ts';
import { DograjScreen } from '../dograj/DograjScreen.tsx';
import { GrajScreen } from '../graj/GrajScreen.tsx';
import { LazyMelodyCheckScreen } from '../melodia/lazy.ts';
import type { PracticeStore } from '../practice/index.ts';
import { UpdateBanner } from '../pwa/index.ts';
import { parseRoomHash, TogetherScreen } from '../together/index.ts';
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
  const routeClass = useDesign() === 'atlas' ? 'atlas-route' : 'poster-route';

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
      <DesignFrame key={route} posterClassName={`poster-app poster-app--${route}`} route={route}>
        {route === 'graj' ? (
          <div className={routeClass}>
            <GrajScreen onBack={() => navigate('start')} onCheckMelody={() => navigate('melodia')} />
          </div>
        ) : route === 'melodia' ? (
          <div className={routeClass}>
            <Suspense fallback={null}>
              <LazyMelodyCheckScreen onBack={() => navigate('graj')} />
            </Suspense>
          </div>
        ) : route === 'dograj' ? (
          <div className={routeClass}>
            <DograjScreen onBack={() => navigate('start')} />
          </div>
        ) : route === 'razem' ? (
          <div className={routeClass}>
            <TogetherScreen key={hash} onBack={() => navigate('start')} initialCode={parseRoomHash(hash)} />
          </div>
        ) : route === 'raport' ? (
          <WeeklyReportCard />
        ) : (
          <StartScreen onNavigate={navigate} />
        )}
      </DesignFrame>
      <UpdateBanner />
    </>
  );
}
