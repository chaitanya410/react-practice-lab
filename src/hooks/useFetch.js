import { useCallback, useDebugValue, useEffect, useEffectEvent, useState } from 'react'

/**
 * useFetch — run an async request and track { data, error, status }.
 *
 * - `fetcher` receives an AbortSignal: `(signal) => Promise<data>`.
 * - The request re-runs whenever a value in `deps` changes (like useEffect deps).
 * - Outdated requests are aborted, and their results are ignored → no race conditions.
 * - `refetch()` re-runs the request on demand (e.g. a "Retry" button).
 * - While re-fetching, the previous `data` is kept so the UI does not flash empty.
 *
 * @example
 * const { data: users, error, isLoading, refetch } = useFetch(
 *   (signal) => fetch(`/api/users?q=${query}`, { signal }).then((r) => r.json()),
 *   [query],
 * )
 */
export function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ status: 'loading', data: undefined, error: null })
  const [reloadToken, setReloadToken] = useState(0)

  // An Effect Event always sees the LATEST `fetcher` (and whatever it closes over)
  // without being a dependency — only `deps` decide when to re-fetch.
  const runFetcher = useEffectEvent((signal) => fetcher(signal))

  useEffect(
    () => {
      const controller = new AbortController()

      // Marking the new request as "loading" is part of syncing with the network (an external
      // system). The updater bails out (returns the same object) when already loading → no extra render.
      // oxlint-disable-next-line react/set-state-in-effect -- legitimate: a new request just started
      setState((prev) => (prev.status === 'loading' && !prev.error ? prev : { ...prev, status: 'loading', error: null }))

      Promise.resolve(runFetcher(controller.signal)).then(
        (data) => {
          if (!controller.signal.aborted) setState({ status: 'success', data, error: null })
        },
        (error) => {
          // An aborted request is not an error — a newer request replaced it.
          if (controller.signal.aborted || error?.name === 'AbortError') return
          setState((prev) => ({ ...prev, status: 'error', error }))
        },
      )

      // Cleanup runs before the next request and on unmount → cancel the stale one.
      return () => controller.abort()
    },
    // The caller owns the dependency list (same contract as useEffect / useMemo).
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- deps are forwarded from the caller
    [...deps, reloadToken],
  )

  const refetch = useCallback(() => setReloadToken((n) => n + 1), [])

  useDebugValue(state.status)

  return {
    data: state.data,
    error: state.error,
    status: state.status,
    isLoading: state.status === 'loading',
    refetch,
  }
}
