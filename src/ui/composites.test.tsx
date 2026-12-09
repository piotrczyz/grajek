import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppFrame, BeatBar, Button, Calendar, ChoiceGrid, ChoiceGroup, Disclosure, HeroLink, Notes, Stepper, Tile, TileGrid, ToggleGroup, Waveform, WeekStrip } from './index.ts';

describe('Stepper', () => {
  it('keeps the group role, the button names and the value test id', () => {
    const onUp = vi.fn();
    render(
      <Stepper label="Tempo" value="100 BPM" downLabel="Wolniej" upLabel="Szybciej" onDown={vi.fn()} onUp={onUp} downDisabled={false} upDisabled={false} />,
    );
    const group = screen.getByRole('group', { name: 'Tempo' });
    expect(within(group).getByTestId('Tempo-value')).toHaveTextContent('100 BPM');
    fireEvent.click(screen.getByRole('button', { name: 'Szybciej' }));
    expect(onUp).toHaveBeenCalledOnce();
  });

  it('disables a button at its limit', () => {
    render(
      <Stepper label="Tempo" value="60" downLabel="Wolniej" upLabel="Szybciej" onDown={vi.fn()} onUp={vi.fn()} downDisabled upDisabled={false} />,
    );
    expect(screen.getByRole('button', { name: 'Wolniej' })).toBeDisabled();
  });
});

describe('ChoiceGroup', () => {
  const options = [
    { value: 'a', label: 'Spokojnie' },
    { value: 'b', label: 'Pop', description: 'średnio' },
    { value: 'c', label: 'Skocznie' },
  ];

  it('is a radiogroup of radios with aria-checked', () => {
    render(<ChoiceGroup label="Styl" options={options} value="b" onChange={vi.fn()} />);
    const group = screen.getByRole('radiogroup', { name: 'Styl' });
    expect(within(group).getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: /Pop/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Spokojnie' })).toHaveAttribute('aria-checked', 'false');
  });

  it('calls onChange on click and moves with the arrow keys', () => {
    const onChange = vi.fn();
    render(<ChoiceGroup label="Styl" options={options} value="a" onChange={onChange} labelHidden />);
    fireEvent.click(screen.getByRole('radio', { name: 'Skocznie' }));
    expect(onChange).toHaveBeenLastCalledWith('c');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Spokojnie' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('b');
  });
});

describe('ChoiceGrid', () => {
  const items = [
    { id: 'flet', label: 'Flet', icon: '♪' },
    { id: 'gitara', label: 'Gitara' },
  ];

  it('acts on one tap in pick mode', () => {
    const onPick = vi.fn();
    render(<ChoiceGrid items={items} onPick={onPick} />);
    fireEvent.click(screen.getByRole('button', { name: /Flet/ }));
    expect(onPick).toHaveBeenCalledWith('flet');
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it('is a radiogroup in radio mode', () => {
    const onChange = vi.fn();
    render(<ChoiceGrid label="Instrument" items={items} value="gitara" onChange={onChange} />);
    expect(screen.getByRole('radiogroup', { name: 'Instrument' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Gitara' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('radio', { name: /Flet/ }));
    expect(onChange).toHaveBeenCalledWith('flet');
  });
});

describe('ChoiceGrid keyboard', () => {
  it('moves the choice with arrow keys in radio mode', () => {
    const onChange = vi.fn();
    render(<ChoiceGrid label="Instrument" items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]} value="a" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'A' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('b');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'A' }), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('b');
  });
});

describe('Notes and HeroLink label', () => {
  it('renders one list item per note and passes a test id and label to the list', () => {
    render(<Notes items={['C', 'E', 'G']} data-testid="hint-tones" aria-label="Dźwięki" />);
    const list = screen.getByTestId('hint-tones');
    expect(list.tagName).toBe('UL');
    expect(list).toHaveAttribute('aria-label', 'Dźwięki');
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['C', 'E', 'G']);
  });

  it('applies aria-label to both render branches', () => {
    const { rerender } = render(<HeroLink title="Graj" caption="x" href="#graj" aria-label="Przejdź do grania" />);
    expect(screen.getByRole('link', { name: 'Przejdź do grania' })).toBeInTheDocument();
    rerender(<HeroLink title="Graj" caption="x" onClick={vi.fn()} aria-label="Zacznij grać" />);
    expect(screen.getByRole('button', { name: 'Zacznij grać' })).toBeInTheDocument();
  });
});

describe('AppFrame status slot', () => {
  it('renders the status inside the mode root so a Button resolves the mode tokens', () => {
    const { container } = render(
      <AppFrame mode="along" status={<Button>Odśwież</Button>}>
        x
      </AppFrame>,
    );
    const root = container.querySelector('[data-mode="along"]');
    expect(root).toContainElement(screen.getByRole('button', { name: 'Odśwież' }));
    expect(screen.getByRole('button', { name: 'Odśwież' }).className).toContain('bg-(--btn-bg)');
  });
});

describe('ToggleGroup', () => {
  it('marks the selected options with aria-pressed and reports a toggle', () => {
    const onToggle = vi.fn();
    render(
      <ToggleGroup
        label="Dni"
        options={[
          { value: 'pn', label: 'Pn' },
          { value: 'wt', label: 'Wt' },
        ]}
        selected={new Set(['wt'])}
        onToggle={onToggle}
      />,
    );
    expect(screen.getByRole('group', { name: 'Dni' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Wt' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Pn' }));
    expect(onToggle).toHaveBeenCalledWith('pn');
  });
});

describe('Disclosure', () => {
  it('opens and closes on its own with aria-expanded and aria-controls', () => {
    render(<Disclosure summary="Dodaj więcej">ukryte pole</Disclosure>);
    const button = screen.getByRole('button', { name: /Dodaj więcej/ });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('ukryte pole')).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(button.getAttribute('aria-controls') ?? '')).toHaveTextContent('ukryte pole');
  });

  it('is controllable', () => {
    const onToggle = vi.fn();
    render(
      <Disclosure summary="Inna pora" open onToggle={onToggle}>
        wnętrze
      </Disclosure>,
    );
    expect(screen.getByText('wnętrze')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Inna pora/ }));
    expect(onToggle).toHaveBeenCalledWith(false);
    expect(screen.getByText('wnętrze')).toBeInTheDocument();
  });
});

describe('BeatBar and Waveform', () => {
  it('labels the bar and passes the test id; one segment per beat', () => {
    render(<BeatBar current={2} label="Drugie uderzenie z czterech" data-testid="bar" />);
    const bar = screen.getByTestId('bar');
    expect(bar).toHaveAccessibleName('Drugie uderzenie z czterech');
    expect(bar.children).toHaveLength(4);
    expect(bar.children[1]?.className).toContain('bg-ink');
    expect(bar.children[0]?.className).not.toContain('bg-ink');
  });

  it('keeps every segment idle when no beat sounds', () => {
    render(<BeatBar beats={3} current={null} label="Takt" data-testid="bar" />);
    expect(screen.getByTestId('bar').children).toHaveLength(3);
    expect(screen.getByTestId('bar').querySelector('.bg-ink')).toBeNull();
  });

  it('draws a decorative waveform', () => {
    const { container } = render(<Waveform bars={10} />);
    const wave = container.firstElementChild;
    expect(wave).toHaveAttribute('aria-hidden', 'true');
    expect(wave?.children).toHaveLength(10);
  });
});

describe('WeekStrip', () => {
  const days = [
    { key: '1', label: 'Pn', played: true },
    { key: '2', label: 'Wt', played: false, today: true },
    { key: '3', label: 'Śr', played: true, action: { name: 'Zapisz środę', onClick: vi.fn() } },
  ];

  it('marks played days by glyph and underline, not colour alone', () => {
    render(<WeekStrip days={days} label="Grano w poniedziałek i środę" />);
    const strip = screen.getByRole('list', { name: 'Grano w poniedziałek i środę' });
    const items = within(strip).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveAttribute('data-played', 'true');
    expect(items[0]).toHaveTextContent('♪');
    expect(items[0]?.querySelector('.underline')).not.toBeNull();
    expect(items[1]).toHaveAttribute('data-played', 'false');
    expect(items[1]).toHaveTextContent('·');
    expect(items[1]).toHaveAttribute('aria-current', 'date');
  });

  it('names each day and keeps the played tint on an action day only', () => {
    render(
      <WeekStrip
        label="Tydzień"
        days={[{ key: '1', label: 'Pn', played: true, name: '1 grudnia: Dzień z muzyką', action: { name: 'Zapisz', onClick: vi.fn() } }]}
      />,
    );
    expect(screen.getByRole('listitem', { name: '1 grudnia: Dzień z muzyką' })).toBeInTheDocument();
    const cls = screen.getByRole('button', { name: 'Zapisz' }).className;
    expect(cls).toContain('bg-played');
    expect(cls).not.toContain('bg-transparent');
    expect(cls).not.toContain('text-inherit');
  });

  it('turns a day with an action into a button', () => {
    render(<WeekStrip days={days} label="Tydzień" />);
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz środę' }));
    expect(days[2]?.action?.onClick).toHaveBeenCalledOnce();
  });
});

describe('Calendar', () => {
  it('lists weekdays, leaves the offset empty and marks played days', () => {
    render(
      <Calendar
        label="Grudzień 2026"
        weekdays={['Pn', 'Wt', 'Śr']}
        offset={1}
        days={[
          { key: '1', label: '1', played: false },
          { key: '2', label: '2', played: true, name: '2 grudnia: Dzień z muzyką (dziś)', today: true },
        ]}
      />,
    );
    const group = screen.getByRole('list', { name: 'Grudzień 2026' });
    const items = within(group).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[1]).toHaveAttribute('data-played', 'true');
    expect(items[1]?.className).toContain('underline');
    expect(items[0]).toHaveAttribute('data-played', 'false');
    expect(items[1]).toHaveAttribute('aria-label', '2 grudnia: Dzień z muzyką (dziś)');
    expect(items[1]).toHaveAttribute('aria-current', 'date');
  });
});

describe('Tile and HeroLink', () => {
  it('renders mode tiles as buttons', () => {
    const onClick = vi.fn();
    render(
      <TileGrid>
        <Tile icon="≋" title="Dograj się" caption="Nagraj swoją partię" tone="clay" onClick={onClick} />
        <Tile title="Razem" tone="sky" onClick={vi.fn()} />
      </TileGrid>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Dograj się/ }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: /Razem/ })).toBeInTheDocument();
  });

  it('renders a hero as a button whose name starts with its title', () => {
    const onClick = vi.fn();
    render(<HeroLink title="Graj" caption="Zagraj z podkładem →" onClick={onClick} />);
    const hero = screen.getByRole('button', { name: /^Graj/ });
    fireEvent.click(hero);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders a hero as a link when given href', () => {
    render(<HeroLink title="Graj" caption="Zagraj" href="#graj" />);
    expect(screen.getByRole('link', { name: /^Graj/ })).toHaveAttribute('href', '#graj');
  });
});
