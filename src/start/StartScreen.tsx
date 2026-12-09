import { useEffect, useState } from 'react';
import { keyName } from '../graj/music/theory.ts';
import { DEFAULT_STYLE_ID, findStyle } from '../graj/repertoire/index.ts';
import { createIndexedDbPlaySessionStore, type PlaySession } from '../played-minutes/index.ts';
import { dayKey, WEEKDAY_LABELS, weekDays } from '../practice/week.ts';
import { createIndexedDbProfileStore, type Profile } from '../profile/index.ts';
import type { WeekStripDay } from '../atlas/index.ts';
import { useDesign } from '../design-choice/index.ts';
import { APP_NAME, LOG_LINK } from './copy.ts';
import type { Route } from './route.ts';
import { StartScreenAtlas } from './StartScreen.atlas.tsx';
import { WeekStaff } from './WeekStaff.tsx';

const practiceStyle = findStyle(DEFAULT_STYLE_ID);

function ModeIcon({ mode }: { mode: 'graj' | 'dograj' | 'razem' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      {mode === 'graj' && <path d="M7 4 20 12 7 20Z" fill="currentColor" strokeLinejoin="round" />}
      {mode === 'dograj' && <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0m-7 7v4" /></>}
      {mode === 'razem' && <><circle cx="8" cy="8" r="3" /><circle cx="17" cy="8" r="3" /><path d="M2 21a6 6 0 0 1 12 0m1-6a6 6 0 0 1 7 6" /></>}
    </svg>
  );
}

/** The days of this week for the atlas strip: spoken name, played mark, today. */
function atlasDays(now: Date, sessions: PlaySession[]): WeekStripDay[] {
  const played = new Set(sessions.map((session) => session.day));
  const today = dayKey(now);
  return weekDays(now).map((key, index) => {
    const { short, full } = WEEKDAY_LABELS[index];
    return {
      key,
      label: short,
      played: played.has(key),
      today: key === today,
      name: `${full}${key === today ? ', dziś' : ''}${played.has(key) ? ' – z graniem' : ' – bez grania'}`,
    };
  });
}

export function StartScreen({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const design = useDesign();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [week, setWeek] = useState<{ now: Date; sessions: PlaySession[] }>();

  useEffect(() => {
    let active = true;
    const profiles = createIndexedDbProfileStore();
    const sessions = createIndexedDbPlaySessionStore();

    const load = () => {
      const now = new Date();
      void profiles.load().then((value) => { if (active) setProfile(value); }, () => {});
      void sessions.weekSessions(now).then((value) => {
        if (active) setWeek({ now, sessions: value });
      }, () => {});
    };
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };

    load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const minutes = week ? Math.round(week.sessions.reduce((sum, session) => sum + session.playedMs, 0) / 60_000) : null;

  if (design === 'atlas') {
    return <StartScreenAtlas onNavigate={onNavigate} minutes={minutes} days={week && atlasDays(week.now, week.sessions)} />;
  }

  return (
    <section aria-labelledby="start-title" className="start-screen">
      <header className="start-header">
        <h1 id="start-title" className="poster-wordmark">{APP_NAME}</h1>
        <a className="poster-profile-pill" href={profile ? '#dziennik' : '#profil'}>
          {profile ? `${profile.name} · ${profile.instrument.name}` : 'Utwórz profil'}
        </a>
      </header>

      <a href="#dziennik" className="poster-panel start-week">
        <div className="start-week-heading">
          <span>Twój tydzień brzmi tak</span>
          {minutes !== null && <strong>{minutes} min</strong>}
        </div>
        {week && (
          <WeekStaff
            days={weekDays(week.now)}
            today={dayKey(week.now)}
            musicDays={new Set(week.sessions.map((session) => session.day))}
          />
        )}
      </a>

      <div className="start-stage">
        <span className="start-stage-bars" aria-hidden="true"><i /><i /><i /></span>
        <button type="button" className="start-play" onClick={() => onNavigate('graj')}>
          <ModeIcon mode="graj" />
          <strong>Graj</strong>
          <span>{practiceStyle.label} · {practiceStyle.defaultBpm} BPM · {keyName(0)}</span>
        </button>
      </div>

      <div className="start-modes">
        <button type="button" className="start-tile start-tile-record" onClick={() => onNavigate('dograj')}>
          <ModeIcon mode="dograj" />
          <span><strong>Dograj się</strong><small>twoja ścieżka</small></span>
        </button>
        <button type="button" className="start-tile start-tile-together" onClick={() => onNavigate('razem')}>
          <ModeIcon mode="razem" />
          <span><strong>Razem</strong><small>w jednym pokoju</small></span>
        </button>
      </div>

      <nav className="start-modes" aria-label="Ćwiczenia i raport">
        <a href="#dziennik" aria-label={LOG_LINK} className="poster-button">Dziennik</a>
        <a href="#raport" className="poster-button">Raport tygodnia</a>
      </nav>
    </section>
  );
}
