import { useEffect, useRef } from 'react'
import { cx } from '../../lib/utils'
import { Button } from './Button'
import { Icon } from './Icon'

/** Spinner — gradient loading ring. */
export function Spinner({ size = 18, className }) {
  return <span className={cx('spinner', className)} style={{ '--size': `${size}px` }} role="status" aria-label="Loading" />
}

/** Skeleton — shimmering placeholder block. */
export function Skeleton({ width = '100%', height = 14, radius, className, style }) {
  return <span className={cx('skeleton', className)} style={{ display: 'block', width, height, borderRadius: radius, ...style }} />
}

/** Empty — dashed empty-state box. */
export function Empty({ icon = 'sparkles', children }) {
  return (
    <div className="empty">
      <Icon name={icon} size={22} />
      <div>{children}</div>
    </div>
  )
}

/**
 * LogPanel — dark console that prints entries created by the useLogs() hook.
 * Auto-scrolls to the newest line.
 */
export function LogPanel({ logs, onClear, title = 'console', height = 200, emptyText = 'Interact with the demo to see logs…' }) {
  const bodyRef = useRef(null)

  useEffect(() => {
    const el = bodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [logs])

  return (
    <div className="log-panel">
      <div className="log-head">
        <span className="row-nowrap" style={{ gap: 8 }}>
          <Icon name="terminal" size={14} />
          {title}
        </span>
        {onClear && (
          <Button variant="ghost" size="sm" onClick={onClear} disabled={logs.length === 0}>
            Clear
          </Button>
        )}
      </div>
      <div className="log-body" ref={bodyRef} style={{ height }}>
        {logs.length === 0 ? (
          <div className="log-empty">{emptyText}</div>
        ) : (
          logs.map((entry) => (
            <div key={entry.id} className="log-line" data-tone={entry.tone}>
              <span className="log-time">{entry.time}</span>
              <span className="log-msg">{entry.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

/**
 * RenderBadge — shows a render count and flashes every time it changes.
 * Pair it with the useRenderCount() hook.
 */
export function RenderBadge({ count, label = 'renders' }) {
  return (
    <span key={count} className="render-badge" title="How many times this component has rendered">
      <Icon name="refresh" size={12} strokeWidth={2.4} />
      {label}: {count}
    </span>
  )
}
