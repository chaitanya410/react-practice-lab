import { cx } from '../../lib/utils'
import { Icon } from './Icon'

/** DemoGrid — responsive grid that holds the Demo cards of an exercise. */
export function DemoGrid({ children, className }) {
  return <div className={cx('demo-grid', className)}>{children}</div>
}

/**
 * Demo — one glass "playground" card.
 *
 * <Demo step={1} title="Counter" description="…" badge={<Badge>…</Badge>} wide>
 *   …live demo…
 * </Demo>
 */
export function Demo({ title, description, step, badge, wide = false, className, children }) {
  return (
    <section className={cx('demo glass glass-edge', wide && 'wide', className)}>
      <header className="demo-head">
        <div style={{ minWidth: 0 }}>
          <h3 className="demo-title">
            {step != null && <span className="demo-step">{String(step).padStart(2, '0')}</span>}
            {title}
          </h3>
          {description && <p className="demo-desc">{description}</p>}
        </div>
        {badge}
      </header>
      <div className="demo-body">{children}</div>
    </section>
  )
}

/**
 * Notes — the "interview cheat-sheet" card shown at the end of every exercise.
 * items: array of strings or JSX (use <code> and <strong> freely).
 */
export function Notes({ title = 'Key takeaways', items = [] }) {
  return (
    <section className="notes glass glass-edge demo wide">
      <div className="notes-head">
        <span className="notes-icon">
          <Icon name="lightbulb" size={18} />
        </span>
        <div>
          <h3 className="notes-title">{title}</h3>
          <p className="tiny subtle">Revise these before an interview</p>
        </div>
      </div>
      <ol className="notes-list">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ol>
    </section>
  )
}

/** Callout — inline hint box. tone: 'info' | 'success' | 'warning' | 'danger' */
const CALLOUT_ICONS = { info: 'info', success: 'checkCircle', warning: 'alert', danger: 'alert' }

export function Callout({ tone = 'info', title, children, className }) {
  return (
    <div className={cx('callout', className)} data-tone={tone} role={tone === 'danger' ? 'alert' : undefined}>
      <Icon name={CALLOUT_ICONS[tone] ?? 'info'} size={17} />
      <div>
        {title && <strong className="callout-title">{title}</strong>}
        {children}
      </div>
    </div>
  )
}

/** Badge — small pill. tone: violet | indigo | cyan | pink | green | amber | rose | blue | slate */
export function Badge({ tone = 'violet', icon, children, className }) {
  return (
    <span className={cx('badge', className)} data-tone={tone}>
      {icon && <Icon name={icon} size={13} strokeWidth={2.2} />}
      {children}
    </span>
  )
}

/** Checklist — list of requirements with check marks (used by the machine-coding rounds). */
export function Checklist({ items = [] }) {
  return (
    <ul className="list">
      {items.map((item, i) => (
        <li key={i} className="list-item" style={{ alignItems: 'flex-start' }}>
          <span className="text-green" style={{ marginTop: 3, flex: 'none' }}>
            <Icon name="checkCircle" size={16} />
          </span>
          <span className="small muted">{item}</span>
        </li>
      ))}
    </ul>
  )
}

/** Stat — label + big value tile. */
export function Stat({ label, value, tone, className }) {
  return (
    <div className={cx('stat', className)} data-tone={tone}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  )
}
