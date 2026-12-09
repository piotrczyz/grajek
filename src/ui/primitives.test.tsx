import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ActionList, Art, BeatBar, Button, Field, Lead, LinkButton, MODE_LABEL, Notice, Panel, Row, RowList, ScreenHeader, Select, TextArea, TextInput } from './index.ts';

describe('ScreenHeader', () => {
  it('renders the title as the heading and keeps the kicker out of the text content', () => {
    const { container } = render(<ScreenHeader title="Jak dziś gramy?" kicker="Graj" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Jak dziś gramy?' })).toBeInTheDocument();
    expect(container).not.toHaveTextContent('Graj');
    expect(container.querySelector('[data-kicker="Graj"]')).not.toBeNull();
    expect(screen.queryByText('Graj')).not.toBeInTheDocument();
  });

  it('supports level 2 and an id', () => {
    render(<ScreenHeader title="Sekcja" level={2} id="s" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Sekcja' })).toHaveAttribute('id', 's');
  });
});

describe('Lead', () => {
  it('renders a paragraph', () => {
    render(<Lead>Wybierz instrument.</Lead>);
    expect(screen.getByText('Wybierz instrument.').tagName).toBe('P');
  });
});

describe('Art', () => {
  it('shows kicker, value and caption and passes data-testid and aria through', () => {
    render(
      <Art kicker="Teraz gra akord" value="C" data-testid="chord" aria-label="Akord" as="section">
        Potem G7
      </Art>,
    );
    const art = screen.getByTestId('chord');
    expect(art.tagName).toBe('SECTION');
    expect(art).toHaveAccessibleName('Akord');
    expect(art).toHaveTextContent('Teraz gra akord');
    expect(art).toHaveTextContent('Potem G7');
  });

  it('draws rings only on request', () => {
    const { rerender } = render(<Art value="x" data-testid="a" />);
    expect(screen.getByTestId('a').className).not.toContain('ui-rings');
    rerender(<Art value="x" rings data-testid="a" />);
    expect(screen.getByTestId('a').className).toContain('ui-rings');
  });
});

describe('Panel', () => {
  it('renders its children in a labelled section', () => {
    render(
      <Panel tone="light" as="section" aria-label="Migawka">
        treść
      </Panel>,
    );
    expect(screen.getByRole('region', { name: 'Migawka' })).toHaveTextContent('treść');
  });
});

describe('Button and LinkButton', () => {
  it('is a button of type button and calls onClick', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Zacznij</Button>);
    const button = screen.getByRole('button', { name: 'Zacznij' });
    expect(button).toHaveAttribute('type', 'button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('has a primary and an outline variant', () => {
    render(
      <>
        <Button>Główny</Button>
        <Button variant="outline">Poboczny</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Główny' }).className).toContain('bg-(--btn-bg)');
    expect(screen.getByRole('button', { name: 'Poboczny' }).className).toContain('bg-transparent');
  });

  it('passes disabled, aria and data-testid through', () => {
    render(
      <Button disabled aria-busy="true" data-testid="b">
        X
      </Button>,
    );
    expect(screen.getByTestId('b')).toBeDisabled();
    expect(screen.getByTestId('b')).toHaveAttribute('aria-busy', 'true');
  });

  it('renders a link with href', () => {
    render(<LinkButton href="#dziennik" variant="outline">Dziennik ćwiczeń</LinkButton>);
    expect(screen.getByRole('link', { name: 'Dziennik ćwiczeń' })).toHaveAttribute('href', '#dziennik');
  });
});

describe('ActionList', () => {
  it('stacks its children', () => {
    render(
      <ActionList>
        <Button>A</Button>
        <Button>B</Button>
      </ActionList>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});

describe('Row and RowList', () => {
  it('renders a description list with the value test id', () => {
    render(
      <RowList aria-label="Ustawienia">
        <Row label="Tempo" value="100 BPM" valueTestId="Tempo-value" />
        <Row label="Styl" value="Pop" />
      </RowList>,
    );
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('100 BPM');
    expect(screen.getByText('Tempo').tagName).toBe('DT');
    expect(screen.getByText('Pop').tagName).toBe('DD');
  });
});

describe('Notice', () => {
  it('is a status by default and an alert on request', () => {
    const { rerender } = render(<Notice>Zapis się nie powiódł.</Notice>);
    expect(screen.getByRole('status')).toHaveTextContent('Zapis się nie powiódł.');
    rerender(<Notice role="alert">Błąd</Notice>);
    expect(screen.getByRole('alert')).toHaveTextContent('Błąd');
  });

  it('renders nothing when empty, or an invisible live region when live', () => {
    const { container, rerender } = render(<Notice />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Notice live />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    rerender(<Notice live>Zapisano</Notice>);
    expect(screen.getByRole('status')).toHaveTextContent('Zapisano');
  });
});

describe('Field and the controls', () => {
  it('wires the label to the control and shows hint and error', () => {
    render(
      <Field label="Imię lub pseudonim" htmlFor="alias" hint="Do 40 znaków" error="Podaj imię">
        <TextInput id="alias" maxLength={40} />
      </Field>,
    );
    expect(screen.getByLabelText('Imię lub pseudonim')).toHaveAttribute('maxlength', '40');
    expect(screen.getByText('Do 40 znaków')).toHaveAttribute('id', 'alias-hint');
    expect(screen.getByRole('alert')).toHaveTextContent('Podaj imię');
  });

  it('renders a select and a textarea with native props', () => {
    render(
      <>
        <Field label="Instrument" htmlFor="i">
          <Select id="i" defaultValue="b">
            <option value="a">A</option>
            <option value="b">B</option>
          </Select>
        </Field>
        <Field label="Notatka" htmlFor="n">
          <TextArea id="n" data-testid="note" />
        </Field>
      </>,
    );
    expect(screen.getByRole('combobox', { name: 'Instrument' })).toHaveValue('b');
    expect(screen.getByTestId('note').tagName).toBe('TEXTAREA');
  });
});

describe('MODE_LABEL', () => {
  it('names the four modes', () => {
    expect(Object.keys(MODE_LABEL).sort()).toEqual(['along', 'journal', 'play', 'together']);
  });
});

describe('Passthrough on BeatBar, RowList and Notice', () => {
  it('lets aria-*, id and data-testid reach the element', () => {
    render(
      <>
        <BeatBar current={1} label="Takt" id="bar" data-testid="beat" aria-describedby="x" />
        <RowList id="rows" data-testid="rows" aria-label="Wiersze">
          <Row label="a" value="b" />
        </RowList>
        <Notice id="n" aria-live="polite" data-testid="notice">
          Hej
        </Notice>
      </>,
    );
    expect(screen.getByTestId('beat')).toHaveAttribute('id', 'bar');
    expect(screen.getByTestId('beat')).toHaveAttribute('aria-describedby', 'x');
    expect(screen.getByTestId('rows')).toHaveAttribute('id', 'rows');
    expect(screen.getByTestId('notice')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByTestId('notice')).toHaveAttribute('id', 'n');
  });
});
