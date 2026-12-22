import {
  bpmLabel,
  GROUP_NOTE,
  NEEDS_HEADPHONES,
  NEEDS_HEADPHONES_OR_OFF,
  OUTPUT_LABEL,
  OUTPUT_NAMES,
  SPEAKER_NOTE,
  statusMessage,
  targetLabel,
  TITLE,
} from './copy.ts';
import type { BackingOutput, LiveTempo } from './types.ts';

interface TempoMeterProps {
  output: BackingOutput;
  /** The outputs this mode offers. */
  outputs: readonly BackingOutput[];
  onOutput: (output: BackingOutput) => void;
  /** The choice is fixed (a recording runs). */
  locked?: boolean;
  /** `null` before playing: only the choice is shown. */
  tempo: LiveTempo | null;
  /** The tempo set on the screen; `null` when it is not known. */
  targetBpm: number | null;
  /** Several players are heard together. */
  group?: boolean;
}

/** The tempo played now, the same in Graj, Dograj się and Razem. */
export function TempoMeter({ output, outputs, onOutput, locked = false, tempo, targetBpm, group = false }: TempoMeterProps) {
  const speaker = output === 'speaker';
  const reading = !speaker && tempo !== null ? tempo : null;
  return (
    <section aria-label={TITLE} className="poster-panel tempo-meter">
      {speaker && (
        <p>
          {SPEAKER_NOTE} {outputs.includes('off') ? NEEDS_HEADPHONES_OR_OFF : NEEDS_HEADPHONES}
        </p>
      )}
      {reading && (
        <div className="tempo-meter-reading">
          <span className="font-semibold">{TITLE}</span>
          {reading.bpm === null ? (
            <p role="status">{statusMessage(reading.status)}</p>
          ) : (
            // Not a live region: it changes every second.
            <strong data-testid="live-tempo">{bpmLabel(reading.bpm)}</strong>
          )}
          {targetBpm !== null && <span className="tempo-meter-target">{targetLabel(targetBpm)}</span>}
        </div>
      )}
      {group && !speaker && <p>{GROUP_NOTE}</p>}
      <div role="radiogroup" aria-label={OUTPUT_LABEL} className="tempo-meter-outputs">
        {outputs.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={output === option}
            disabled={locked}
            onClick={() => onOutput(option)}
          >
            {OUTPUT_NAMES[option]}
          </button>
        ))}
      </div>
    </section>
  );
}
