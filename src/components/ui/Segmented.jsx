import { useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

/**
 * Segmented — pill tab switcher with an animated, measured thumb.
 *
 * options: [{ value, label, icon? }]
 * useLayoutEffect measures the active button *before paint*, so the thumb never flickers.
 */
export function Segmented({ options, value, onChange, ariaLabel }) {
  const containerRef = useRef(null)
  const buttonsRef = useRef(new Map())
  const [thumb, setThumb] = useState(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = buttonsRef.current.get(value)
      if (el) setThumb({ left: el.offsetLeft, width: el.offsetWidth })
    }
    measure()
    // Re-measure when sizes change (e.g. the web font finishes loading).
    const observer = new ResizeObserver(measure)
    if (containerRef.current) observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [value, options.length])

  return (
    <div className="segmented" role="tablist" aria-label={ariaLabel} ref={containerRef}>
      {thumb && <span className="segmented-thumb" style={{ left: thumb.left, width: thumb.width }} aria-hidden />}
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={opt.value === value}
          onClick={() => onChange(opt.value)}
          // React 19: ref callbacks can return a cleanup function.
          ref={(el) => {
            buttonsRef.current.set(opt.value, el)
            return () => buttonsRef.current.delete(opt.value)
          }}
        >
          {opt.icon && <Icon name={opt.icon} size={15} />}
          {opt.label}
        </button>
      ))}
    </div>
  )
}
