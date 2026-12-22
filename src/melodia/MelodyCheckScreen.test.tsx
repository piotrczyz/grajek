import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProfileStore } from '../profile/index.ts';
import { MicError } from '../spike-nuty/audio/mic.ts';
import { midiToHz, type PitchFrame } from '../spike-nuty/logic/index.ts';
import { GRADE_MARKS, type AlignedBar } from '../spike-nuty/staffModel.ts';
import { CHECK_MELODIES } from './melodyCheck.ts';
import MelodyCheckScreen from './MelodyCheckScreen.tsx';

// jsdom has no Web Audio: the spike audio modules are mocked.
const audio = vi.hoisted(() => {
  const suspend = () => Promise.resolve();
  return {
    openMic: vi.fn(),
    micStop: vi.fn(),
    metronomeStop: vi.fn(),
    staffBars: [] as AlignedBar[][],
    frames: [] as PitchFrame[],
    ctx: { currentTime: 0, resume: () => Promise.resolve(), suspend },
  };
});

vi.mock('../spike-nuty/audio/mic.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../spike-nuty/audio/mic.ts')>()),
  createAudioContext: () => audio.ctx,
  openMic: audio.openMic,
}));
vi.mock('../spike-nuty/audio/metronome.ts', () => ({
  createMetronome: () => ({
    start: () => 0,
    stop: audio.metronomeStop,
    clickTimesMs: () => [],
    onBeat: () => undefined,
  }),
}));
vi.mock('../spike-nuty/audio/pitchTracker.ts', () => ({
  createPitchTracker: () => ({ frames: () => audio.frames, latest: () => null, stop: () => undefined, latencyMs: 0 }),
}));
vi.mock('../spike-nuty/Staff.tsx', () => ({
  Staff: ({ bars }: { bars: AlignedBar[] }) => {
    audio.staffBars.push(bars);
    return <div data-testid="staff" />;
  },
}));

const noProfile = { load: () => Promise.resolve(null) } as unknown as ProfileStore;

beforeEach(() => {
  audio.openMic.mockReset();
  audio.micStop.mockClear();
  audio.metronomeStop.mockClear();
  audio.frames = [];
  audio.staffBars = [];
});
afterEach(() => {
  vi.useRealTimers();
});

/** Frames of a C instrument playing the first melody exactly at 60 BPM. */
function framesOfMelody(): PitchFrame[] {
  const eighth = 500;
  const melody = CHECK_MELODIES[0];
  const last = melody.notes.at(-1)!;
  const end = (last.startEighth + last.durationEighths) * eighth;
  const frames: PitchFrame[] = [];
  for (let t = 0; t < end; t += 20) {
    const note = melody.notes.find(
      (n) => t >= n.startEighth * eighth && t < (n.startEighth + n.durationEighths) * eighth - 60,
    );
    frames.push(
      note
        ? { timeMs: t, hz: midiToHz(note.midi), clarity: 0.99, levelDb: -20 }
        : { timeMs: t, hz: null, clarity: 0, levelDb: -90 },
    );
  }
  return frames;
}

function renderScreen(onBack = vi.fn()) {
  const view = render(<MelodyCheckScreen onBack={onBack} profileStore={noProfile} />);
  return { onBack, ...view };
}

const chooseInstrument = (name = /Pianino/) => fireEvent.click(screen.getByRole('button', { name }));

async function recordAndStop() {
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Stop' }));
}

describe('MelodyCheckScreen', () => {
  it('asks what the player plays, with the Graj grid minus Perkusja', () => {
    renderScreen();
    expect(screen.getByRole('heading', { name: 'Sprawdź melodię' })).toBeInTheDocument();
    expect(screen.getByText('Na czym grasz?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pianino/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Trąbka/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Perkusja/ })).not.toBeInTheDocument();
  });

  it('shows the melody on the staff with the two melodies and a Start button after choosing an instrument', () => {
    renderScreen();
    chooseInstrument();
    expect(screen.getByTestId('staff')).toBeInTheDocument();
    expect(audio.staffBars.at(-1)!.every((bar) => bar.played === null)).toBe(true);
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: 'Wlazł kotek na płotek' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Panie Janie' }));
    expect(screen.getByRole('radio', { name: 'Panie Janie' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
  });

  it('describes a faithful playing in words, without a percent, and offers the next steps', async () => {
    audio.openMic.mockResolvedValue({ source: {}, stop: audio.micStop });
    audio.frames = framesOfMelody();
    renderScreen();
    chooseInstrument();
    await recordAndStop();
    const n = CHECK_MELODIES[0].notes.length;
    expect(await screen.findByText(`Zgodnie z nutami: ${n} z ${n}.`)).toBeInTheDocument();
    expect(screen.getByText('Wszystkie nuty zgodne z nutami. Brawo!')).toBeInTheDocument();
    for (const mark of Object.values(GRADE_MARKS)) expect(screen.getByText(mark)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/%|Wynik/);
    expect(audio.staffBars.at(-1)!.every((bar) => bar.played !== null)).toBe(true);
    expect(audio.micStop).toHaveBeenCalled();
    expect(audio.metronomeStop).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Zagraj jeszcze raz' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Zmień melodię' }));
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.queryByText(`Zgodnie z nutami: ${n} z ${n}.`)).not.toBeInTheDocument();
  });

  it('lists the differing notes with their number and what happened', async () => {
    audio.openMic.mockResolvedValue({ source: {}, stop: audio.micStop });
    // The first part of the melody only: the rest was not played.
    audio.frames = framesOfMelody().slice(0, 60);
    renderScreen();
    chooseInstrument();
    await recordAndStop();
    expect(await screen.findByText(/^Zgodnie z nutami: \d+ z \d+\./)).toBeInTheDocument();
    expect(screen.getByText('Nuty, które wyszły inaczej')).toBeInTheDocument();
    expect(screen.getAllByText(/^Nuta \d+, [A-H]\w*\d: nie było jej$/).length).toBeGreaterThan(0);
  });

  it('says it could not recognize the playing when nothing was heard, and lists no wrong notes', async () => {
    audio.openMic.mockResolvedValue({ source: {}, stop: audio.micStop });
    audio.frames = [];
    renderScreen();
    chooseInstrument();
    await recordAndStop();
    expect(await screen.findByText(/Nie udało się rozpoznać/)).toBeInTheDocument();
    expect(screen.getByText(/bliżej telefonu/)).toBeInTheDocument();
    expect(screen.queryByText(/Zgodnie z nutami/)).not.toBeInTheDocument();
    expect(screen.queryByText('Nuty, które wyszły inaczej')).not.toBeInTheDocument();
  });

  it('explains a denied microphone and offers a retry', async () => {
    audio.openMic.mockRejectedValue(new MicError('denied'));
    renderScreen();
    chooseInstrument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie mam dostępu do mikrofonu');
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeInTheDocument();
  });

  it('counts down the prep time after Start', async () => {
    vi.useFakeTimers();
    audio.openMic.mockResolvedValue({ source: {}, stop: audio.micStop });
    renderScreen();
    chooseInstrument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    await act(async () => {
      for (let i = 0; i < 5; i += 1) await Promise.resolve();
    });
    expect(screen.getByText('Przygotuj się…')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
  });

  it('releases the microphone and the metronome when the screen is left while recording', async () => {
    audio.openMic.mockResolvedValue({ source: {}, stop: audio.micStop });
    const { unmount } = renderScreen();
    chooseInstrument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    await screen.findByRole('button', { name: 'Stop' });
    unmount();
    expect(audio.micStop).toHaveBeenCalled();
    expect(audio.metronomeStop).toHaveBeenCalled();
  });

  it('releases a microphone that was granted after the screen was left', async () => {
    let grant: (mic: unknown) => void = () => undefined;
    audio.openMic.mockReturnValue(new Promise((resolve) => (grant = resolve)));
    const { unmount } = renderScreen();
    chooseInstrument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    unmount();
    await act(async () => {
      grant({ source: {}, stop: audio.micStop });
    });
    expect(audio.micStop).toHaveBeenCalled();
  });

  it('goes back with Wróć', () => {
    const { onBack } = renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
