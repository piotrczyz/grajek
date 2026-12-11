import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, THEME_KEY } from './theme.ts';
import { ThemeToggle } from './ThemeToggle.tsx';

function stubSystem(dark: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: dark, addEventListener: () => {}, removeEventListener: () => {} }));
}

beforeEach(() => {
  localStorage.clear();
  document.head.innerHTML = '<meta name="theme-color" content="#ECEBF3" />';
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ThemeToggle', () => {
  it('offers dark mode while the light theme is active', () => {
    stubSystem(false);
    render(<ThemeToggle />);
    const button = screen.getByRole('button', { name: 'Włącz tryb ciemny' });
    expect(button).toHaveAttribute('type', 'button');
  });

  it('offers light mode while the dark theme is active', () => {
    stubSystem(true);
    render(<ThemeToggle />);
    expect(screen.getByRole('button', { name: 'Włącz tryb jasny' })).toBeInTheDocument();
  });

  it('flips the theme on click, persists it and relabels the button', () => {
    stubSystem(false);
    applyTheme('light');
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole('button', { name: 'Włącz tryb ciemny' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(screen.getByRole('button', { name: 'Włącz tryb jasny' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Włącz tryb jasny' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    expect(screen.getByRole('button', { name: 'Włącz tryb ciemny' })).toBeInTheDocument();
  });

  it('toggles against the system theme on the first press', () => {
    stubSystem(true);
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Włącz tryb jasny' }));
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
  });
});
