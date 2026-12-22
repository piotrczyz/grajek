import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MIC_MESSAGES } from '../played-minutes/index.ts';
import { NEEDS_HEADPHONES, NEEDS_HEADPHONES_OR_OFF, LISTENING, GROUP_NOTE } from './copy.ts';
import { TempoMeter } from './TempoMeter.tsx';
import type { BackingOutput, LiveTempo } from './types.ts';

const ALL: BackingOutput[] = ['speaker', 'headphones', 'off'];

function show(props: Partial<React.ComponentProps<typeof TempoMeter>> = {}) {
  const onOutput = vi.fn();
  render(
    <TempoMeter
      output="speaker"
      outputs={ALL}
      onOutput={onOutput}
      tempo={null}
      targetBpm={100}
      {...props}
    />,
  );
  return { onOutput };
}

const playing = (bpm: number | null, status: LiveTempo['status'] = 'listening'): LiveTempo => ({ status, bpm });

describe('TempoMeter', () => {
  it('shows no number on the speaker and says to put on headphones or turn the backing off', () => {
    show({ tempo: playing(88) });
    expect(screen.queryByTestId('live-tempo')).toBeNull();
    expect(screen.getByText(new RegExp(NEEDS_HEADPHONES_OR_OFF))).toBeInTheDocument();
  });

  it('mentions turning the backing off only where that is offered', () => {
    show({ outputs: ['speaker', 'headphones'] });
    expect(screen.getByText(new RegExp(NEEDS_HEADPHONES))).toBeInTheDocument();
    expect(screen.queryByText(/wyłącz podkład/)).toBeNull();
    expect(screen.queryByRole('radio', { name: 'Bez podkładu' })).toBeNull();
  });

  it.each(['headphones', 'off'] as const)('shows the played tempo next to the set one with %s', (output) => {
    show({ output, tempo: playing(88) });
    expect(screen.getByTestId('live-tempo')).toHaveTextContent('88 BPM');
    expect(screen.getByText('Ustawione: 100 BPM')).toBeInTheDocument();
    expect(screen.queryByText(NEEDS_HEADPHONES_OR_OFF)).toBeNull();
  });

  it('shows a neutral message instead of a number while the tempo is not clear', () => {
    show({ output: 'headphones', tempo: playing(null) });
    expect(screen.queryByTestId('live-tempo')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(LISTENING);
  });

  it('does not name the set tempo when none is known', () => {
    show({ output: 'headphones', tempo: playing(88), targetBpm: null });
    expect(screen.queryByText(/Ustawione/)).toBeNull();
  });

  it('shows only the choice before anything plays', () => {
    show({ output: 'headphones', tempo: null });
    expect(screen.queryByTestId('live-tempo')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it.each(['denied', 'unavailable', 'other'] as const)('explains a refused microphone (%s) in the usual words', (kind) => {
    show({ output: 'headphones', tempo: playing(null, kind) });
    expect(screen.getByRole('status')).toHaveTextContent(MIC_MESSAGES[kind]);
  });

  it('names the group when several players are heard, but not on the speaker', () => {
    const { unmount } = render(
      <TempoMeter output="headphones" outputs={ALL} onOutput={() => {}} tempo={null} targetBpm={100} group />,
    );
    expect(screen.getByText(GROUP_NOTE)).toBeInTheDocument();
    unmount();
    render(<TempoMeter output="speaker" outputs={ALL} onOutput={() => {}} tempo={null} targetBpm={100} group />);
    expect(screen.queryByText(GROUP_NOTE)).toBeNull();
  });

  it('calls the handler with the chosen output and marks the current one', () => {
    const { onOutput } = show({ output: 'headphones' });
    expect(screen.getByRole('radio', { name: 'Słuchawki' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Głośnik' })).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(screen.getByRole('radio', { name: 'Bez podkładu' }));
    expect(onOutput).toHaveBeenCalledWith('off');
  });

  it('cannot be changed while locked', () => {
    const { onOutput } = show({ locked: true });
    const radios = screen.getAllByRole('radio');
    for (const radio of radios) expect(radio).toBeDisabled();
    fireEvent.click(radios[1]);
    expect(onOutput).not.toHaveBeenCalled();
  });
});
