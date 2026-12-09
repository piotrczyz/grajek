import { ActionList, HeroLink, LinkButton, Panel, ScreenHeader, Tile, TileGrid, WeekStrip, type WeekStripDay } from '../atlas/index.ts';
import {
  ATLAS_HERO_CAPTION,
  ATLAS_RECORD_CAPTION,
  ATLAS_START_TITLE,
  ATLAS_TOGETHER_CAPTION,
  ATLAS_WEEK_HEADING,
  ATLAS_WEEK_LABEL,
  LOG_LINK,
  REPORT_LINK,
} from './copy.ts';
import type { Route } from './route.ts';

interface StartScreenAtlasProps {
  onNavigate: (route: Route) => void;
  /** Minutes played this week; null until the sessions are read. */
  minutes: number | null;
  /** The seven days of this week; absent until the sessions are read. */
  days?: readonly WeekStripDay[];
}

/** Atlas `home`: the Graj hero, the two mode tiles, this week and the links. Stateless. */
export function StartScreenAtlas({ onNavigate, minutes, days }: StartScreenAtlasProps) {
  return (
    <section aria-labelledby="start-title">
      <ScreenHeader id="start-title" title={ATLAS_START_TITLE} />
      <HeroLink title="Graj" caption={ATLAS_HERO_CAPTION} onClick={() => onNavigate('graj')} />
      <TileGrid>
        <Tile icon="≋" tone="clay" title="Dograj się" caption={ATLAS_RECORD_CAPTION} onClick={() => onNavigate('dograj')} />
        <Tile icon="◎" tone="sky" title="Razem" caption={ATLAS_TOGETHER_CAPTION} onClick={() => onNavigate('razem')} />
      </TileGrid>
      {days ? (
        <Panel tone="plain" as="section" aria-label={ATLAS_WEEK_HEADING}>
          <p className="m-0 flex justify-between gap-2">
            <span>{ATLAS_WEEK_HEADING}</span>
            {minutes !== null ? <strong>{minutes} min</strong> : null}
          </p>
          <WeekStrip days={days} label={ATLAS_WEEK_LABEL} />
        </Panel>
      ) : null}
      <ActionList>
        <LinkButton variant="outline" href="#dziennik">
          {LOG_LINK}
        </LinkButton>
        <LinkButton variant="outline" href="#raport">
          {REPORT_LINK}
        </LinkButton>
      </ActionList>
    </section>
  );
}
