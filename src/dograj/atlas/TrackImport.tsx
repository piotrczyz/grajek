import { useRef, type ChangeEvent } from 'react';
import { ActionList, Button, ChoiceGroup, Notice, ScreenHeader } from '../../atlas/index.ts';
import {
  DELETE_CONFIRM,
  DELETE_KEEP,
  DELETE_TRACK_LABEL,
  deleteTrackConfirm,
  IMPORT_ERRORS,
  LOAD_TRACK,
  LOADING_TRACK,
  NO_TRACKS,
  takeLength,
  TRACKS_TITLE,
} from '../copy.ts';
import type { ImportFailure } from '../importTrack.ts';
import type { Track } from '../track.ts';

interface TrackImportProps {
  tracks: readonly Track[];
  /** How many takes were recorded over a loaded recording. */
  takesOver: (trackId: string) => number;
  trackId: string | null;
  onSelect: (id: string) => void;
  confirmingId: string | null;
  onAskDelete: (id: string) => void;
  onKeep: () => void;
  onDelete: (id: string) => void;
  importing: boolean;
  importError: ImportFailure | null;
  onFile: (event: ChangeEvent<HTMLInputElement>) => void;
}

/** Recordings loaded from other people: choose one, load a new file, delete one. */
export function TrackImport({
  tracks,
  takesOver,
  trackId,
  onSelect,
  confirmingId,
  onAskDelete,
  onKeep,
  onDelete,
  importing,
  importError,
  onFile,
}: TrackImportProps) {
  const fileInput = useRef<HTMLInputElement | null>(null);
  const confirming = tracks.find((item) => item.id === confirmingId) ?? null;
  return (
    <section aria-labelledby="tracks-title">
      <ScreenHeader id="tracks-title" level={2} kicker="" title={TRACKS_TITLE} />
      {tracks.length === 0 ? <Notice>{NO_TRACKS}</Notice> : null}
      {tracks.length > 0 ? (
        <ChoiceGroup
          label={TRACKS_TITLE}
          labelHidden
          columns={1}
          options={tracks.map((item) => ({ value: item.id, label: `${item.title} · ${takeLength(item.durationMs)}` }))}
          value={trackId}
          onChange={onSelect}
        />
      ) : null}
      <ActionList>
        {tracks.map((item) => (
          <Button key={item.id} variant="outline" onClick={() => onAskDelete(item.id)}>
            {DELETE_TRACK_LABEL(item.title)}
          </Button>
        ))}
      </ActionList>
      {confirming ? (
        <div role="group" aria-label={DELETE_TRACK_LABEL(confirming.title)}>
          <Notice tone="warn">{deleteTrackConfirm(takesOver(confirming.id))}</Notice>
          <ActionList>
            <Button onClick={() => onDelete(confirming.id)}>{DELETE_CONFIRM}</Button>
            <Button variant="outline" onClick={onKeep}>
              {DELETE_KEEP}
            </Button>
          </ActionList>
        </div>
      ) : null}
      <input
        ref={fileInput}
        type="file"
        accept="audio/*"
        data-testid="track-file"
        tabIndex={-1}
        aria-hidden="true"
        hidden
        onChange={onFile}
      />
      <Button variant="outline" disabled={importing} onClick={() => fileInput.current?.click()}>
        {importing ? LOADING_TRACK : LOAD_TRACK}
      </Button>
      {importError ? <Notice role="alert" tone="warn">{IMPORT_ERRORS[importError]}</Notice> : null}
    </section>
  );
}
