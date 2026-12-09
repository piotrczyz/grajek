import type { ReactNode, Ref } from 'react';
import { liveTimes, HEARD, NO_PLAYING, SAVE_AGAIN, SAVE_FAILED, savedMessage, WAITING } from '../played-minutes/index.ts';
import { SnapshotCard } from '../snapshot/index.ts';
import {
  ActionList,
  Art,
  Button,
  ChoiceGroup,
  InstrumentPicker,
  Lead,
  Notes,
  Notice,
  ScreenHeader,
  Stepper,
} from '../atlas/index.ts';
import {
  AGAIN,
  BACK,
  CHECK_MELODY,
  CHOOSE_INSTRUMENT,
  CHORD_LABEL,
  FASTER,
  GAME_LISTEN,
  GAME_NO_WRONG,
  GAME_START,
  GAME_STOP,
  GAME_YOUR_TURN,
  HINT_EXTRAS_LABEL,
  HINT_HEADING,
  HINT_NO_WRONG,
  HINT_TONES_LABEL,
  HINT_UNKNOWN,
  HINT_UNPITCHED,
  hintKeyLine,
  KEY_DOWN,
  KEY_LABEL,
  KEY_UP,
  MINUTES_NOT_COUNTED,
  micOffMessage,
  OPENING_MIC,
  SAVING,
  SLOWER,
  STOP_LABEL,
  STYLE_LABEL,
  TEMPO_LABEL,
  tempoLabel,
  TITLE,
} from './copy.ts';
import type { ChordHint } from './hints/index.ts';
import type { InstrumentChoice } from './instruments.ts';
import { keyName, BPM_STEP, MAX_BPM, MAX_KEY, MIN_BPM, MIN_KEY } from './music/theory.ts';
import { DEFAULT_PIECE, STYLES } from './repertoire/index.ts';
import type { GrajSession, GrajState } from './session.ts';

interface GrajAtlasProps {
  /** The instruments in display order (profile instruments first). */
  choices: readonly InstrumentChoice[];
  session: GrajSession | null;
  view: GrajState | null;
  instrument: string;
  onChoose: (choice: InstrumentChoice) => void;
  onCheckMelody?: () => void;
  onBack: () => void;
  /** Ends the running session and returns to the instrument step. */
  onReset: () => void;
  /** Scrolled into view by the container when the session ends. */
  sectionRef?: Ref<HTMLElement>;
}

function Hint({ hint, instrument }: { hint: ChordHint | null; instrument: string }) {
  if (!hint) return null;
  return (
    <section aria-labelledby="hint-title">
      <ScreenHeader id="hint-title" level={2} kicker="" title={HINT_HEADING} />
      {hint.kind === 'unpitched' ? (
        <Lead>{HINT_UNPITCHED}</Lead>
      ) : (
        <>
          <Lead>{HINT_TONES_LABEL}</Lead>
          <Notes data-testid="hint-tones" items={hint.tones} />
          <Lead>{HINT_EXTRAS_LABEL}</Lead>
          <Notes data-testid="hint-extras" items={hint.extras} />
          {hint.transposed && (
            <Notice data-testid="hint-key">{hintKeyLine(instrument, hint.writtenKey, hint.tuning)}</Notice>
          )}
          {!hint.known && <Lead>{HINT_UNKNOWN}</Lead>}
        </>
      )}
      <Lead>{HINT_NO_WRONG}</Lead>
    </section>
  );
}

function micStatus(view: GrajState): ReactNode {
  if (view.mic === 'pending') return OPENING_MIC;
  if (view.mic === 'listening') {
    return (
      <>
        <strong>{view.heard ? HEARD : WAITING}</strong> {liveTimes(view.playedMs, view.elapsedMs)}
      </>
    );
  }
  return micOffMessage(view.mic as 'denied' | 'unavailable' | 'failed');
}

/** The atlas view of Graj: instrument step, playing (play / mix / listen / answer) and the ended step. */
export function GrajAtlasView({ choices, session, view, instrument, onChoose, onCheckMelody, onBack, onReset, sectionRef }: GrajAtlasProps) {
  if (!session || !view) {
    return (
      <section aria-labelledby="graj-title">
        <InstrumentPicker
          titleId="graj-title"
          title={TITLE}
          lead={CHOOSE_INSTRUMENT} choices={choices}
          onChoose={(label) => {
            const choice = choices.find((candidate) => candidate.label === label);
            if (choice) onChoose(choice);
          }}
        />
        <ActionList>
          {onCheckMelody && (
            <Button variant="outline" onClick={onCheckMelody}>
              {CHECK_MELODY}
            </Button>
          )}
          <Button variant="outline" onClick={onBack}>
            {BACK}
          </Button>
        </ActionList>
      </section>
    );
  }

  const micOff = view.mic === 'denied' || view.mic === 'unavailable' || view.mic === 'failed';

  if (view.phase === 'ended') {
    const endMessage =
      view.result === 'saving'
        ? SAVING
        : view.result === 'saved'
          ? savedMessage(view.playedMs)
          : view.result === 'no-playing'
            ? micOff
              ? MINUTES_NOT_COUNTED
              : NO_PLAYING
            : null;
    return (
      <section ref={sectionRef} aria-labelledby={view.snapshot ? undefined : 'graj-title'}>
        {!view.snapshot && <ScreenHeader id="graj-title" title={TITLE} />}
        <Notice live>{endMessage}</Notice>
        {view.result === 'save-failed' && (
          <>
            <Notice tone="warn" role="alert">
              {SAVE_FAILED}
            </Notice>
            <Button variant="outline" onClick={() => session.retrySave()}>
              {SAVE_AGAIN}
            </Button>
          </>
        )}
        {view.snapshot && <SnapshotCard snapshot={view.snapshot} playedMs={view.playedMs} />}
        <ActionList>
          <Button onClick={onReset}>{AGAIN}</Button>
          {view.snapshot && (
            <Button variant="outline" onClick={onBack}>
              {BACK}
            </Button>
          )}
        </ActionList>
      </section>
    );
  }

  const { settings } = view;
  return (
    <section ref={sectionRef} aria-labelledby="graj-title">
      <ScreenHeader id="graj-title" title={TITLE} />
      <Lead>
        {DEFAULT_PIECE.title} · {DEFAULT_PIECE.origin}
      </Lead>
      <Notice live>{micStatus(view)}</Notice>
      <Art kicker={CHORD_LABEL} value={<span key={view.chord} data-testid="chord">{view.chord ?? '…'}</span>}>
        {view.nextChord ? <span>potem {view.nextChord}</span> : null}
      </Art>

      <Hint hint={view.hint} instrument={instrument} />

      <ChoiceGroup
        label={STYLE_LABEL}
        columns={3}
        options={STYLES.map((style) => ({ value: style.id, label: style.label }))}
        value={settings.styleId}
        onChange={(styleId) => session.setStyle(styleId)}
      />
      <Stepper
        label={TEMPO_LABEL}
        value={tempoLabel(settings.bpm)}
        downLabel={SLOWER}
        upLabel={FASTER}
        onDown={() => session.setTempo(settings.bpm - BPM_STEP)}
        onUp={() => session.setTempo(settings.bpm + BPM_STEP)}
        downDisabled={settings.bpm <= MIN_BPM}
        upDisabled={settings.bpm >= MAX_BPM}
      />
      <Stepper
        label={KEY_LABEL}
        value={keyName(settings.key)}
        downLabel={KEY_DOWN}
        upLabel={KEY_UP}
        onDown={() => session.setKey(settings.key - 1)}
        onUp={() => session.setKey(settings.key + 1)}
        downDisabled={settings.key <= MIN_KEY}
        upDisabled={settings.key >= MAX_KEY}
      />

      {view.game.on && (
        <>
          <Art
            kicker={GAME_START}
            role="status"
            data-testid="answer-turn"
            value={view.game.turn === 'answer' ? GAME_YOUR_TURN : GAME_LISTEN}
          />
          <Lead>{GAME_NO_WRONG}</Lead>
        </>
      )}

      <ActionList>
        <Button variant="outline" aria-pressed={view.game.on} onClick={() => session.setGame(!view.game.on)}>
          {view.game.on ? GAME_STOP : GAME_START}
        </Button>
        <Button onClick={() => session.stop()}>{STOP_LABEL}</Button>
        {onCheckMelody && (
          <Button variant="outline" onClick={onCheckMelody}>
            {CHECK_MELODY}
          </Button>
        )}
        <Button
          variant="outline"
          onClick={() => {
            onReset();
            onBack();
          }}
        >
          {BACK}
        </Button>
      </ActionList>
    </section>
  );
}
