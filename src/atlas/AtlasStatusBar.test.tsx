import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AtlasStatusBar } from './index.ts';

describe('AtlasStatusBar', () => {
  it('renders its children in a strip and passes role, aria and test id through', () => {
    render(
      <AtlasStatusBar role="status" aria-label="Aktualizacja" data-testid="bar">
        Nowa wersja
      </AtlasStatusBar>,
    );
    const bar = screen.getByTestId('bar');
    expect(bar).toHaveTextContent('Nowa wersja');
    expect(bar).toHaveAttribute('role', 'status');
    expect(bar).toHaveAttribute('aria-label', 'Aktualizacja');
    expect(bar).toHaveClass('atlas-status-bar');
  });
});
