import { AtlasStatusBar, Button } from '../atlas/index.ts';
import { UPDATE_AVAILABLE, UPDATE_RELOAD_BUTTON } from './copy.ts';

/** The "new version" bar in the atlas look: a strip in normal flow below the screen, never over its actions. */
export function UpdateBannerAtlas({ onReload }: { onReload: () => void }) {
  return (
    <AtlasStatusBar role="status">
      <p className="m-0 font-semibold">{UPDATE_AVAILABLE}</p>
      <Button onClick={onReload}>{UPDATE_RELOAD_BUTTON}</Button>
    </AtlasStatusBar>
  );
}
