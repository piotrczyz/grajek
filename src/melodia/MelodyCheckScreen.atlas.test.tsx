import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkInstruments, CHECK_MELODIES } from './melodyCheck.ts';
import { MelodyCheckAtlasView } from './MelodyCheckScreen.atlas.tsx';

vi.mock('../spike-nuty/Staff.tsx', () => ({ Staff: () => <svg data-testid="staff" /> }));

afterEach(cleanup);

const flute = checkInstruments([]).find((c) => c.name === 'Flet') ?? checkInstruments([])[0];

function view(over: Partial<Parameters<typeof MelodyCheckAtlasView>[0]> = {}) {
  const handlers = { onChoose: vi.fn(), onMelody: vi.fn(), onStart: vi.fn(), onStop: vi.fn(), onChangeMelody: vi.fn(), onBack: vi.fn() };
  render(
    <MelodyCheckAtlasView
      instrument={flute}
      choices={checkInstruments([])}
      melodyId={CHECK_MELODIES[0].id}
      melodyTitle={CHECK_MELODIES[0].title}
      phase="idle"
      bars={[]}
      prepLeft={null}
      beat={null}
      micError={null}
      description={null}
      sectionRef={null}
      {...handlers}
      {...over}
    />,
  );
  return handlers;
}

describe('MelodyCheckAtlasView', () => {
  it('picks the instrument with one tap and goes back', () => {
    const h = view({ instrument: null });
    expect(screen.getByRole('heading', { name: 'Sprawdź melodię' })).toBeInTheDocument();
    expect(screen.getByText('Na czym grasz?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Flet/ }));
    expect(h.onChoose).toHaveBeenCalledWith(flute);
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    expect(h.onBack).toHaveBeenCalled();
  });

  it('shows the staff region, the melody radios and Start', () => {
    const h = view();
    expect(screen.getByRole('region', { name: 'Nuty' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Wlazł kotek na płotek' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Panie Janie' }));
    expect(h.onMelody).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(h.onStart).toHaveBeenCalled();
  });

  it('counts in and stops while recording', () => {
    const h = view({ phase: 'recording', prepLeft: 5 });
    expect(screen.getByText('Przygotuj się…')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(h.onStop).toHaveBeenCalled();
  });

  it('describes the result in words and offers another try', () => {
    const h = view({
      phase: 'done',
      description: { kind: 'checked', matched: 7, total: 8, summary: 'Zgodnie z nutami: 7 z 8. 1 za późno.', differing: [{ nr: 4, name: 'G4', what: 'za późno' }] },
    });
    expect(screen.getByText(/^Zgodnie z nutami: 7 z 8\./)).toBeInTheDocument();
    expect(screen.getByText('Nuta 4 · G4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Zmień melodię' }));
    expect(h.onChangeMelody).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Zagraj jeszcze raz' })).toBeInTheDocument();
  });

  it('says the notes were not recognised and a microphone error with a retry', () => {
    view({ phase: 'done', description: { kind: 'not-recognized' } });
    expect(screen.getByText(/Nie udało się rozpoznać/)).toBeInTheDocument();
    cleanup();
    view({ phase: 'error', micError: 'denied' });
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeInTheDocument();
  });
});
