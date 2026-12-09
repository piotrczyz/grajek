import { useCallback, useEffect, useState } from 'react';
import { App } from '../App.tsx';
import { GrajScreen } from '../graj/GrajScreen.tsx';
import type { PracticeStore } from '../practice/index.ts';
import { UpdateBanner } from '../pwa/index.ts';
import { TetrisScreen } from '../tetris/index.ts';
import { parseRoomHash, TogetherScreen } from '../together/index.ts';
import { parseRoute, routeHash, type Route } from './route.ts';
import { StartScreen } from './StartScreen.tsx';

interface StartShellProps {
  practiceStore: PracticeStore;
}

/** The app shell: start screen, Graj, Together, Tetris or the practice log, chosen by the URL hash (Back and reload keep working). */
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
            <GrajScreen onBack={() => navigate('start')} />
          </div>
        ) : route === 'razem' ? (
          <div className="m-auto flex w-full flex-col items-center">
            <TogetherScreen key={hash} onBack={() => navigate('start')} initialCode={parseRoomHash(hash)} />
          </div>
        ) : route === 'tetris' ? (
          <div className="m-auto flex w-full flex-col items-center">
            <TetrisScreen onBack={() => navigate('start')} />
          </div>
        ) : (
          <StartScreen onNavigate={navigate} />
        )}
      </main>
      <UpdateBanner />
    </>
  );
}
