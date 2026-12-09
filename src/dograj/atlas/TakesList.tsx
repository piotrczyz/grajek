import type { ReactNode } from 'react';
import { findStyle } from '../../graj/repertoire/index.ts';
import { ActionList, Button, Notice, Panel, ScreenHeader } from '../../atlas/index.ts';
import {
  DELETE,
  DELETE_CONFIRM,
  DELETE_KEEP,
  LISTEN,
  NO_TAKES,
  STOP_LISTENING,
  takeLength,
  takeSummary,
  TAKES_TITLE,
  trackTakeSummary,
} from '../copy.ts';
import type { Take } from '../take.ts';

interface TakesListProps {
  takes: readonly Take[];
  playingId: string | null;
  confirmingId: string | null;
  onListen: (take: Take) => void;
  onAskDelete: (id: string) => void;
  onKeep: () => void;
  onDelete: (id: string) => void;
  /** The share control of one take. */
  shareFor: (take: Take) => ReactNode;
}

const summary = (take: Take) => {
  const date = new Date(take.createdAt).toLocaleDateString('pl-PL');
  const line =
    take.base.kind === 'backing'
      ? takeSummary(date, findStyle(take.base.styleId).label, take.base.bpm, take.instrument)
      : trackTakeSummary(date, take.base.title, take.instrument);
  return `${line} · ${takeLength(take.durationMs)}`;
};

/** The takes kept on the phone. */
export function TakesList({
  takes,
  playingId,
  confirmingId,
  onListen,
  onAskDelete,
  onKeep,
  onDelete,
  shareFor,
}: TakesListProps) {
  return (
    <section aria-labelledby="takes-title">
      <ScreenHeader id="takes-title" level={2} kicker="" title={TAKES_TITLE} />
      {takes.length === 0 ? <Notice>{NO_TAKES}</Notice> : null}
      <ul>
        {takes.map((take) => (
          <li key={take.id}>
            <Panel tone="plain">
              <p>{summary(take)}</p>
              <ActionList>
                <Button variant="outline" onClick={() => onListen(take)}>
                  {playingId === take.id ? STOP_LISTENING : LISTEN}
                </Button>
                {shareFor(take)}
                {confirmingId === take.id ? (
                  <>
                    <Button onClick={() => onDelete(take.id)}>{DELETE_CONFIRM}</Button>
                    <Button variant="outline" onClick={onKeep}>
                      {DELETE_KEEP}
                    </Button>
                  </>
                ) : (
                  <Button variant="outline" onClick={() => onAskDelete(take.id)}>
                    {DELETE}
                  </Button>
                )}
              </ActionList>
            </Panel>
          </li>
        ))}
      </ul>
    </section>
  );
}
