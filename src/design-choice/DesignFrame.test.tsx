import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DesignFrame } from './DesignFrame.tsx';
import { DesignProvider } from './DesignProvider.tsx';
import { ScreenHeader } from '../atlas/index.ts';

describe('DesignFrame', () => {
  it('is the plain poster main without a provider', () => {
    const { container } = render(
      <DesignFrame posterClassName="poster-app poster-app--graj" route="graj">
        <p>treść</p>
      </DesignFrame>,
    );
    expect(container.innerHTML).toBe('<main class="poster-app poster-app--graj"><p>treść</p></main>');
  });

  it('renders the atlas frame with the top bar, the mode and the route kicker', () => {
    const { container } = render(
      <DesignProvider initialDesign="atlas">
        <DesignFrame posterClassName="poster-app" route="razem">
          <ScreenHeader title="Zagrajcie razem" />
        </DesignFrame>
      </DesignProvider>,
    );
    expect(screen.getAllByRole('main')).toHaveLength(1);
    const main = screen.getByRole('main');
    expect(main).toHaveClass('atlas-frame');
    expect(main).toHaveAttribute('data-atlas-mode', 'together');
    expect(main).not.toHaveClass('poster-app');
    expect(main).toHaveTextContent('/// Grajek');
    const kickers = [...container.querySelectorAll('[data-kicker]')].map((e) => e.getAttribute('data-kicker'));
    expect(kickers).toEqual(['Razem', 'Razem']);
  });
});
