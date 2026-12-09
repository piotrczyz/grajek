import type { Passthrough } from './types.ts';

type NotesProps = Omit<Passthrough, 'role'> & { items: readonly string[] };

/**
 * The big line of chord tones (atlas `.notes`): a list with one `li` per note, laid out inline.
 * The atlas ` · ` separator is drawn by CSS, so each item's text is the bare note.
 */
export function Notes({ items, ...rest }: NotesProps) {
  return (
    <ul {...rest} className="m-0 my-[9px] flex list-none flex-wrap p-0 text-[28px] leading-tight font-[720] tracking-[0.05em]">
      {items.map((item, i) => (
        <li key={`${item}-${i}`} className="whitespace-pre not-last:after:content-['_·_']">
          {item}
        </li>
      ))}
    </ul>
  );
}
