import { useCallback, useDebugValue, useState } from 'react'

/**
 * useToggle — a boolean state with a stable `toggle` function.
 *
 * - `toggle()` flips the value; `toggle(true|false)` forces it.
 * - `toggle` is memoised with useCallback, so it is safe to pass to memoised children
 *   and can be used directly as an onClick handler (the event object is ignored).
 *
 * @example
 * const [isOpen, toggleOpen, setOpen] = useToggle(false)
 * <button onClick={toggleOpen}>{isOpen ? 'Hide' : 'Show'}</button>
 */
export function useToggle(initialValue = false) {
  const [value, setValue] = useState(Boolean(initialValue))

  // Shows "on" / "off" next to the hook in React DevTools.
  useDebugValue(value ? 'on' : 'off')

  const toggle = useCallback((next) => {
    setValue((current) => (typeof next === 'boolean' ? next : !current))
  }, [])

  return [value, toggle, setValue]
}
