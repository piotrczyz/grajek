import { describe, expect, it } from 'vitest';
import etiuda from '../../e2e/fixtures/etiuda.musicxml?raw';
import { parseMusicXml } from './musicxml.ts';
import { wrongBars, type Piece } from './piece.ts';

const score = (measures: string) => `<?xml version="1.0"?><score-partwise><part id="P1">${measures}</part></score-partwise>`;
const START = '<attributes><divisions>2</divisions><time><beats>2</beats><beat-type>4</beat-type></time></attributes>';
const note = (inner: string) => `<note>${inner}</note>`;
const C = '<pitch><step>C</step><octave>5</octave></pitch>';

describe('parseMusicXml', () => {
  it('reads a page of the real reader', () => {
    const piece = parseMusicXml(etiuda);
    expect(piece).toMatchObject({ title: 'Etiuda 2', beats: 3, beatType: 4, fifths: -2, clef: 'treble' });
    expect(piece?.bars.length).toBeGreaterThan(8);
    expect(wrongBars(piece as Piece)).toEqual([]);
    const alters = piece?.bars.flat().filter((item) => item.pitch?.step === 'B').map((item) => item.pitch?.alter);
    expect(alters).toContain(-1);
  });

  it('takes the top note of a chord, the first voice and staff, and skips grace notes', () => {
    const piece = parseMusicXml(score(`<measure>${START}
      ${note('<grace/><pitch><step>D</step><octave>5</octave></pitch><type>eighth</type>')}
      ${note(`${C}<duration>4</duration><type>half</type>`)}
      ${note('<chord/><pitch><step>E</step><octave>5</octave></pitch><duration>4</duration><type>half</type>')}
      ${note(`${C}<duration>4</duration><voice>2</voice><type>half</type>`)}
      ${note(`${C}<duration>4</duration><staff>2</staff><type>half</type>`)}</measure>`));
    expect(piece?.bars).toEqual([[{ pitch: { step: 'E', octave: 5, alter: 0 }, value: 'h', dots: 0 }]]);
  });

  it('reads ties, dots and triplets, and lengths without a type', () => {
    const piece = parseMusicXml(score(`<measure>${START}
      ${note(`${C}<duration>3</duration><type>quarter</type><dot/><notations><tied type="start"/></notations>`)}
      ${note(`${C}<duration>1</duration><type>eighth</type><time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>`)}
      </measure><measure>${note('<rest measure="yes"/><duration>5</duration>')}</measure>`));
    expect(piece?.bars[0]).toMatchObject([{ value: 'q', dots: 1, tie: true }, { value: '8', triplet: true }]);
    expect(piece?.bars[1]).toEqual([{ pitch: null, value: 'h', dots: 0 }, { pitch: null, value: '8', dots: 0 }]);
  });

  it('finds nothing in a page without notes or a broken document', () => {
    expect(parseMusicXml(score(`<measure>${START}${note('<rest/><duration>4</duration><type>half</type>')}</measure>`))).toBeNull();
    expect(parseMusicXml('<score-partwise>')).toBeNull();
  });
});
