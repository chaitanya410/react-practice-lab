import { useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, Field, Icon, Notes, Switch } from '../../components/ui'
import { products } from '../../lib/fakeApi'
import { formatPrice } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. Independent vs shared state                                              */
/* -------------------------------------------------------------------------- */

// Owns its own state → two instances can never agree.
function IndependentCounter({ label }) {
  const [count, setCount] = useState(0)
  return (
    <div className="list-item row between">
      <span className="small">{label}</span>
      <Button size="sm" variant="secondary" onClick={() => setCount((c) => c + 1)}>
        Clicked {count}×
      </Button>
    </div>
  )
}

// Owns nothing → receives the value and a callback from its parent ("controlled component").
function SharedCounter({ label, count, onIncrement }) {
  return (
    <div className="list-item row between">
      <span className="small">{label}</span>
      <Button size="sm" onClick={onIncrement}>
        Clicked {count}×
      </Button>
    </div>
  )
}

function CountersDemo() {
  const [shared, setShared] = useState(0) // lifted to the closest common parent

  return (
    <Demo
      step={1}
      title="Before vs after lifting"
      description="Siblings can’t read each other’s state. To keep them in sync, remove state from the children, move it to their closest common parent, and pass it down as props."
    >
      <div className="panel stack-sm">
        <span className="tiny mono text-rose">Each child owns its state</span>
        <IndependentCounter label="Counter A" />
        <IndependentCounter label="Counter B" />
      </div>
      <div className="panel stack-sm">
        <span className="tiny mono text-green">Parent owns state → children are in sync</span>
        <SharedCounter label="Counter A" count={shared} onIncrement={() => setShared((c) => c + 1)} />
        <SharedCounter label="Counter B" count={shared} onIncrement={() => setShared((c) => c + 1)} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Temperature converter (the classic)                                      */
/* -------------------------------------------------------------------------- */
const SCALE_NAMES = { c: 'Celsius', f: 'Fahrenheit' }
const toCelsius = (f) => ((f - 32) * 5) / 9
const toFahrenheit = (c) => (c * 9) / 5 + 32

function tryConvert(value, convert) {
  const input = parseFloat(value)
  if (Number.isNaN(input)) return ''
  return String(Math.round(convert(input) * 100) / 100)
}

// A "dumb" input: it does not know about the other scale at all.
function TemperatureInput({ scale, value, onValueChange }) {
  return (
    <Field label={SCALE_NAMES[scale]}>
      {(id) => (
        <div style={{ position: 'relative' }}>
          <input
            id={id}
            className="input mono"
            inputMode="decimal"
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            style={{ paddingRight: 40, fontSize: 18, height: 48 }}
          />
          <span className="subtle mono" style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)' }}>
            °{scale.toUpperCase()}
          </span>
        </div>
      )}
    </Field>
  )
}

function BoilingVerdict({ celsius }) {
  if (celsius === '') return <Badge tone="slate">enter a number</Badge>
  const c = Number(celsius)
  if (c >= 100) return <Badge tone="rose" icon="zap">water boils</Badge>
  if (c <= 0) return <Badge tone="cyan" icon="sparkles">water freezes</Badge>
  return <Badge tone="green" icon="check">water stays liquid</Badge>
}

function TemperatureCalculator() {
  // Store only what the user typed and in which scale. The other value is DERIVED,
  // so the two inputs can never disagree.
  const [temperature, setTemperature] = useState({ scale: 'c', value: '37' })

  const celsius = temperature.scale === 'f' ? tryConvert(temperature.value, toCelsius) : temperature.value
  const fahrenheit = temperature.scale === 'c' ? tryConvert(temperature.value, toFahrenheit) : temperature.value

  // Map -20°C … 120°C onto the thermometer.
  const fill = celsius === '' ? 0 : Math.min(100, Math.max(0, ((Number(celsius) + 20) / 140) * 100))

  return (
    <Demo
      step={2}
      title="Temperature converter"
      description={
        <>
          Both inputs are controlled by the parent. Typing in one calls <code>onValueChange</code>; the parent stores the
          source of truth and computes the other value during render.
        </>
      }
      badge={<BoilingVerdict celsius={celsius} />}
    >
      <div className="row-nowrap" style={{ alignItems: 'stretch', gap: 16 }}>
        <div className="grow stack">
          <TemperatureInput scale="c" value={celsius} onValueChange={(value) => setTemperature({ scale: 'c', value })} />
          <TemperatureInput scale="f" value={fahrenheit} onValueChange={(value) => setTemperature({ scale: 'f', value })} />
        </div>
        <div
          aria-hidden
          style={{
            width: 22,
            borderRadius: 99,
            background: 'rgba(127,127,170,0.18)',
            border: '1px solid var(--glass-border)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: `${fill}%`,
              background: 'linear-gradient(0deg, var(--cyan), var(--amber) 60%, var(--rose))',
              transition: 'height .5s var(--ease-out)',
            }}
          />
        </div>
      </div>
      <div className="row">
        {[-10, 0, 37, 100].map((c) => (
          <button key={c} type="button" className="chip mono" onClick={() => setTemperature({ scale: 'c', value: String(c) })}>
            {c}°C
          </button>
        ))}
      </div>
      <p className="tiny subtle">
        Source of truth: <code>{JSON.stringify(temperature)}</code>
      </p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Accordion — the parent decides which panel is open                       */
/* -------------------------------------------------------------------------- */
const FAQ = [
  {
    q: 'What does “lifting state up” mean?',
    a: 'Moving state from several components to their closest common parent, then passing it down via props.',
  },
  {
    q: 'How does a child update lifted state?',
    a: 'The parent passes a callback prop (e.g. onShow). The child calls it; the parent updates its state; everyone re-renders.',
  },
  {
    q: 'Is this “one-way data flow”?',
    a: 'Yes — data flows down as props, events flow up as callbacks. There is a single source of truth for every piece of state.',
  },
  {
    q: 'When should I use context instead?',
    a: 'When the common parent is far away and many layers would just forward the props (prop drilling).',
  },
]

function Panel({ title, isActive, onShow, children }) {
  return (
    <div className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 0, padding: 0 }}>
      <button
        type="button"
        aria-expanded={isActive}
        onClick={onShow}
        className="row between"
        style={{
          width: '100%',
          padding: '12px 14px',
          background: 'none',
          border: 0,
          cursor: 'pointer',
          textAlign: 'left',
          fontWeight: 600,
          flexWrap: 'nowrap',
          color: isActive ? 'var(--text)' : 'var(--text-2)',
        }}
      >
        <span>{title}</span>
        <Icon name="chevronDown" size={16} style={{ flex: 'none', transform: isActive ? 'rotate(180deg)' : 'none', transition: 'transform .25s' }} />
      </button>
      {isActive && (
        <div className="small muted fade-in" style={{ padding: '0 14px 14px' }}>
          {children}
        </div>
      )}
    </div>
  )
}

function AccordionDemo() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [allowMany, setAllowMany] = useState(false)
  const [openSet, setOpenSet] = useState(() => new Set([0]))

  function show(index) {
    if (allowMany) {
      setOpenSet((prev) => {
        const next = new Set(prev)
        if (next.has(index)) next.delete(index)
        else next.add(index)
        return next
      })
    } else {
      setActiveIndex((current) => (current === index ? null : index))
    }
  }

  return (
    <Demo
      step={3}
      title="Accordion: one panel at a time"
      description={
        <>
          If each <code>Panel</code> had its own <code>isOpen</code> state, the parent couldn’t close the others. Lifting{' '}
          <code>activeIndex</code> into the parent makes the rule easy to enforce.
        </>
      }
      badge={<Badge tone="violet">{allowMany ? `${openSet.size} open` : `active: ${activeIndex ?? 'none'}`}</Badge>}
    >
      <Switch checked={allowMany} onChange={setAllowMany} label="Allow multiple open panels" />
      <div className="list">
        {FAQ.map((item, index) => (
          <Panel key={item.q} title={item.q} isActive={allowMany ? openSet.has(index) : activeIndex === index} onShow={() => show(index)}>
            {item.a}
          </Panel>
        ))}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Filterable product table — siblings sharing filter state                 */
/* -------------------------------------------------------------------------- */
const CATALOG = products.slice(0, 24)

function SearchBar({ filterText, inStockOnly, onFilterTextChange, onInStockOnlyChange }) {
  return (
    <div className="row between panel">
      <div className="grow" style={{ position: 'relative', minWidth: 200 }}>
        <Icon
          name="search"
          size={16}
          style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}
        />
        <input
          className="input"
          type="search"
          placeholder="Search products…"
          value={filterText}
          onChange={(e) => onFilterTextChange(e.target.value)}
          style={{ paddingLeft: 38 }}
          aria-label="Search products"
        />
      </div>
      <Switch checked={inStockOnly} onChange={onInStockOnlyChange} label="In stock only" />
    </div>
  )
}

function ProductTable({ items, filterText, inStockOnly }) {
  const q = filterText.trim().toLowerCase()
  const visible = items.filter((p) => (!inStockOnly || p.stock > 0) && (!q || p.name.toLowerCase().includes(q)))

  if (visible.length === 0) return <Empty icon="search">No products match these filters.</Empty>

  // Group by category to render a header row per category.
  const groups = visible.reduce((acc, p) => {
    ;(acc[p.category] ??= []).push(p)
    return acc
  }, {})

  const cell = { padding: '8px 12px', textAlign: 'left' }

  return (
    <div className="panel" style={{ padding: 0, maxHeight: 340, overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
        <thead>
          <tr className="subtle tiny" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            <th style={cell}>Name</th>
            <th style={{ ...cell, textAlign: 'right' }}>Price</th>
            <th style={{ ...cell, textAlign: 'right' }}>Stock</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(groups).map(([category, rows]) => (
            <CategoryRows key={category} category={category} rows={rows} cell={cell} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CategoryRows({ category, rows, cell }) {
  return (
    <>
      <tr>
        <th colSpan={3} style={{ ...cell, background: 'var(--surface-2)', color: 'var(--violet)', fontSize: 12 }}>
          {category}
        </th>
      </tr>
      {rows.map((p) => (
        <tr key={p.id} style={{ borderTop: '1px solid var(--glass-border)', color: p.stock === 0 ? 'var(--rose)' : undefined }}>
          <td style={cell}>{p.name}</td>
          <td style={{ ...cell, textAlign: 'right' }} className="mono">
            {formatPrice(p.price)}
          </td>
          <td style={{ ...cell, textAlign: 'right' }}>
            {p.stock === 0 ? <Badge tone="rose">sold out</Badge> : p.stock < 5 ? <Badge tone="amber">{p.stock} left</Badge> : <span className="mono subtle">{p.stock}</span>}
          </td>
        </tr>
      ))}
    </>
  )
}

function FilterableProductTable() {
  // Both siblings need these two values → they live in the closest common parent.
  const [filterText, setFilterText] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)

  return (
    <Demo
      wide
      step={4}
      title="Thinking in React: filterable product table"
      description={
        <>
          <code>SearchBar</code> changes the filters and <code>ProductTable</code> reads them. Neither owns the state —{' '}
          <code>FilterableProductTable</code> does, and wires them together with props + callbacks.
        </>
      }
    >
      <SearchBar
        filterText={filterText}
        inStockOnly={inStockOnly}
        onFilterTextChange={setFilterText}
        onInStockOnlyChange={setInStockOnly}
      />
      <ProductTable items={CATALOG} filterText={filterText} inStockOnly={inStockOnly} />
      <Callout tone="info">
        Component tree: <code>FilterableProductTable</code> (state) → <code>SearchBar</code> (writes via callbacks) +{' '}
        <code>ProductTable</code> (reads via props).
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function LiftingStateUpExercise() {
  return (
    <DemoGrid>
      <CountersDemo />
      <TemperatureCalculator />
      <AccordionDemo />
      <FilterableProductTable />
      <Notes
        items={[
          <>
            When two components need the same changing data, <strong>lift the state</strong> to their closest common
            parent and pass it down as props.
          </>,
          <>
            Data flows <strong>down</strong> (props); changes flow <strong>up</strong> through callbacks like{' '}
            <code>onChange</code> / <code>onShow</code>. This is React’s one-way data flow.
          </>,
          <>
            Each piece of state should have a <strong>single source of truth</strong>. Store the minimum (what the user
            typed) and <strong>derive</strong> the rest during render.
          </>,
          <>
            A component driven entirely by props is <strong>controlled</strong> by its parent; one with local state is{' '}
            <strong>uncontrolled</strong>. Reusable widgets often support both.
          </>,
          <>
            Lift only as high as needed — lifting too high re-renders more of the tree and couples unrelated parts.
          </>,
          <>
            If the common parent is far away and props must pass through many layers, reach for{' '}
            <strong>composition</strong> (children) or <strong>context</strong>.
          </>,
          <>
            “Thinking in React”: build a static version, find the minimal state, decide where it lives, then add inverse
            data flow.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
