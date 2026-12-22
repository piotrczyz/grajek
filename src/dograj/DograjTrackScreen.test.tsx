import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProfileStore } from '../profile/index.ts';
import { DograjScreen } from './DograjScreen.tsx';
import type { ImportResult } from './importTrack.ts';
import { NO_TEMPO } from '../tempo/index.ts';
import type { Playback } from './playback.ts';
import type { startTake, TakeSession, TakeState } from './session.ts';
import type { Take } from './take.ts';
import type { TakeStore } from './takeStore.ts';
import type { Track } from './track.ts';
import type { TrackStore } from './trackStore.ts';

afterEach(() => cleanup());

const noProfile = { load: () => Promise.resolve(null) } as unknown as ProfileStore;

function baseState(over: Partial<TakeState> = {}): TakeState {
  return {
    phase: 'recording',
    elapsedMs: 4000,
    result: null,
    take: null,
    pcm: null,
    micError: null,
    playedMs: 0,
    tempo: NO_TEMPO,
    ...over,
  };
}

function fakeSession(initial: Partial<TakeState> = {}) {
  const state = baseState(initial);
  const session: TakeSession = {
    state: () => state,
    subscribe(cb) {
      cb(state);
      return () => {};
    },
    stop: vi.fn(),
  };
  return session;
}

const track = (id: string, title: string, importedAt: string): Track => ({
  id,
  title,
  importedAt,
  durationMs: 65_000,
  mimeType: 'audio/mpeg',
});

function trackTake(id: string, trackId: string, title: string): Take {
  return {
    id,
    createdAt: '2026-12-05T10:00:00.000Z',
    day: '2026-12-05',
    instrument: 'Gitara',
    base: { kind: 'track', trackId, title },
    durationMs: 30_000,
    sampleRate: 48000,
    alignMs: 80,
  };
}

function fakeTakeStore(initial: Take[] = []) {
  let rows = [...initial];
  const store: TakeStore = {
    save: vi.fn(() => Promise.resolve()),
    list: vi.fn(() => Promise.resolve([...rows])),
    loadAudio: vi.fn(() => Promise.resolve(new ArrayBuffer(4))),
    remove: vi.fn((id: string) => {
      rows = rows.filter((t) => t.id !== id);
      return Promise.resolve();
    }),
  };
  return { store, drop: (trackId: string) => (rows = rows.filter((t) => !(t.base.kind === 'track' && t.base.trackId === trackId))) };
}

function fakeTrackStore(initial: Track[], onRemove: (id: string) => void = () => {}) {
  let rows = [...initial];
  const store: TrackStore = {
    save: vi.fn(() => Promise.resolve()),
    list: vi.fn(() => Promise.resolve([...rows])),
    loadAudio: vi.fn(() => Promise.resolve(new ArrayBuffer(4))),
    remove: vi.fn((id: string) => {
      rows = rows.filter((t) => t.id !== id);
      onRemove(id);
      return Promise.resolve();
    }),
  };
  return { store, add: (t: Track) => (rows = [t, ...rows]) };
}

interface Options {
  tracks?: Track[];
  takes?: Take[];
  initial?: Partial<TakeState>;
  importTrack?: (file: File) => Promise<ImportResult>;
  share?: ReturnType<typeof vi.fn>;
}

function setup(options: Options = {}) {
  const session = fakeSession(options.initial);
  const start = vi.fn<typeof startTake>(() => session);
  const playback: Playback = { stop: vi.fn(), ended: new Promise<void>(() => {}) };
  const play = vi.fn(() => playback);
  const takes = fakeTakeStore(options.takes);
  const tracks = fakeTrackStore(options.tracks ?? [], takes.drop);
  const mixdown = vi.fn(async () => ({ samples: new Float32Array(100), sampleRate: 22_050 }));
  const share = options.share ?? vi.fn(async () => 'shared' as const);
  const importTrack = options.importTrack ?? vi.fn(async (): Promise<ImportResult> => ({ ok: false, reason: 'unreadable' }));
  render(
    <DograjScreen
      onBack={vi.fn()}
      profileStore={noProfile}
      takeStore={takes.store}
      trackStore={tracks.store}
      playSessionStore={{} as never}
      importTrack={importTrack}
      mixdown={mixdown as never}
      share={share as never}
      start={start}
      play={play}
    />,
  );
  return { start, play, takes, tracks, mixdown, share, importTrack };
}

const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const pickBase = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const chooseFile = (file: File) => {
  const input = screen.getByTestId('track-file') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
};
const mp3 = () => new File(['x'], 'Sto lat.mp3', { type: 'audio/mpeg' });

describe('DograjScreen base choice', () => {
  it('keeps the backing view by default: no tracks section and no extra list items', async () => {
    setup({ tracks: [track('k1', 'Sto lat', '2026-12-01T10:00:00.000Z')] });
    tap('Gitara');
    expect(screen.getByRole('radiogroup', { name: 'Do czego nagrywasz?' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Do podkładu' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radiogroup', { name: 'Styl' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Wczytaj nagranie' })).toBeNull();
    expect(screen.queryByText('Nagrania od innych')).toBeNull();
    expect(await screen.findByText('Nie masz jeszcze nagrań.')).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('shows the empty recordings text and the load button after switching to Do nagrania', () => {
    setup();
    tap('Gitara');
    pickBase('Do nagrania');
    expect(screen.queryByRole('radiogroup', { name: 'Styl' })).toBeNull();
    expect(screen.getByText(/Nie masz jeszcze wczytanych nagrań/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Wczytaj nagranie' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeDisabled();
  });

  it('lists the loaded recordings newest first with title and length', async () => {
    setup({
      tracks: [track('k2', 'Nowe', '2026-12-03T10:00:00.000Z'), track('k1', 'Stare', '2026-12-01T10:00:00.000Z')],
    });
    tap('Gitara');
    pickBase('Do nagrania');
    const radios = await screen.findAllByRole('radio', { name: /· 1:05/ });
    expect(radios.map((r) => r.textContent)).toEqual(['Nowe · 1:05', 'Stare · 1:05']);
  });
});

describe('DograjScreen import', () => {
  it('adds and selects the imported track', async () => {
    const added = track('k9', 'Sto lat', '2026-12-08T10:00:00.000Z');
    const harness = setup({
      importTrack: async () => {
        harnessAdd(added);
        return { ok: true, track: added };
      },
    });
    const harnessAdd = harness.tracks.add;
    tap('Gitara');
    pickBase('Do nagrania');
    chooseFile(mp3());
    const radio = await screen.findByRole('radio', { name: /Sto lat/ });
    await waitFor(() => expect(radio).toHaveAttribute('aria-checked', 'true'));
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeEnabled();
    expect(screen.getByRole('heading', { name: 'Dograj się: Sto lat' })).toBeInTheDocument();
  });

  it('shows Wczytuję… and disables the button while importing', async () => {
    let finish: (r: ImportResult) => void = () => {};
    setup({ importTrack: () => new Promise<ImportResult>((resolve) => (finish = resolve)) });
    tap('Gitara');
    pickBase('Do nagrania');
    chooseFile(mp3());
    expect(await screen.findByRole('button', { name: 'Wczytuję…' })).toBeDisabled();
    await act(async () => finish({ ok: false, reason: 'too-short' }));
    expect(screen.getByRole('button', { name: 'Wczytaj nagranie' })).toBeEnabled();
  });

  it.each([
    ['too-big', /za duży/],
    ['unreadable', /Zapisz go najpierw na telefonie/],
    ['too-long', /dłuższe niż 5 minut/],
    ['too-short', /krótsze niż 2 sekundy/],
    ['save-failed', /Nie udało się zapisać/],
  ] as const)('shows a plain message for %s', async (reason, text) => {
    setup({ importTrack: async () => ({ ok: false, reason }) });
    tap('Gitara');
    pickBase('Do nagrania');
    chooseFile(mp3());
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeDisabled();
  });

  it('does nothing when the picker is closed without a file', () => {
    const { importTrack } = setup();
    tap('Gitara');
    pickBase('Do nagrania');
    fireEvent.change(screen.getByTestId('track-file'), { target: { files: [] } });
    expect(importTrack).not.toHaveBeenCalled();
  });
});

describe('DograjScreen recording over a recording', () => {
  it('starts a take with the track base and says Zaraz start in the lead', async () => {
    const { start } = setup({
      tracks: [track('k1', 'Sto lat', '2026-12-01T10:00:00.000Z')],
      initial: { phase: 'count-in' },
    });
    tap('Gitara');
    pickBase('Do nagrania');
    fireEvent.click(await screen.findByRole('radio', { name: /Sto lat/ }));
    tap('Nagrywaj');
    expect(start).toHaveBeenCalledTimes(1);
    expect(start.mock.calls[0][0]).toMatchObject({
      instrument: 'Gitara',
      base: { kind: 'track', trackId: 'k1', title: 'Sto lat' },
    });
    expect(screen.getByText('Zaraz start…')).toBeInTheDocument();
    expect(screen.queryByText('Odliczam jeden takt…')).toBeNull();
  });

  it('shows a take over a recording with its title instead of style and tempo', async () => {
    setup({ takes: [trackTake('t1', 'k1', 'Sto lat')] });
    tap('Gitara');
    const item = await screen.findByRole('listitem');
    expect(item).toHaveTextContent('Sto lat');
    expect(item).toHaveTextContent('Gitara');
    expect(item).not.toHaveTextContent('BPM');
  });
});

describe('DograjScreen deleting a recording', () => {
  it('asks first, names the takes that go with it, then removes it', async () => {
    const { tracks, takes } = setup({
      tracks: [track('k1', 'Sto lat', '2026-12-01T10:00:00.000Z')],
      takes: [trackTake('t1', 'k1', 'Sto lat')],
    });
    tap('Gitara');
    pickBase('Do nagrania');
    await screen.findByRole('radio', { name: /Sto lat/ });
    await screen.findByRole('listitem');
    tap('Usuń nagranie Sto lat');
    expect(tracks.store.remove).not.toHaveBeenCalled();
    const group = screen.getByRole('group', { name: 'Usuń nagranie Sto lat' });
    expect(group).toHaveTextContent('znikną też twoje nagrania');
    fireEvent.click(within(group).getByRole('button', { name: 'Tak, usuń' }));
    expect(tracks.store.remove).toHaveBeenCalledWith('k1');
    await waitFor(() => expect(screen.queryByRole('radio', { name: /Sto lat/ })).toBeNull());
    await waitFor(() => expect(screen.queryAllByRole('listitem')).toHaveLength(0));
    expect(takes.store.list).toHaveBeenCalledTimes(2);
  });

  it('keeps the recording when the deletion is declined', async () => {
    const { tracks } = setup({ tracks: [track('k1', 'Sto lat', '2026-12-01T10:00:00.000Z')] });
    tap('Gitara');
    pickBase('Do nagrania');
    await screen.findByRole('radio', { name: /Sto lat/ });
    tap('Usuń nagranie Sto lat');
    tap('Zostaw');
    expect(tracks.store.remove).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: /Sto lat/ })).toBeInTheDocument();
  });
});

describe('DograjScreen sharing the whole', () => {
  it('prepares the file on Udostępnij and shares a .wav file on Wyślij plik', async () => {
    const { share, mixdown } = setup({ takes: [trackTake('t1', 'k1', 'Sto lat')] });
    tap('Gitara');
    const item = await screen.findByRole('listitem');
    fireEvent.click(within(item).getByRole('button', { name: 'Udostępnij' }));
    const send = await within(item).findByRole('button', { name: 'Wyślij plik' });
    expect(mixdown).toHaveBeenCalledTimes(1);
    expect(share).not.toHaveBeenCalled();
    fireEvent.click(send);
    expect(share).toHaveBeenCalledTimes(1);
    const file = share.mock.calls[0][0] as File;
    expect(file).toBeInstanceOf(File);
    expect(file.name).toBe('grajek-2026-12-05-gitara.wav');
    expect(file.type).toBe('audio/wav');
    await waitFor(() => expect(within(item).getByRole('button', { name: 'Udostępnij' })).toBeInTheDocument());
  });

  it('does not offer an earlier take file after recording again', async () => {
    const takeA = { ...trackTake('a', 'k1', 'Sto lat'), createdAt: '2026-12-05T10:00:00.000Z', day: '2026-12-05' };
    const takeB = { ...trackTake('b', 'k1', 'Sto lat'), createdAt: '2026-12-07T10:00:00.000Z', day: '2026-12-07' };
    const { start, share } = setup({ initial: { phase: 'done', result: 'saved', take: takeA, pcm: new ArrayBuffer(4) } });
    tap('Gitara');
    tap('Nagrywaj');
    fireEvent.click(screen.getByRole('button', { name: 'Udostępnij' }));
    await screen.findByRole('button', { name: 'Wyślij plik' });
    tap('Nagraj jeszcze raz');
    start.mockImplementation(() => fakeSession({ phase: 'done', result: 'saved', take: takeB, pcm: new ArrayBuffer(4) }));
    tap('Nagrywaj');
    expect(screen.queryByRole('button', { name: 'Wyślij plik' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Udostępnij' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Wyślij plik' }));
    expect((share.mock.calls[0][0] as File).name).toBe('grajek-2026-12-07-gitara.wav');
  });

  it('shows a message when the file cannot be prepared', async () => {
    const { mixdown } = setup({ takes: [trackTake('t1', 'k1', 'Sto lat')] });
    mixdown.mockRejectedValueOnce(new Error('no memory'));
    tap('Gitara');
    const item = await screen.findByRole('listitem');
    fireEvent.click(within(item).getByRole('button', { name: 'Udostępnij' }));
    expect(await within(item).findByRole('alert')).toHaveTextContent('Nie udało się przygotować pliku');
  });

  it('shows a message when the share itself fails', async () => {
    const share = vi.fn(async () => {
      throw new Error('boom');
    });
    setup({ takes: [trackTake('t1', 'k1', 'Sto lat')], share });
    tap('Gitara');
    const item = await screen.findByRole('listitem');
    fireEvent.click(within(item).getByRole('button', { name: 'Udostępnij' }));
    fireEvent.click(await within(item).findByRole('button', { name: 'Wyślij plik' }));
    expect(await within(item).findByRole('alert')).toHaveTextContent('Nie udało się przygotować pliku');
  });

  it('offers Udostępnij on the take just recorded', async () => {
    const take = trackTake('cur', 'k1', 'Sto lat');
    const { mixdown } = setup({
      initial: { phase: 'done', result: 'saved', take, pcm: new ArrayBuffer(4) },
    });
    tap('Gitara');
    tap('Nagrywaj');
    fireEvent.click(screen.getAllByRole('button', { name: 'Udostępnij' })[0]);
    await screen.findByRole('button', { name: 'Wyślij plik' });
    expect(mixdown).toHaveBeenCalledTimes(1);
  });
});

describe('DograjScreen tempo over a recording', () => {
  it('shows no set tempo next to the reading when the base is a recording', async () => {
    setup({
      tracks: [track('k1', 'Sto lat', '2026-12-01T10:00:00.000Z')],
      initial: { phase: 'recording', tempo: { status: 'listening', bpm: 88 } },
    });
    tap('Gitara');
    pickBase('Do nagrania');
    fireEvent.click(await screen.findByRole('radio', { name: /Sto lat/ }));
    fireEvent.click(screen.getByRole('radio', { name: 'Słuchawki' }));
    tap('Nagrywaj');
    const meter = screen.getByRole('region', { name: 'Twoje tempo' });
    expect(within(meter).getByTestId('live-tempo')).toHaveTextContent('88 BPM');
    expect(meter).not.toHaveTextContent('Ustawione');
  });
});
