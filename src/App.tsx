import { useEffect, useState } from 'react';
import { DesignFrame, DesignPicker, useDesign } from './design-choice/index.ts';
import { createIndexedDbPracticeStore, type PracticeStore } from './practice/index.ts';
import { RETRY_MESSAGE } from './profile/copy.ts';
import { JournalBackAtlas, LoadFailedAtlas } from './profile/AppChrome.atlas.tsx';
import { CreateProfileScreen } from './profile/CreateProfileScreen.tsx';
import { ProfileScreen } from './profile/ProfileScreen.tsx';
import { createIndexedDbPracticeTimeStore, PracticeTimeCard } from './practice-time/index.ts';
import { PlayedMinutesCard } from './played-minutes/index.ts';
import { withReminderSync } from './reminder/index.ts';
import { MonthCard } from './month/index.ts';
import { InstrumentsCard } from './instruments/index.ts';
import { createIndexedDbProfileStore, type Profile, type ProfileStore } from './profile/index.ts';
import { NotificationsPanel } from './push/NotificationsPanel.tsx';
import { UpdateBanner } from './pwa/index.ts';
import { HOME } from './start/copy.ts';

export { GREETING } from './profile/copy.ts';

type ScreenState =
  | { kind: 'loading' }
  | { kind: 'load-failed' }
  | { kind: 'create' }
  | { kind: 'profile'; profile: Profile };

interface AppProps {
  store?: ProfileStore;
  practiceStore?: PracticeStore;
  /** When given, a "Strona główna" button above the practice log leads back to the start screen. */
  onHome?: () => void;
  onProfileCreated?: () => void;
}

export function App({ store: injected, practiceStore: injectedPractice, onHome, onProfileCreated }: AppProps = {}) {
  const atlas = useDesign() === 'atlas';
  const [store] = useState(() => injected ?? createIndexedDbProfileStore());
  const [practiceStore] = useState(() => injectedPractice ?? createIndexedDbPracticeStore());
  const [practiceTimeStore] = useState(() => withReminderSync(createIndexedDbPracticeTimeStore()));
  const [state, setState] = useState<ScreenState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    store.load().then(
      (profile) => {
        if (active) setState(profile ? { kind: 'profile', profile } : { kind: 'create' });
      },
      () => {
        if (active) setState({ kind: 'load-failed' });
      },
    );
    return () => {
      active = false;
    };
  }, [store, attempt]);

  return (
    <>
      <DesignFrame posterClassName="poster-app poster-app--journal" route="dziennik">
        {onHome &&
          (atlas ? (
            <JournalBackAtlas onHome={onHome} />
          ) : (
            <button
              type="button"
              onClick={onHome}
              className="poster-back journal-back" aria-label={HOME}
            >
              ←
            </button>
          ))}
        {state.kind !== 'loading' && (
          <div className={atlas ? undefined : 'journal-layout'}>
            {state.kind === 'create' && (
              <CreateProfileScreen
                store={store}
                continueToPlay={onProfileCreated !== undefined}
                onCreated={(profile) => {
                  setState({ kind: 'profile', profile });
                  onProfileCreated?.();
                }}
              />
            )}
            {state.kind === 'profile' && (
              <>
                <ProfileScreen profile={state.profile} practiceStore={practiceStore} />
                <PlayedMinutesCard />
                <PracticeTimeCard store={practiceTimeStore} />
                <MonthCard />
                <InstrumentsCard
                  instruments={state.profile.instruments}
                  profileStore={store}
                  onAdded={(instrument) =>
                    setState((current) =>
                      current.kind === 'profile'
                        ? {
                            kind: 'profile',
                            profile: { ...current.profile, instruments: [...current.profile.instruments, instrument] },
                          }
                        : current,
                    )
                  }
                />
                <DesignPicker />
              </>
            )}
            {state.kind === 'load-failed' && atlas && (
              <LoadFailedAtlas
                onRetry={() => {
                  setState({ kind: 'loading' });
                  setAttempt((n) => n + 1);
                }}
              />
            )}
            {state.kind === 'load-failed' && !atlas && (
              <>
                <p role="alert" className="max-w-xs text-2xl leading-snug font-semibold">
                  {RETRY_MESSAGE}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setState({ kind: 'loading' });
                    setAttempt((n) => n + 1);
                  }}
                  className="min-h-14 rounded-2xl bg-poster-yellow px-6 text-2xl font-extrabold text-poster-on-paper"
                >
                  Spróbuj jeszcze raz
                </button>
              </>
            )}
            <NotificationsPanel />
          </div>
        )}
      </DesignFrame>
      {/* Outside the screen switch, so the "new version" bar shows on every screen. */}
      <UpdateBanner />
    </>
  );
}
