// Draws a piece with VexFlow (SVG), as many bars per line as fit. Notes are
// tappable over their whole column; the chosen and the sounding note get a class.
import { useEffect, useRef, useState } from 'react';
import { Accidental, Beam, Dot, Formatter, Fraction, Renderer, Stave, StaveNote, StaveTie, Tuplet, Voice } from 'vexflow/bravura';
import { wrongBars, type Bar, type Item, type Piece, type Place } from './piece.ts';

const LINE_HEIGHT = 130;
const TOP = 18;
const MARGIN = 6;
const NOTE_WIDTH = 20;
const BAR_PADDING = 18;
const MIN_TAP = 30;
const SVG_NS = 'http://www.w3.org/2000/svg';
const KEYS = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
const ALTER_SIGNS: Record<number, string> = { [-2]: 'bb', [-1]: 'b', 0: '', 1: '#', 2: '##' };

/** Brings a line of the page to the upper part of the screen, above the controls at the bottom. */
function showLine(element: Element) {
  const scroller = element.closest('.poster-app');
  if (!scroller) return;
  const { top, height } = scroller.getBoundingClientRect();
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  scroller.scrollBy?.({ top: element.getBoundingClientRect().top - top - height * 0.3, behavior: calm ? 'auto' : 'smooth' });
}

const placeKey = (place: Place) => `${place.bar}:${place.item}`;
const barWidth = (bar: Bar) => BAR_PADDING + bar.length * NOTE_WIDTH;

/** Bars per line: as many as fit, at least one. */
function lines(bars: Bar[], width: number, headWidth: number): number[][] {
  const result: number[][] = [];
  let used = 0;
  bars.forEach((bar, index) => {
    const needs = barWidth(bar);
    if (result.length === 0 || used + needs > width) {
      result.push([]);
      used = headWidth;
    }
    result.at(-1)?.push(index);
    used += needs;
  });
  return result;
}

function toVexNote(item: Item, clef: Piece['clef']): StaveNote {
  const rest = item.pitch === null;
  const key = item.pitch
    ? `${item.pitch.step.toLowerCase()}${ALTER_SIGNS[item.pitch.alter]}/${item.pitch.octave}`
    : clef === 'bass' ? 'd/3' : 'b/4';
  const note = new StaveNote({
    keys: [key],
    duration: `${item.value}${'d'.repeat(item.dots)}${rest ? 'r' : ''}`,
    clef,
    autoStem: !rest,
  });
  for (let i = 0; i < item.dots; i += 1) Dot.buildAndAttach([note], { all: true });
  return note;
}

/** Runs of three triplet notes. */
function tupletsOf(bar: Bar, notes: StaveNote[]): Tuplet[] {
  const tuplets: Tuplet[] = [];
  for (let i = 0; i + 2 < bar.length; i += 1) {
    if (!bar[i].triplet || !bar[i + 1].triplet || !bar[i + 2].triplet) continue;
    tuplets.push(new Tuplet(notes.slice(i, i + 3)));
    i += 2;
  }
  return tuplets;
}

interface ScoreProps {
  piece: Piece;
  selected?: Place | null;
  sounding?: Place | null;
  onSelect?: (place: Place) => void;
}

export function Score({ piece, selected = null, sounding = null, onSelect }: ScoreProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef(new Map<string, { element: Element; line: number }>());
  const onSelectRef = useRef(onSelect);
  const [width, setWidth] = useState(0);
  // Drawn again only when what is on the page changes, not the title.
  const { bars, beats, beatType, fifths, clef } = piece;

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const measure = () => setWidth(Math.max(260, Math.floor(host.clientWidth) || 320));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || width === 0) return;
    host.innerHTML = '';
    notesRef.current.clear();
    const wrong = new Set(wrongBars({ bars, beats, beatType } as Piece));
    const inner = width - 2 * MARGIN;
    const head = 44 + Math.abs(fifths) * 10;
    const rows = lines(bars, inner, head + 24);
    const renderer = new Renderer(host, Renderer.Backends.SVG);
    renderer.resize(width, rows.length * LINE_HEIGHT + TOP);
    const context = renderer.getContext();
    const svg = host.querySelector('svg') as SVGSVGElement;
    // The glyphs say nothing to a screen reader; the editor names each note in words.
    svg.setAttribute('aria-hidden', 'true');
    const drawn: { note: StaveNote; item: Item; line: number }[] = [];

    rows.forEach((row, line) => {
      const rowHead = head + (line === 0 ? 24 : 0);
      const asked = row.reduce((sum, b) => sum + barWidth(bars[b]), 0);
      // The last line keeps its natural width instead of stretching a bar or two.
      const free = Math.max(0, inner - rowHead - asked);
      const stretch = line === rows.length - 1 ? Math.min(free, asked * 0.4) : free;
      let x = MARGIN;
      row.forEach((index, column) => {
        const bar = bars[index];
        const needs = barWidth(bar);
        const w = Math.min(inner, needs + (stretch * needs) / asked + (column === 0 ? rowHead : 0));
        const y = line * LINE_HEIGHT + TOP;
        if (wrong.has(index)) {
          const mark = document.createElementNS(SVG_NS, 'rect');
          mark.setAttribute('class', 'score-wrong-bar');
          mark.setAttribute('x', String(x + 1));
          mark.setAttribute('y', String(y + 2));
          mark.setAttribute('width', String(w - 2));
          mark.setAttribute('height', String(LINE_HEIGHT - TOP - 6));
          mark.setAttribute('rx', '8');
          svg.appendChild(mark);
        }
        const stave = new Stave(x, y, w);
        if (column === 0) stave.addClef(clef).addKeySignature(KEYS[fifths + 7]);
        if (index === 0) stave.addTimeSignature(`${beats}/${beatType}`);
        if (column === 0 && index > 0) stave.setMeasure(index + 1);
        stave.setContext(context).draw();

        const notes = bar.map((item) => toVexNote(item, clef));
        const tuplets = tupletsOf(bar, notes);
        const voice = new Voice({ numBeats: beats, beatValue: beatType });
        voice.setMode(Voice.Mode.SOFT).addTickables(notes);
        Accidental.applyAccidentals([voice], KEYS[fifths + 7]);
        const groups = beatType === 8 && beats % 3 === 0 ? [new Fraction(3, 8)] : [new Fraction(1, 4)];
        const beams = Beam.generateBeams(notes, { groups });
        new Formatter().joinVoices([voice]).format([voice], Math.max(10, stave.getNoteEndX() - stave.getNoteStartX() - 12));
        voice.draw(context, stave);
        for (const beam of beams) beam.setContext(context).draw();
        for (const tuplet of tuplets) tuplet.setContext(context).draw();

        // Each note answers to a tap anywhere between its neighbours.
        const xs = notes.map((note) => note.getAbsoluteX() + 6);
        notes.forEach((note, i) => {
          const element = note.getSVGElement();
          if (element) notesRef.current.set(placeKey({ bar: index, item: i }), { element, line });
          drawn.push({ note, item: bar[i], line });
          if (!onSelectRef.current) return;
          const from = i === 0 ? Math.max(x, xs[0] - MIN_TAP / 2) : (xs[i - 1] + xs[i]) / 2;
          const to = i === xs.length - 1 ? Math.min(x + w, xs[i] + MIN_TAP) : (xs[i] + xs[i + 1]) / 2;
          const target = document.createElementNS(SVG_NS, 'rect');
          target.setAttribute('class', 'score-tap');
          target.setAttribute('data-place', placeKey({ bar: index, item: i }));
          target.setAttribute('x', String(from));
          target.setAttribute('y', String(line * LINE_HEIGHT));
          target.setAttribute('width', String(Math.max(1, to - from)));
          target.setAttribute('height', String(LINE_HEIGHT));
          target.addEventListener('click', () => onSelectRef.current?.({ bar: index, item: i }));
          svg.appendChild(target);
        });
        x += w;
      });
    });

    drawn.forEach(({ note, item, line }, i) => {
      const next = drawn[i + 1];
      if (!item.tie || !item.pitch || !next?.item.pitch) return;
      // Across a line break the tie is drawn as two halves.
      const ends = next.line === line ? [{ firstNote: note, lastNote: next.note }] : [{ firstNote: note }, { lastNote: next.note }];
      for (const end of ends) new StaveTie({ ...end, firstIndexes: [0], lastIndexes: [0] }).setContext(context).draw();
    });
  }, [bars, beats, beatType, fifths, clef, width]);

  const selectedLine = useRef<number | null>(null);
  useEffect(() => {
    const found = selected && notesRef.current.get(placeKey(selected));
    found?.element.classList.add('score-selected');
    if (found && found.line !== selectedLine.current) showLine(found.element);
    selectedLine.current = found ? found.line : null;
    return () => found?.element.classList.remove('score-selected');
  }, [selected, bars, beats, beatType, fifths, clef, width]);

  const shownLine = useRef<number | null>(null);
  useEffect(() => {
    if (!sounding) {
      shownLine.current = null;
      return undefined;
    }
    const found = notesRef.current.get(placeKey(sounding));
    found?.element.classList.add('score-sounding');
    if (found && found.line !== shownLine.current) {
      shownLine.current = found.line;
      showLine(found.element);
    }
    return () => found?.element.classList.remove('score-sounding');
  }, [sounding]);

  return <div ref={hostRef} className="score" />;
}
