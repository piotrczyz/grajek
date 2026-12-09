import { createContext } from 'react';

/** The kicker AppFrame hands down, so a ScreenHeader without its own `kicker` shows the route's. */
export const KickerContext = createContext<string | undefined>(undefined);
