import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_DESIGN, type Design } from './design.ts';
import { DesignContext, SetDesignContext } from './useDesign.ts';
import { createIndexedDbDesignStore, type DesignStore } from './designStore.ts';

/** How long the first paint waits for the stored choice before it falls back to poster. */
const GATE_TIMEOUT_MS = 500;

interface DesignProviderProps {
  store?: DesignStore;
  /** Renders at once with this design and never reads the store. */
  initialDesign?: Design;
  children: ReactNode;
}

/**
 * Provides the chosen design. Without `initialDesign` it renders nothing until the stored choice is
 * read (or 500 ms pass: poster, and a late result still applies unless the user already chose).
 * Mirrors the design to `document.documentElement.dataset.design` so atlas CSS is scoped from the root.
 */
export function DesignProvider({ store, initialDesign, children }: DesignProviderProps) {
  const [design, setDesignState] = useState<Design>(initialDesign ?? DEFAULT_DESIGN);
  const [ready, setReady] = useState(initialDesign !== undefined);
  const chosen = useRef(initialDesign !== undefined);
  // The store is created once, so a re-render never reopens the connection.
  const storeRef = useRef<DesignStore | null>(store ?? null);
  const getStore = useCallback((): DesignStore => (storeRef.current ??= createIndexedDbDesignStore()), []);

  useEffect(() => {
    if (initialDesign !== undefined) return;
    let alive = true;
    const timer = setTimeout(() => {
      if (alive) setReady(true);
    }, GATE_TIMEOUT_MS);
    getStore()
      .load()
      .catch((): Design => DEFAULT_DESIGN)
      .then((loaded) => {
        if (!alive) return;
        if (!chosen.current) setDesignState(loaded);
        setReady(true);
      });
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [initialDesign, getStore]);

  useLayoutEffect(() => {
    document.documentElement.dataset.design = design;
  }, [design]);

  const setDesign = useCallback(
    (next: Design) => {
      chosen.current = true;
      setDesignState(next);
      getStore()
        .save(next)
        .catch(() => {
          // The choice stays for this session; it is not remembered.
        });
    },
    [getStore],
  );

  const value = useMemo(() => design, [design]);
  if (!ready) return null;
  return (
    <SetDesignContext.Provider value={setDesign}>
      <DesignContext.Provider value={value}>{children}</DesignContext.Provider>
    </SetDesignContext.Provider>
  );
}
