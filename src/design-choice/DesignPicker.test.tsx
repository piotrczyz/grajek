import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DesignPicker } from './DesignPicker.tsx';
import { DesignProvider } from './DesignProvider.tsx';
import { useDesign } from './useDesign.ts';

function Shown() {
  return <p data-testid="design">{useDesign()}</p>;
}

function setup(initial: 'poster' | 'atlas') {
  render(
    <DesignProvider initialDesign={initial}>
      <DesignPicker />
      <Shown />
    </DesignProvider>,
  );
}

describe.each(['poster', 'atlas'] as const)('DesignPicker (%s look)', (look) => {
  it('is a region named by its heading with two radios, the current one checked', () => {
    setup(look);
    const region = screen.getByRole('region', { name: 'Wygląd aplikacji' });
    expect(within(region).getByRole('heading', { level: 2, name: 'Wygląd aplikacji' })).toBeInTheDocument();
    expect(within(region).getByRole('radiogroup', { name: 'Wygląd aplikacji' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('aria-label') ?? r.textContent)).toEqual(['Plakat', 'Atlas']);
    expect(screen.getByRole('radio', { name: look === 'poster' ? 'Plakat' : 'Atlas' })).toHaveAttribute('aria-checked', 'true');
  });

  it('marks the poster look as the default', () => {
    setup(look);
    expect(screen.getByRole('radio', { name: 'Plakat' })).toHaveTextContent('domyślny');
  });

  it('switches on click and with the arrow keys, wrapping around', () => {
    setup(look);
    fireEvent.click(screen.getByRole('radio', { name: 'Atlas' }));
    expect(screen.getByTestId('design')).toHaveTextContent('atlas');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Atlas' }), { key: 'ArrowRight' });
    expect(screen.getByTestId('design')).toHaveTextContent('poster');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Plakat' }), { key: 'ArrowLeft' });
    expect(screen.getByTestId('design')).toHaveTextContent('atlas');
  });
});
