import { useId, useState } from 'react'
import { Badge, Button, Checklist, Demo, DemoGrid, Notes, Segmented, Stat, Switch } from '../../components/ui'
import { products } from '../../lib/fakeApi'

const STAR_PATH = 'm12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'
const LABELS = ['Terrible', 'Bad', 'Okay', 'Good', 'Excellent']

/** A single star; `fill` is 0…1 so fractional ratings (4.3) can be displayed. */
function Star({ fill = 0, size = 28, color = 'var(--amber)' }) {
  const clipId = useId() // unique per star instance — safe even with many ratings on a page
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width={24 * fill} height="24" />
        </clipPath>
      </defs>
      <path d={STAR_PATH} fill="none" stroke="color-mix(in srgb, var(--text) 28%, transparent)" strokeWidth="1.5" strokeLinejoin="round" />
      <path
        d={STAR_PATH}
        fill={color}
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        clipPath={`url(#${clipId})`}
        style={{ filter: fill > 0 ? `drop-shadow(0 0 6px color-mix(in srgb, ${color} 55%, transparent))` : 'none' }}
      />
    </svg>
  )
}

/* -------------------------------------------------------------------------- */
/* <StarRating> — the reusable component                                       */
/* -------------------------------------------------------------------------- */
/**
 * Controlled, accessible rating input.
 *   value / onChange  — controlled number (0 = no rating)
 *   max, size, color  — appearance
 *   readOnly          — display-only mode (supports fractions)
 *   allowClear        — clicking the selected star again resets to 0
 *
 * Accessibility: role="radiogroup" + role="radio" stars with a roving tabindex,
 * so Tab enters the group once and the arrow keys change the value.
 */
function StarRating({ value, onChange, max = 5, size = 28, color, readOnly = false, allowClear = true, label = 'Rating' }) {
  const [hover, setHover] = useState(0)
  const display = hover || value // hover previews, otherwise show the real value

  if (readOnly) {
    return (
      <div className="row-nowrap" style={{ gap: 2 }} role="img" aria-label={`${label}: ${value} out of ${max}`}>
        {Array.from({ length: max }, (_, i) => (
          <Star key={i} size={size} color={color} fill={Math.max(0, Math.min(1, value - i))} />
        ))}
      </div>
    )
  }

  function select(next) {
    onChange(allowClear && next === value ? 0 : next)
  }

  function onKeyDown(event) {
    const keys = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }
    let next = null
    if (event.key in keys) next = Math.min(max, Math.max(allowClear ? 0 : 1, value + keys[event.key]))
    else if (event.key === 'Home') next = allowClear ? 0 : 1
    else if (event.key === 'End') next = max
    else if (/^[0-9]$/.test(event.key) && Number(event.key) <= max) next = Number(event.key)
    if (next === null) return
    event.preventDefault()
    onChange(next)
    // Move focus to the newly selected star (roving tabindex).
    event.currentTarget.querySelectorAll('[role="radio"]')[Math.max(0, next - 1)]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="row-nowrap"
      style={{ gap: 2 }}
      onMouseLeave={() => setHover(0)}
      onKeyDown={onKeyDown}
    >
      {Array.from({ length: max }, (_, i) => {
        const starValue = i + 1
        const isFocusable = value ? starValue === value : starValue === 1
        return (
          <button
            key={starValue}
            type="button"
            role="radio"
            aria-checked={starValue === value}
            aria-label={`${starValue} star${starValue > 1 ? 's' : ''}`}
            tabIndex={isFocusable ? 0 : -1}
            onClick={() => select(starValue)}
            onMouseEnter={() => setHover(starValue)}
            onFocus={() => setHover(0)}
            style={{
              background: 'none',
              border: 0,
              padding: 2,
              cursor: 'pointer',
              borderRadius: 8,
              transform: hover === starValue ? 'scale(1.18)' : 'scale(1)',
              transition: 'transform .18s cubic-bezier(.22,1,.36,1)',
            }}
          >
            <Star size={size} color={color} fill={starValue <= display ? 1 : 0} />
          </button>
        )
      })}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 1. Rate your experience                                                     */
/* -------------------------------------------------------------------------- */
function RateExperience() {
  const [rating, setRating] = useState(0)
  const [submitted, setSubmitted] = useState(null)

  return (
    <Demo
      step={1}
      title="Rate your experience"
      description="Hover to preview, click to select, click the same star again to clear. Try the keyboard too: Tab in, then ← → , Home, End or a number key."
      badge={<Badge tone={rating ? 'amber' : 'slate'}>{rating ? `${rating}/5` : 'unrated'}</Badge>}
    >
      <div className="panel stack" style={{ alignItems: 'center', padding: 24 }}>
        <StarRating value={rating} onChange={setRating} size={40} label="Your rating" />
        <strong className="gradient-text" style={{ fontSize: 20, minHeight: 28 }}>
          {rating ? LABELS[rating - 1] : 'Tap a star'}
        </strong>
      </div>
      <div className="row">
        <Button icon="send" disabled={!rating} onClick={() => setSubmitted(rating)}>
          Submit review
        </Button>
        <Button variant="ghost" icon="refresh" disabled={!rating} onClick={() => setRating(0)}>
          Clear
        </Button>
      </div>
      {submitted !== null && (
        <p className="small muted fade-in" key={submitted}>
          ✅ Thanks! You rated us <strong>{submitted}</strong> — “{LABELS[submitted - 1]}”.
        </p>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Configurable                                                             */
/* -------------------------------------------------------------------------- */
const COLORS = {
  amber: 'var(--amber)',
  rose: 'var(--rose)',
  violet: 'var(--violet)',
  cyan: 'var(--cyan)',
}

function Configurable() {
  const [max, setMax] = useState(5)
  const [value, setValue] = useState(3)
  const [colorKey, setColorKey] = useState('amber')
  const [size, setSize] = useState(30)
  const [readOnly, setReadOnly] = useState(false)

  return (
    <Demo step={2} title="Reusable props" description="One component, many products: max, size, colour and read-only mode are all props.">
      <div className="panel row center" style={{ minHeight: 84 }}>
        <StarRating value={Math.min(value, max)} onChange={setValue} max={max} size={size} color={COLORS[colorKey]} readOnly={readOnly} />
      </div>
      <div className="row between">
        <Segmented
          ariaLabel="Max stars"
          value={String(max)}
          onChange={(v) => setMax(Number(v))}
          options={[
            { value: '5', label: '5 stars' },
            { value: '10', label: '10 stars' },
          ]}
        />
        <Switch checked={readOnly} onChange={setReadOnly} label="Read-only" />
      </div>
      <div className="row" style={{ gap: 6 }}>
        {Object.keys(COLORS).map((key) => (
          <button key={key} type="button" className="chip" aria-pressed={key === colorKey} onClick={() => setColorKey(key)}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[key] }} />
            {key}
          </button>
        ))}
      </div>
      <label className="field">
        <span className="label">Size · {size}px</span>
        <input type="range" className="range" min={16} max={44} value={size} onChange={(e) => setSize(Number(e.target.value))} />
      </label>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Read-only, fractional ratings + summary                                  */
/* -------------------------------------------------------------------------- */
const REVIEWED = products.slice(0, 6)

function ProductRatings() {
  const average = REVIEWED.reduce((sum, p) => sum + p.rating, 0) / REVIEWED.length
  // Distribution of rounded ratings, 5 → 1
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: REVIEWED.filter((p) => Math.round(p.rating) === stars).length,
  }))

  return (
    <Demo
      step={3}
      title="Fractional, read-only display"
      description="Partial stars use an SVG clipPath whose width is the fractional part (4.3 → the 5th star is 30% filled). useId keeps every clipPath id unique."
    >
      <div className="grid-2" style={{ alignItems: 'center' }}>
        <div className="stack-sm" style={{ alignItems: 'flex-start' }}>
          <span className="big-number">{average.toFixed(1)}</span>
          <StarRating value={average} readOnly size={20} label="Average rating" />
          <span className="tiny subtle">from {REVIEWED.length} products</span>
        </div>
        <div className="stack-sm">
          {distribution.map(({ stars, count }) => (
            <div key={stars} className="row-nowrap tiny">
              <span className="mono subtle" style={{ width: 14 }}>
                {stars}
              </span>
              <div className="grow" style={{ height: 6, borderRadius: 999, background: 'rgba(127,127,170,.18)', overflow: 'hidden' }}>
                <div style={{ width: `${(count / REVIEWED.length) * 100}%`, height: '100%', background: 'var(--amber)', borderRadius: 999 }} />
              </div>
              <span className="mono subtle" style={{ width: 14, textAlign: 'right' }}>
                {count}
              </span>
            </div>
          ))}
        </div>
      </div>
      <ul className="list">
        {REVIEWED.map((p) => (
          <li key={p.id} className="list-item row between">
            <span className="small truncate grow">{p.name}</span>
            <StarRating value={p.rating} readOnly size={16} label={p.name} />
            <span className="mono small" style={{ width: 28, textAlign: 'right' }}>
              {p.rating}
            </span>
          </li>
        ))}
      </ul>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Requirements                                                             */
/* -------------------------------------------------------------------------- */
function Requirements() {
  const [demo, setDemo] = useState(4)
  return (
    <Demo step={4} title="What the interviewer checks" description="Small component, lots of details.">
      <Checklist
        items={[
          'Hover previews the rating; leaving the component restores the selected value.',
          'Click selects; clicking the selected star again clears (configurable).',
          'Controlled API (value + onChange) so forms can own the value.',
          'Keyboard: radiogroup semantics, roving tabindex, arrows / Home / End / number keys.',
          'Configurable max, size, colour and a read-only mode.',
          'Read-only mode supports fractional values (4.3★).',
        ]}
      />
      <div className="row between panel">
        <span className="small muted">Mini instance</span>
        <StarRating value={demo} onChange={setDemo} size={18} label="Mini rating" />
        <Stat label="value" value={demo} tone="amber" />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function StarRatingExercise() {
  return (
    <DemoGrid>
      <RateExperience />
      <Configurable />
      <ProductRatings />
      <Requirements />
      <Notes
        items={[
          <>
            Keep two values: the committed <code>value</code> (prop) and a transient <code>hover</code> (local state).
            Render <code>hover || value</code>.
          </>,
          <>
            Make the component <strong>controlled</strong> — the parent owns the rating, the component only reports
            changes via <code>onChange</code>.
          </>,
          <>
            Stars are not decorative buttons: use <code>role=&quot;radiogroup&quot;</code>/<code>role=&quot;radio&quot;</code>{' '}
            with <code>aria-checked</code>, or real radio inputs.
          </>,
          <>
            A <strong>roving tabindex</strong> (only the selected star has <code>tabIndex=0</code>) makes the group a single
            Tab stop.
          </>,
          <>
            Use <code>useId</code> for SVG <code>clipPath</code>/<code>gradient</code> ids — duplicated ids across instances
            break rendering.
          </>,
          <>
            Generate stars with <code>{'Array.from({ length: max })'}</code>; the index is a fine <code>key</code> here
            because the list is static.
          </>,
          <>
            Derive labels (“Excellent”) from the value instead of storing them in state.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
