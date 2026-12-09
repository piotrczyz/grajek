import type { KeyboardEvent } from 'react';

/**
 * Arrow-key handling shared by the radio groups: moves the choice to the neighbouring
 * radio (wrapping) and focuses it. Returns true when the key was an arrow key.
 */
export function moveRadioChoice(event: KeyboardEvent<HTMLElement>, index: number, count: number, select: (index: number) => void): boolean {
  const step =
    event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
  if (step === 0 || count === 0) return false;
  event.preventDefault();
  const target = (index + step + count) % count;
  select(target);
  const radios = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role=radio]');
  radios?.[target]?.focus();
  return true;
}
