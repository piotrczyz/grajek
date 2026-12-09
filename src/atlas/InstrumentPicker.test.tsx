import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { InstrumentPicker } from './index.ts';

describe('InstrumentPicker', () => {
  const choices = [{ label: 'Gitara', icon: '🎸' }, { label: 'Pianino' }];

  it('renders the titled heading, the lead and one button per choice', () => {
    render(<InstrumentPicker titleId="pick-title" title="Na czym grasz?" lead="Wybierz instrument." choices={choices} onChoose={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Na czym grasz?' })).toHaveAttribute('id', 'pick-title');
    expect(screen.getByText('Wybierz instrument.')).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('calls onChoose with the label of the tapped choice', () => {
    const onChoose = vi.fn();
    render(<InstrumentPicker titleId="t" title="T" lead="L" choices={choices} onChoose={onChoose} />);
    fireEvent.click(screen.getByRole('button', { name: /Pianino/ }));
    expect(onChoose).toHaveBeenCalledWith('Pianino');
  });

  it('renders children after the grid', () => {
    render(
      <InstrumentPicker titleId="t" title="T" lead="L" choices={choices} onChoose={vi.fn()}>
        <button type="button">Wstecz</button>
      </InstrumentPicker>,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons[buttons.length - 1]).toHaveTextContent('Wstecz');
  });
});
