import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppFrame, ScreenHeader } from './index.ts';

describe('AppFrame', () => {
  it('renders one main landmark with the children and the mode', () => {
    const { container } = render(
      <AppFrame mode="along">
        <p>treść</p>
      </AppFrame>,
    );
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toHaveTextContent('treść');
    expect(container.firstElementChild).toHaveAttribute('data-mode', 'along');
  });

  it('shows the Start kicker and no home button when there is no home control', () => {
    const { container } = render(<AppFrame mode="play">x</AppFrame>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('[data-kicker="Start"]')).not.toBeNull();
  });

  it('renders the home control as a button with the given label', () => {
    const onClick = vi.fn();
    const { container } = render(
      <AppFrame mode="journal" home={{ label: 'Strona główna', onClick }}>
        x
      </AppFrame>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Strona główna' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(container.querySelector('[data-kicker="Start"]')).toBeNull();
  });

  it('shows the logo as text, not as a heading', () => {
    render(<AppFrame mode="play">x</AppFrame>);
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('/// Grajek');
  });

  it('hands its kicker to a ScreenHeader without one, which can still override it', () => {
    const { container } = render(
      <AppFrame mode="together" kicker="Razem">
        <ScreenHeader title="Zagrajcie razem" />
        <ScreenHeader title="Inne" kicker="Własny" level={2} />
      </AppFrame>,
    );
    const kickers = [...container.querySelectorAll('[data-kicker]')].map((e) => e.getAttribute('data-kicker'));
    expect(kickers).toEqual(['Start', 'Razem', 'Własny']);
  });
});
