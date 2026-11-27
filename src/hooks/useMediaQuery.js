import { useCallback, useDebugValue, useSyncExternalStore } from 'react'

/**
 * useMediaQuery — subscribe to a CSS media query from JavaScript.
 *
 * Built on useSyncExternalStore: the browser's MediaQueryList is an *external store*.
 * React re-renders only when `matches` flips, and never shows a torn (inconsistent) value.
 *
 * @example
 * const isMobile = useMediaQuery('(max-width: 640px)')
 * const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
 */
export function useMediaQuery(query, serverFallback = false) {
  // `subscribe` must be stable — a new function every render would re-subscribe every render.
  const subscribe = useCallback(
    (onStoreChange) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onStoreChange)
      return () => mql.removeEventListener('change', onStoreChange)
    },
    [query],
  )

  const matches = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches, // getSnapshot → a primitive, so it is safe to recompute
    () => serverFallback, // getServerSnapshot → used during SSR / hydration
  )

  useDebugValue(`${query} → ${matches}`)

  return matches
}
