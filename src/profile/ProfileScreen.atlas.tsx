import { Button, Lead, Notice, ScreenHeader } from '../atlas/index.ts';
import { LOG_BUTTON } from '../practice/copy.ts';

/** Atlas `journal` top: the title and who is playing which instrument. */
export function JournalHeaderAtlas({ name, instrument }: { name: string; instrument: string }) {
  return (
    <header>
      <ScreenHeader title="Dziennik" />
      <Lead>
        <span>
          {name} · <span>{instrument}</span>
        </span>
      </Lead>
    </header>
  );
}

/** The "Zagrałem!" button and the saved-status line under it. */
export function LogButtonAtlas({ onOpen, savedMessage }: { onOpen: () => void; savedMessage: string | null }) {
  return (
    <>
      <Button onClick={onOpen}>{LOG_BUTTON}</Button>
      <Notice live>{savedMessage}</Notice>
    </>
  );
}
