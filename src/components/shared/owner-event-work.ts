import { createContext, useContext, useLayoutEffect } from 'react';

/** Event tools hold a switch lock while they have work that cannot be discarded. */
export const OwnerEventWork = createContext<(() => () => void) | null>(null);

export function useOwnerEventBlock(blocked: boolean) {
  const acquire = useContext(OwnerEventWork);
  useLayoutEffect(() => {
    if (blocked) return acquire?.();
  }, [acquire, blocked]);
}
