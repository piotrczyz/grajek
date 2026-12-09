import { Suspense, useCallback, useEffect, useState } from 'react';
import { App } from '../App.tsx';
import { DograjScreen } from '../dograj/DograjScreen.tsx';
import { GrajScreen } from '../graj/GrajScreen.tsx';
import { LazyMelodyCheckScreen } from '../melodia/lazy.ts';
import type { PracticeStore } from '../practice/index.ts';
import { UpdateBanner } from '../pwa/index.ts';
import { parseRoomHash, TogetherScreen } from '../together/index.ts';
import { AppFrame } from '../ui/index.ts';
import { WeeklyReportCard } from '../weekly-report/index.ts';
import { HOME } from './copy.ts';
import { journalSection, parseRoute, routeHash, routeKicker, routeMode, type Route } from './route.ts';
import { StartScreen } from './StartScreen.tsx';

interface StartShellProps {
  practiceStore: PracticeStore;
}

/** The app shell: every route inside the AppFrame (mode and kicker from the route), chosen by the URL hash (Back and reload keep working). */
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

  const home = route === 'start' ? undefined : { label: HOME, onClick: () => navigate('start') };

  return (
    <>
      <AppFrame mode={routeMode(route)} kicker={routeKicker(route)} home={home}>
        {route === 'graj' ? (
          <GrajScreen onBack={() => navigate('start')} onCheckMelody={() => navigate('melodia')} />
        ) : route === 'melodia' ? (
          <Suspense fallback={null}>
            <LazyMelodyCheckScreen onBack={() => navigate('graj')} />
          </Suspense>
        ) : route === 'dograj' ? (
          <DograjScreen onBack={() => navigate('start')} />
        ) : route === 'razem' ? (
          <TogetherScreen key={hash} onBack={() => navigate('start')} initialCode={parseRoomHash(hash)} />
        ) : route === 'dziennik' ? (
          <App practiceStore={practiceStore} section={journalSection(hash)} />
        ) : route === 'tydzien' ? (
          <WeeklyReportCard />
        ) : (
          <StartScreen onNavigate={navigate} />
        )}
      </AppFrame>
      {/* One update bar for every route, outside the frame. */}
      <UpdateBanner />
    </>
  );
}
