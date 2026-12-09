import type { ChangeEvent } from 'react';
import { Button, InstrumentPicker, Notice, ScreenHeader } from '../atlas/index.ts';
import type { InstrumentChoice } from '../graj/instruments.ts';
import { BaseChoice } from './atlas/BaseChoice.tsx';
import { CountIn } from './atlas/CountIn.tsx';
import { RecordSetup, type Setup } from './atlas/RecordSetup.tsx';
import { Recording } from './atlas/Recording.tsx';
import { ShareControl, type ShareState } from './atlas/ShareControl.tsx';
import { TakesList } from './atlas/TakesList.tsx';
import { TakeView } from './atlas/TakeView.tsx';
import { TrackImport } from './atlas/TrackImport.tsx';
import {
  BACK,
  CHOOSE_INSTRUMENT,
  COUNT_IN,
  HEADPHONES_TIP,
  micFailedMessage,
  PLAY_FAILED,
  PREPARE_FAILED,
  PREPARING,
  RECORD,
  STOP_RECORDING,
  TITLE,
  TRACK_COUNT_IN,
} from './copy.ts';
import type { ImportFailure } from './importTrack.ts';
import type { TakeState } from './session.ts';
import type { Take, TakeBase } from './take.ts';
import type { Track } from './track.ts';

export interface DograjScreenAtlasProps {
  /** Instruments in display order; shown while no instrument is chosen. */
  instruments: readonly InstrumentChoice[];
  instrument: InstrumentChoice | null;
  onPickInstrument: (choice: InstrumentChoice) => void;
  onBack: () => void;
  baseKind: TakeBase['kind'];
  onBaseKind: (kind: TakeBase['kind']) => void;
  setup: Setup;
  onSetup: (setup: Setup) => void;
  view: TakeState | null;
  running: boolean;
  finished: boolean;
  /** Title of the base the take is recorded to. */
  baseTitle: string;
  /** Title of the chosen loaded recording, null when none is chosen or the base is the backing. */
  selectedTrackTitle: string | null;
  tracks: readonly Track[];
  takes: readonly Take[];
  takesOver: (trackId: string) => number;
  trackId: string | null;
  onSelectTrack: (id: string) => void;
  confirmingTrack: string | null;
  onAskDeleteTrack: (id: string) => void;
  onKeepTrack: () => void;
  onDeleteTrack: (id: string) => void;
  importing: boolean;
  importError: ImportFailure | null;
  onFile: (event: ChangeEvent<HTMLInputElement>) => void;
  confirming: string | null;
  onAskDelete: (id: string) => void;
  onKeep: () => void;
  onDelete: (id: string) => void;
  playing: string | null;
  playFailed: boolean;
  onListen: (id: string, take: Take, loadPcm: () => Promise<ArrayBuffer | null>) => void;
  loadAudio: (id: string) => Promise<ArrayBuffer | null>;
  shareState: (id: string) => ShareState | null;
  onPrepareShare: (id: string, take: Take, loadPcm: () => Promise<ArrayBuffer | null>) => void;
  onSendShare: (file: File) => void;
  onRecord: () => void;
  onStop: () => void;
  onAgain: () => void;
}

/** Atlas view of Dograj się: stateless, every state value and handler lives in `DograjScreen`. */
export function DograjScreenAtlas(props: DograjScreenAtlasProps) {
  const { instrument, view, running, finished, baseKind, baseTitle } = props;

  if (!instrument) {
    return (
      <section aria-labelledby="dograj-title">
        <InstrumentPicker
          titleId="dograj-title"
          title={TITLE}
          lead={CHOOSE_INSTRUMENT}
          choices={props.instruments}
          onChoose={(label) => {
            const choice = props.instruments.find((item) => item.label === label);
            if (choice) props.onPickInstrument(choice);
          }}
        >
          <Button variant="outline" onClick={props.onBack}>
            {BACK}
          </Button>
        </InstrumentPicker>
      </section>
    );
  }

  const showControls = !finished && !running;
  const chosenTrack = baseKind === 'track' && props.selectedTrackTitle !== null;
  const phase = view?.phase;
  const shareFor = (id: string, take: Take, loadPcm: () => Promise<ArrayBuffer | null>) => (
    <ShareControl
      state={props.shareState(id)}
      onPrepare={() => props.onPrepareShare(id, take, loadPcm)}
      onSend={props.onSendShare}
    />
  );

  return (
    <section aria-labelledby="dograj-title">
      <ScreenHeader id="dograj-title" title={chosenTrack ? `${TITLE}: ${props.selectedTrackTitle}` : TITLE} />

      {showControls && (
        <>
          <BaseChoice value={baseKind} onChange={props.onBaseKind} />
          {baseKind === 'backing' && (
            <RecordSetup instrument={instrument.name} setup={props.setup} onChange={props.onSetup} />
          )}
          {baseKind === 'track' && (
            <TrackImport
              tracks={props.tracks}
              takesOver={props.takesOver}
              trackId={props.trackId}
              onSelect={props.onSelectTrack}
              confirmingId={props.confirmingTrack}
              onAskDelete={props.onAskDeleteTrack}
              onKeep={props.onKeepTrack}
              onDelete={props.onDeleteTrack}
              importing={props.importing}
              importError={props.importError}
              onFile={props.onFile}
            />
          )}
          <Notice>{HEADPHONES_TIP}</Notice>
        </>
      )}

      {running && view && (phase === 'preparing' || phase === 'count-in') && (
        <>
          <CountIn
            instrument={instrument.name}
            baseTitle={baseTitle}
            message={phase === 'preparing' ? PREPARING : baseKind === 'track' ? TRACK_COUNT_IN : COUNT_IN}
          />
          <Button onClick={props.onStop}>{STOP_RECORDING}</Button>
        </>
      )}
      {running && view && (phase === 'recording' || phase === 'finishing') && (
        <Recording
          instrument={instrument.name}
          baseTitle={baseTitle}
          phase={phase}
          elapsedMs={view.elapsedMs}
          onStop={props.onStop}
        />
      )}

      {phase === 'mic-failed' && (
        <Notice role="alert" tone="warn">
          {micFailedMessage(view?.micError ?? 'other')}
        </Notice>
      )}
      {phase === 'prepare-failed' && (
        <Notice role="alert" tone="warn">
          {PREPARE_FAILED}
        </Notice>
      )}

      {finished && view && (
        <TakeView
          result={view.result}
          take={view.take && view.pcm ? view.take : null}
          baseTitle={baseTitle}
          playing={props.playing === 'current'}
          onListen={() => {
            const pcm = view.pcm;
            if (view.take && pcm) props.onListen('current', view.take, () => Promise.resolve(pcm));
          }}
          share={
            view.take && view.pcm
              ? shareFor('current', view.take, () => Promise.resolve(view.pcm))
              : null
          }
          onAgain={props.onAgain}
        />
      )}

      {showControls && (
        <Button onClick={props.onRecord} disabled={baseKind === 'track' && !chosenTrack}>
          {RECORD}
        </Button>
      )}

      {props.playFailed && (
        <Notice role="alert" tone="warn">
          {PLAY_FAILED}
        </Notice>
      )}

      {showControls && (
        <TakesList
          takes={props.takes}
          playingId={props.playing}
          confirmingId={props.confirming}
          onListen={(take) => props.onListen(take.id, take, () => props.loadAudio(take.id))}
          onAskDelete={props.onAskDelete}
          onKeep={props.onKeep}
          onDelete={props.onDelete}
          shareFor={(take) => shareFor(take.id, take, () => props.loadAudio(take.id))}
        />
      )}

      {!running && (
        <Button variant="outline" onClick={props.onBack}>
          {BACK}
        </Button>
      )}
    </section>
  );
}
