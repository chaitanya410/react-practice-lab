import { useRef } from 'react'

/**
 * useRenderCount — how many times has this component function run?
 *
 * A debugging helper used by the performance demos (React.memo, useCallback …).
 * Mutating a ref during render is normally discouraged, but it is the classic,
 * side-effect-free way to *observe* re-renders. It never triggers a render itself.
 *
 * Note: the app does not wrap everything in <StrictMode> on purpose, otherwise
 * React would call each component twice in development and every count would double.
 */
export function useRenderCount() {
  const renders = useRef(0)
  // oxlint-disable-next-line react/refs -- intentional: observing renders is the whole point
  renders.current += 1
  // oxlint-disable-next-line react/refs
  return renders.current
}
