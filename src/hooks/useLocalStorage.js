import { useCallback, useDebugValue, useEffect, useState } from 'react'

/**
 * useLocalStorage — useState that survives page reloads.
 *
 * - Lazy initial state: localStorage is read only once, on mount.
 * - Functional updates work exactly like setState(prev => next).
 * - Syncs across browser tabs through the `storage` event.
 *
 * @example
 * const [theme, setTheme] = useLocalStorage('theme', 'dark')
 */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => readStorage(key, initialValue))

  // Shows "key → value" next to the hook in React DevTools.
  useDebugValue(`${key} → ${JSON.stringify(value)}`)

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage can be full or blocked (private mode) — the in-memory state still works.
    }
  }, [key, value])

  useEffect(() => {
    function onStorage(event) {
      if (event.key === key && event.newValue !== null) {
        try {
          setValue(JSON.parse(event.newValue))
        } catch {
          /* ignore malformed values written by someone else */
        }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])

  const remove = useCallback(() => {
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* ignore */
    }
    setValue(typeof initialValue === 'function' ? initialValue() : initialValue)
  }, [key, initialValue])

  return [value, setValue, remove]
}

function readStorage(key, initialValue) {
  const fallback = typeof initialValue === 'function' ? initialValue() : initialValue
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}
