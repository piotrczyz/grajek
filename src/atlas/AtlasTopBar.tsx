import type { Route } from '../start/route.ts';
import { ATLAS_MODE_LABEL, atlasMode } from './mode.ts';

interface AtlasTopBarProps {
  route: Route;
}

/**
 * The bar above every atlas screen: the "/// Grajek" brand and the group label.
 * The label is generated content (CSS), so it adds no DOM text for queries to match.
 * Rendered by `DesignFrame` inside the one `<main>`; screens never render it.
 */
export function AtlasTopBar({ route }: AtlasTopBarProps) {
  const label = route === 'start' ? 'Start' : ATLAS_MODE_LABEL[atlasMode(route)];
  return (
    <div className="mb-[26px] flex items-center justify-between gap-3">
      <span className="text-[26px] leading-none font-extrabold tracking-[-0.08em]">
        <i className="text-atlas-logo-mark not-italic">///</i> Grajek
      </span>
      <span data-kicker={label} className="atlas-kicker font-atlas-mono text-[11px] font-bold tracking-[0.095em] uppercase" />
    </div>
  );
}
