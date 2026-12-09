import { keyName, BPM_STEP, MAX_BPM, MAX_KEY, MIN_BPM, MIN_KEY } from '../graj/music/theory.ts';
import { STYLES, findStyle } from '../graj/repertoire/index.ts';
import { ActionList, Art, BeatBar, Button, ChoiceGroup, Field, Lead, Row, RowList, ScreenHeader, Stepper, TextInput, Notice } from '../atlas/index.ts';
import {
  BACK,
  barMessage,
  BEATS_LABEL,
  CHORD_LABEL,
  CODE_INVALID,
  CODE_LABEL,
  ENDED,
  FASTER,
  GETTING_READY,
  HAVE_CODE,
  INTRO,
  INTRO_KICKER,
  JOIN,
  JOINED_KICKER,
  JOINED_NOTE,
  KEY_DOWN,
  KEY_LABEL,
  KEY_UP,
  LOCKED_NOTE,
  NEXT_CHORD,
  OWN_ROOM,
  REJOIN,
  ROOM_KICKER,
  SLOWER,
  START,
  STOP_LABEL,
  STYLE_LABEL,
  SYNC_KICKER,
  TEMPO_LABEL,
  tempoLabel,
  TITLE,
  waitingMessage,
} from './copy.ts';
import type { RoomSettings } from './roomCode.ts';

/** Settings shown as text: the room of someone else, or the room while it plays. */
function SettingsRows({ room }: { room: RoomSettings }) {
  return (
    <RowList>
      <Row label={STYLE_LABEL} value={findStyle(room.styleId).label} valueTestId={`${STYLE_LABEL}-value`} />
      <Row label={TEMPO_LABEL} value={tempoLabel(room.bpm)} valueTestId={`${TEMPO_LABEL}-value`} />
      <Row label={KEY_LABEL} value={keyName(room.key)} valueTestId={`${KEY_LABEL}-value`} />
    </RowList>
  );
}

export interface TogetherAtlasProps {
  /** Which part of the flow the container is in. */
  stage: 'setup' | 'waiting' | 'playing' | 'ended';
  code: string;
  onBack: () => void;
  /** setup */
  joined: RoomSettings | null;
  style: string;
  bpm: number;
  musicKey: number;
  onStyle: (id: string) => void;
  onBpm: (bpm: number) => void;
  onKey: (key: number) => void;
  shareLabel: string;
  onShare: () => void;
  /** Present only where the share sheet is the main control and a plain copy is also possible. */
  copyLabel?: string;
  onCopy?: () => void;
  shareNote: string | null;
  onStart: () => void;
  onOwnRoom: () => void;
  codeInput: string;
  onCodeInput: (value: string) => void;
  onJoin: () => void;
  codeError: boolean;
  /** running session */
  startsInMs: number | null;
  chord: string | null;
  nextChord: string | null;
  bar: number;
  total: number;
  settings: RoomSettings | null;
  onStop: () => void;
}

/** Razem in the atlas look: the same states and controls as the poster view, atlas pieces only. */
export function TogetherAtlasView(props: TogetherAtlasProps) {
  const { stage, code } = props;
  const heading = <ScreenHeader id="together-title" title={TITLE} />;

  if (stage === 'ended') {
    return (
      <section aria-labelledby="together-title">
        {heading}
        <Art kicker={ROOM_KICKER} value={code}>
          <p role="status" className="m-0">
            {ENDED}
          </p>
        </Art>
        <ActionList>
          <Button onClick={props.onStart}>{REJOIN}</Button>
          <Button variant="outline" onClick={props.onBack}>
            {BACK}
          </Button>
        </ActionList>
      </section>
    );
  }

  if (stage === 'waiting' || stage === 'playing') {
    return (
      <section aria-labelledby="together-title">
        {heading}
        {stage === 'waiting' ? (
          <Art
            kicker={SYNC_KICKER}
            value={
              <span role="status" data-testid="waiting">
                {props.startsInMs === null ? GETTING_READY : waitingMessage(Math.max(1, Math.ceil(props.startsInMs / 1000)))}
              </span>
            }
          >
            <BeatBar current={null} label={BEATS_LABEL} />
          </Art>
        ) : (
          <Art kicker={CHORD_LABEL} value={<span data-testid="chord">{props.chord ?? '…'}</span>}>
            <p className="m-0">
              <span>{NEXT_CHORD}</span> <strong data-testid="next-chord">{props.nextChord ?? '…'}</strong>
            </p>
            <p data-testid="bar" className="m-0 mt-1">
              {barMessage(props.bar, props.total)}
            </p>
          </Art>
        )}
        <RowList>
          <Row label={CODE_LABEL} value={code} />
        </RowList>
        {props.settings ? <SettingsRows room={props.settings} /> : null}
        <Lead>{LOCKED_NOTE}</Lead>
        <ActionList>
          <Button onClick={props.onStop}>{STOP_LABEL}</Button>
        </ActionList>
      </section>
    );
  }

  const { joined } = props;
  return (
    <section aria-labelledby="together-title">
      {heading}
      <Art kicker={joined ? JOINED_KICKER : INTRO_KICKER} value={TITLE}>
        <p className="m-0">{INTRO}</p>
      </Art>

      {joined ? (
        <>
          <SettingsRows room={joined} />
          <Lead>{JOINED_NOTE}</Lead>
          <ActionList>
            <Button variant="outline" onClick={props.onOwnRoom}>
              {OWN_ROOM}
            </Button>
          </ActionList>
        </>
      ) : (
        <>
          <ChoiceGroup
            label={STYLE_LABEL}
            options={STYLES.map((option) => ({ value: option.id, label: option.label }))}
            value={props.style}
            onChange={props.onStyle}
            columns={3}
          />
          <Stepper
            label={TEMPO_LABEL}
            value={tempoLabel(props.bpm)}
            downLabel={SLOWER}
            upLabel={FASTER}
            onDown={() => props.onBpm(props.bpm - BPM_STEP)}
            onUp={() => props.onBpm(props.bpm + BPM_STEP)}
            downDisabled={props.bpm <= MIN_BPM}
            upDisabled={props.bpm >= MAX_BPM}
          />
          <Stepper
            label={KEY_LABEL}
            value={keyName(props.musicKey)}
            downLabel={KEY_DOWN}
            upLabel={KEY_UP}
            onDown={() => props.onKey(props.musicKey - 1)}
            onUp={() => props.onKey(props.musicKey + 1)}
            downDisabled={props.musicKey <= MIN_KEY}
            upDisabled={props.musicKey >= MAX_KEY}
          />
        </>
      )}

      <Art kicker={CODE_LABEL} value={<span data-testid="room-code">{code}</span>} />
      <ActionList>
        <Button variant="outline" onClick={props.onShare}>
          {props.shareLabel}
        </Button>
        {props.onCopy && props.copyLabel ? (
          <Button variant="outline" onClick={props.onCopy}>
            {props.copyLabel}
          </Button>
        ) : null}
      </ActionList>
      <Notice>{props.shareNote}</Notice>

      <ActionList>
        <Button onClick={props.onStart}>{START}</Button>
      </ActionList>

      {!joined && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            props.onJoin();
          }}
        >
          <Field label={HAVE_CODE} htmlFor="together-code" error={props.codeError ? CODE_INVALID : undefined}>
            <TextInput
              id="together-code"
              value={props.codeInput}
              onChange={(event) => props.onCodeInput(event.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              aria-invalid={props.codeError || undefined}
              aria-describedby={props.codeError ? 'together-code-error' : undefined}
            />
          </Field>
          <Button type="submit" variant="outline">
            {JOIN}
          </Button>
        </form>
      )}

      <ActionList>
        <Button variant="outline" onClick={props.onBack}>
          {BACK}
        </Button>
      </ActionList>
    </section>
  );
}
