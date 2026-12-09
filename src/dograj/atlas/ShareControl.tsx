import { Button, Notice } from '../../atlas/index.ts';
import { SHARE, SHARE_FAILED, SHARE_PREPARING, SHARE_SEND } from '../copy.ts';

export interface ShareState {
  status: 'preparing' | 'ready' | 'failed';
  file: File | null;
}

interface ShareControlProps {
  /** The export of this take, if one is in progress. */
  state: ShareState | null;
  onPrepare: () => void;
  onSend: (file: File) => void;
}

/** "Udostępnij", then "Przygotowuję plik…", then "Wyślij plik". */
export function ShareControl({ state, onPrepare, onSend }: ShareControlProps) {
  if (state?.status === 'preparing') return <Notice>{SHARE_PREPARING}</Notice>;
  if (state?.status === 'ready' && state.file) {
    const file = state.file;
    return (
      <Button variant="outline" onClick={() => onSend(file)}>
        {SHARE_SEND}
      </Button>
    );
  }
  return (
    <>
      <Button variant="outline" onClick={onPrepare}>
        {SHARE}
      </Button>
      {state?.status === 'failed' ? (
        <Notice role="alert" tone="warn">
          {SHARE_FAILED}
        </Notice>
      ) : null}
    </>
  );
}
