import { ActionList, Button, Notice } from '../atlas/index.ts';
import { HOME } from '../start/copy.ts';
import { RETRY_MESSAGE } from './copy.ts';

/** Atlas "Strona główna" button above the journal. */
export function JournalBackAtlas({ onHome }: { onHome: () => void }) {
  return (
    <Button variant="outline" onClick={onHome}>
      {HOME}
    </Button>
  );
}

/** Atlas retry state: the profile could not be read. */
export function LoadFailedAtlas({ onRetry }: { onRetry: () => void }) {
  return (
    <>
      <Notice role="alert" tone="warn">
        {RETRY_MESSAGE}
      </Notice>
      <ActionList>
        <Button onClick={onRetry}>Spróbuj jeszcze raz</Button>
      </ActionList>
    </>
  );
}
