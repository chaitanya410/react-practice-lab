/** Join class names, skipping falsy values: cx('btn', active && 'active') */
export function cx(...classes) {
  return classes.filter(Boolean).join(' ')
}

/** Format milliseconds as mm:ss.cs (used by timers / stopwatches). */
export function formatDuration(ms) {
  const totalCs = Math.floor(ms / 10)
  const cs = totalCs % 100
  const s = Math.floor(totalCs / 100) % 60
  const m = Math.floor(totalCs / 6000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(m)}:${pad(s)}.${pad(cs)}`
}

/** Format a number as Indian Rupees. */
export function formatPrice(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
}

/** Pointer-move handler that feeds the `.spotlight` CSS effect with cursor coordinates. */
export function trackSpotlight(event) {
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${event.clientX - rect.left}px`)
  el.style.setProperty('--my', `${event.clientY - rect.top}px`)
}

/** Burn CPU on purpose — used to simulate slow renders/computations in performance demos. */
export function slowDown(ms = 1) {
  const end = performance.now() + ms
  while (performance.now() < end) {
    /* intentionally blocking */
  }
}
