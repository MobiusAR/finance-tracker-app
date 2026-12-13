'use client';

import { useSyncExternalStore } from 'react';

export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => serverValue
  );
}

/** Touch-first or narrow screens get bottom sheets instead of centred dialogs. */
export function useSheetLayout() {
  return useMediaQuery('(pointer: coarse), (max-width: 639.98px)');
}
