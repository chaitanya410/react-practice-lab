import { useEffect, useState } from 'react'

/**
 * useDebounce — returns `value`, but only after it has stopped changing for `delay` ms.
 *
 * Every keystroke re-runs the effect; the cleanup clears the previous timer,
 * so only the *last* value inside the quiet window "wins".
 *
 * @example
 * const debouncedQuery = useDebounce(query, 400)
 * useEffect(() => { search(debouncedQuery) }, [debouncedQuery])
 */
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])

  return debounced
}
