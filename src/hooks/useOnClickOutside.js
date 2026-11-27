import { useEffect, useEffectEvent } from 'react'

/**
 * useOnClickOutside — call `handler` when a pointer press happens outside the element(s).
 *
 * - Accepts a single ref or an array of refs (e.g. a trigger button + its popover).
 * - `enabled` lets you listen only while something is open — no wasted global listeners.
 * - The handler is wrapped in an Effect Event, so an inline arrow function does not
 *   cause the document listener to be removed and re-added on every render.
 *
 * @example
 * const menuRef = useRef(null)
 * useOnClickOutside(menuRef, () => setOpen(false), isOpen)
 * <div ref={menuRef}>…</div>
 */
export function useOnClickOutside(refOrRefs, handler, enabled = true) {
  const onOutside = useEffectEvent((event) => handler(event))

  useEffect(() => {
    if (!enabled) return

    function onPointerDown(event) {
      const refs = Array.isArray(refOrRefs) ? refOrRefs : [refOrRefs]
      const clickedInside = refs.some((ref) => ref.current?.contains(event.target))
      if (!clickedInside) onOutside(event)
    }

    // pointerdown (not click) closes menus before focus moves — and works for touch + pen.
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [refOrRefs, enabled])
}
