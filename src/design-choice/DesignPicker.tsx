import { useId, type KeyboardEvent } from 'react';
import { ChoiceGroup } from '../atlas/ChoiceGroup.tsx';
import { moveRadioChoice } from '../atlas/radioKeys.ts';
import { DESIGN_ATLAS_LABEL, DESIGN_HEADING, DESIGN_POSTER_HINT, DESIGN_POSTER_LABEL } from './copy.ts';
import { DESIGNS, parseDesign, type Design } from './design.ts';
import { useDesign, useSetDesign } from './useDesign.ts';

const LABEL: Record<Design, string> = { poster: DESIGN_POSTER_LABEL, atlas: DESIGN_ATLAS_LABEL };

/**
 * The journal's "Wygląd aplikacji" selector: a region named by its heading with a radiogroup of the two
 * looks. Choosing one switches the whole app at once (and remembers it on this device).
 */
export function DesignPicker() {
  const design = useDesign();
  const setDesign = useSetDesign();
  const headingId = useId();

  if (design === 'atlas') {
    return (
      <section aria-labelledby={headingId} className="atlas-design-picker">
        <h2 id={headingId} className="text-[22px] leading-tight font-extrabold tracking-[-0.03em]">
          {DESIGN_HEADING}
        </h2>
        <ChoiceGroup
          label={DESIGN_HEADING}
          labelHidden
          value={design}
          onChange={(value) => setDesign(parseDesign(value))}
          options={[
            { value: 'poster', label: DESIGN_POSTER_LABEL, description: DESIGN_POSTER_HINT, accessibleName: DESIGN_POSTER_LABEL },
            { value: 'atlas', label: DESIGN_ATLAS_LABEL },
          ]}
        />
      </section>
    );
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    moveRadioChoice(event, index, DESIGNS.length, (target) => {
      const next = DESIGNS[target];
      if (next) setDesign(next);
    });
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-2xl leading-tight">
        {DESIGN_HEADING}
      </h2>
      <div role="radiogroup" aria-labelledby={headingId} className="grid grid-cols-2 gap-2">
        {DESIGNS.map((value, index) => {
          const checked = value === design;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={LABEL[value]}
              onClick={() => setDesign(value)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`flex min-h-14 flex-col items-center justify-center rounded-2xl border-2 border-poster-line px-3 py-2 text-lg font-extrabold focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-poster-highlight ${
                checked ? 'bg-poster-yellow text-poster-on-paper' : 'bg-poster-surface text-poster-ink'
              }`}
            >
              {LABEL[value]}
              {value === 'poster' ? (
                <span aria-hidden="true" className="text-sm font-semibold">
                  {DESIGN_POSTER_HINT}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
