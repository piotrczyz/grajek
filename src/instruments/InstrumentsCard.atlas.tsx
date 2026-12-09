import type { ReactNode } from 'react';
import { ActionList, Button, Disclosure, Lead, Notice, Row, RowList } from '../atlas/index.ts';
import { ADD_INSTRUMENT_BUTTON, INSTRUMENTS_TOGGLE, RETRY_BUTTON, RETRY_MESSAGE } from './copy.ts';

interface InstrumentsAtlasProps {
  open: boolean;
  onToggle: () => void;
  failed: boolean;
  onRetry: () => void;
  /** One line per instrument, already worded; present once the stats are read. */
  rows?: readonly { id: string; name: string; totals: string }[];
  /** The combined line, when there is more than one instrument. */
  combined?: string;
  /** The add form while adding, otherwise the button that opens it (absent at the maximum). */
  adding: boolean;
  canAdd: boolean;
  onAdd: () => void;
  form: ReactNode;
}

/** Atlas `instruments`: the toggle, the instruments with their totals and adding one. Stateless. */
export function InstrumentsAtlas({ open, onToggle, failed, onRetry, rows, combined, adding, canAdd, onAdd, form }: InstrumentsAtlasProps) {
  return (
    <section>
      <Disclosure summary={INSTRUMENTS_TOGGLE} open={open} onToggle={onToggle}>
        {failed ? (
          <>
            <Notice role="alert" tone="warn">
              {RETRY_MESSAGE}
            </Notice>
            <ActionList>
              <Button onClick={onRetry}>{RETRY_BUTTON}</Button>
            </ActionList>
          </>
        ) : null}
        {rows ? (
          <ul aria-label={INSTRUMENTS_TOGGLE}>
            {rows.map((row) => (
              <li key={row.id}>
                <RowList>
                  <Row label={row.name} value={row.totals} />
                </RowList>
              </li>
            ))}
          </ul>
        ) : null}
        {combined ? <Lead>{combined}</Lead> : null}
        {adding ? (
          form
        ) : canAdd ? (
          <ActionList>
            <Button onClick={onAdd}>{ADD_INSTRUMENT_BUTTON}</Button>
          </ActionList>
        ) : null}
      </Disclosure>
    </section>
  );
}
