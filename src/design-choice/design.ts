/** The selectable looks of the app: the poster look is the default, the atlas look the alternative. */
export type Design = 'poster' | 'atlas';

export const DEFAULT_DESIGN: Design = 'poster';

/** Every design, poster first. */
export const DESIGNS: readonly Design[] = ['poster', 'atlas'];

/** The value when it is a known design, otherwise the default (poster): a missing or unknown stored value never breaks the app. */
export function parseDesign(value: unknown): Design {
  return DESIGNS.find((design) => design === value) ?? DEFAULT_DESIGN;
}
