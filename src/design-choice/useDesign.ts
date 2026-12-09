import { createContext, useContext } from 'react';
import { DEFAULT_DESIGN, type Design } from './design.ts';

export const DesignContext = createContext<Design>(DEFAULT_DESIGN);
export const SetDesignContext = createContext<(design: Design) => void>(() => {});

/** The active design. Without a provider (e.g. in a unit test) it is poster. */
export function useDesign(): Design {
  return useContext(DesignContext);
}

/** Switches the design at once and remembers it; a failed save keeps the choice for the session. */
export function useSetDesign(): (design: Design) => void {
  return useContext(SetDesignContext);
}
