import { APP_NAME, COMING_SOON, LOG_LINK } from './copy.ts';
import { ENTRIES } from './entries.ts';
import type { Route } from './route.ts';

interface StartScreenProps {
  onNavigate: (route: Route) => void;
}

export function StartScreen({ onNavigate }: StartScreenProps) {
  return (
    <section aria-labelledby="start-title" className="m-auto flex w-full max-w-sm flex-col items-center gap-5">
      <h1 id="start-title" className="text-5xl font-extrabold">
        {APP_NAME}
      </h1>
      <div className="flex w-full flex-col gap-4">
        {ENTRIES.map((entry) => {
          const route = entry.route;
          return (
            <button
              key={entry.id}
              type="button"
              disabled={route === null}
              onClick={route ? () => onNavigate(route) : undefined}
              className="flex min-h-28 w-full flex-col items-center justify-center gap-1 rounded-3xl bg-amber-300 px-4 text-4xl font-extrabold text-blue-950 disabled:bg-white/10 disabled:text-white/70"
            >
              {entry.label}
              <span className="text-lg font-semibold">{route ? entry.hint : COMING_SOON}</span>
            </button>
          );
        })}
      </div>
      <a href="#dziennik" className="min-h-14 content-center rounded-2xl px-6 text-xl font-semibold underline">
        {LOG_LINK}
      </a>
    </section>
  );
}
