import { useId, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Notes } from '../../components/ui'

/* -------------------------------------------------------------------------- */
/* 1. Accessible field — label, hint and error wired together                 */
/* -------------------------------------------------------------------------- */
function PasswordField({ label = 'Password' }) {
  const id = useId() // one call per component…
  const hintId = `${id}-hint` // …then derive every related id from it
  const errorId = `${id}-error`
  const [value, setValue] = useState('')
  const [visible, setVisible] = useState(false)
  const tooShort = value.length > 0 && value.length < 8

  return (
    <div className="stack">
      <div className="field">
        <label className="label" htmlFor={id}>
          {label}
        </label>
        <div className="row-nowrap">
          <input
            id={id}
            type={visible ? 'text' : 'password'}
            className="input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={tooShort}
            // Screen readers announce the hint — and the error when there is one.
            aria-describedby={tooShort ? `${hintId} ${errorId}` : hintId}
          />
          <Button
            variant="secondary"
            iconOnly
            icon={visible ? 'eyeOff' : 'eye'}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-controls={id}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
          />
        </div>
        <span id={hintId} className="help">
          Use at least 8 characters.
        </span>
        {tooShort && (
          <span id={errorId} className="error-text">
            Too short — {8 - value.length} more character{8 - value.length === 1 ? '' : 's'} needed.
          </span>
        )}
      </div>
      <pre className="json-view">{`<label htmlFor="${id}">
<input id="${id}"
       aria-describedby="${tooShort ? `${hintId} ${errorId}` : hintId}">
<span id="${hintId}">`}</pre>
    </div>
  )
}

function AccessibleFieldDemo() {
  return (
    <Demo
      step={1}
      title="Wire up accessibility attributes"
      description={
        <>
          <code>htmlFor</code>, <code>aria-describedby</code> and <code>aria-controls</code> all need an <code>id</code>.{' '}
          <code>useId</code> generates one that is unique and stable.
        </>
      }
    >
      <PasswordField />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Many instances — hardcoded ids vs useId                                 */
/* -------------------------------------------------------------------------- */
function HardcodedEmailField({ label }) {
  // ❌ Every instance renders the SAME id → duplicate ids in the document.
  return (
    <div className="field">
      <label className="label" htmlFor="hardcoded-email">
        {label} <code>hardcoded-email</code>
      </label>
      <input id="hardcoded-email" className="input" placeholder="you@example.dev" />
    </div>
  )
}

function UniqueEmailField({ label }) {
  const id = useId() // ✅ each instance gets its own id
  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label} <code>{id}</code>
      </label>
      <input id={id} className="input" placeholder="you@example.dev" />
    </div>
  )
}

function ManyInstancesDemo() {
  return (
    <Demo
      wide
      step={3}
      title="The same component, rendered twice"
      description="Click each label. On the left, the second label focuses the FIRST input — both inputs share one id. On the right, every instance is isolated."
    >
      <div className="grid-2">
        <div className="panel stack">
          <Badge tone="rose" icon="x">
            Hardcoded id
          </Badge>
          <HardcodedEmailField label="Work email" />
          <HardcodedEmailField label="Personal email" />
        </div>
        <div className="panel stack">
          <Badge tone="green" icon="check">
            useId()
          </Badge>
          <UniqueEmailField label="Work email" />
          <UniqueEmailField label="Personal email" />
        </div>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. One id, many derived ids                                                */
/* -------------------------------------------------------------------------- */
const SHIPPING_FIELDS = [
  { key: 'name', label: 'Full name', placeholder: 'Aarav Sharma' },
  { key: 'city', label: 'City', placeholder: 'Pune' },
  { key: 'pin', label: 'PIN code', placeholder: '411001' },
]

function ShippingForm() {
  const id = useId()

  return (
    <form className="stack" aria-labelledby={`${id}-title`} aria-describedby={`${id}-desc`} onSubmit={(e) => e.preventDefault()}>
      <div>
        <h4 id={`${id}-title`}>Shipping address</h4>
        <p id={`${id}-desc`} className="tiny subtle">
          The form itself is labelled by its heading and described by this sentence.
        </p>
      </div>
      <div className="grid-3">
        {SHIPPING_FIELDS.map((field) => (
          <div key={field.key} className="field">
            <label className="label" htmlFor={`${id}-${field.key}`}>
              {field.label}
            </label>
            <input id={`${id}-${field.key}`} className="input" placeholder={field.placeholder} />
          </div>
        ))}
      </div>
      <ul className="list" style={{ gap: 4 }}>
        {['title', 'desc', ...SHIPPING_FIELDS.map((f) => f.key)].map((suffix) => (
          <li key={suffix} className="list-item tiny mono" style={{ padding: '5px 10px' }}>
            {`${id}-${suffix}`}
          </li>
        ))}
      </ul>
    </form>
  )
}

function PrefixDemo() {
  return (
    <Demo
      step={2}
      title="Prefix pattern"
      description={
        <>
          Calling <code>useId</code> once per field would work, but one call plus suffixes like{' '}
          <code>{'`${id}-email`'}</code> is cleaner and keeps related ids visibly grouped.
        </>
      }
    >
      <ShippingForm />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Why not Math.random() or a counter?                                     */
/* -------------------------------------------------------------------------- */
let renderCounter = 0

function CounterIdInput() {
  // ❌ A brand-new id on EVERY render — the label/aria link changes while the user types.
  // oxlint-disable-next-line react/globals -- deliberate anti-pattern for the demo
  renderCounter += 1
  const id = `input-${renderCounter}`
  const [text, setText] = useState('')

  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        Counter id: <code>{id}</code>
      </label>
      <input id={id} className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type — watch the id change" />
    </div>
  )
}

function SsrSimulation() {
  const reactId = useId()
  const [run, setRun] = useState(null)

  function simulate() {
    // Pretend the server rendered the HTML, then the browser hydrated it.
    setRun({
      random: [`field-${Math.random().toString(36).slice(2, 7)}`, `field-${Math.random().toString(36).slice(2, 7)}`],
      // The server process has already rendered other requests, so its global counter is ahead.
      counter: ['field-42', 'field-1'],
      // useId is derived from the component’s position in the tree → identical on both sides.
      useId: [reactId, reactId],
    })
  }

  const rows = run
    ? [
        { label: 'Math.random()', values: run.random },
        { label: 'let counter++', values: run.counter },
        { label: 'useId()', values: run.useId },
      ]
    : []

  return (
    <Demo
      step={4}
      title="Why not Math.random() or a counter?"
      description="With server rendering, the HTML is produced on the server and hydrated in the browser. Both renders must produce the same ids."
    >
      <Button icon="refresh" onClick={simulate}>
        Simulate server render + hydration
      </Button>
      {run && (
        <ul className="list">
          {rows.map((row) => {
            const match = row.values[0] === row.values[1]
            return (
              <li key={row.label} className="list-item small" style={{ flexWrap: 'wrap' }}>
                <strong className="mono" style={{ minWidth: 120 }}>
                  {row.label}
                </strong>
                <span className="grow mono tiny subtle">
                  server <code>{row.values[0]}</code> · client <code>{row.values[1]}</code>
                </span>
                <Badge tone={match ? 'green' : 'rose'}>{match ? 'match' : 'hydration mismatch'}</Badge>
              </li>
            )
          })}
        </ul>
      )}
      <CounterIdInput />
      <Callout tone="info">The SSR run is simulated (this app is client-rendered), but the counter input above is live.</Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Radio groups with fieldset & legend                                     */
/* -------------------------------------------------------------------------- */
function RadioGroup({ legend, hint, options, value, onChange }) {
  const id = useId()
  const hintId = `${id}-hint`

  return (
    <fieldset aria-describedby={hintId} style={{ border: '1px solid var(--glass-border)', borderRadius: 14, padding: '10px 14px 14px', margin: 0, minWidth: 0 }}>
      <legend className="label" style={{ padding: '0 6px' }}>
        {legend}
      </legend>
      <div className="stack-sm">
        {options.map((option) => {
          const optionId = `${id}-${option.value}`
          return (
            <label key={option.value} htmlFor={optionId} className="check-row">
              {/* name={id}: radios in THIS group are linked, and other instances never clash. */}
              <input type="radio" id={optionId} name={id} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
              {option.label}
            </label>
          )
        })}
      </div>
      <span id={hintId} className="help" style={{ display: 'block', marginTop: 8 }}>
        {hint}
      </span>
    </fieldset>
  )
}

function RadioGroupDemo() {
  const [hook, setHook] = useState('useState')
  const [level, setLevel] = useState('2-3')

  return (
    <Demo
      step={5}
      title="Radio groups"
      description={
        <>
          Radios are grouped by <code>name</code>. Two groups with a hardcoded <code>name=&quot;choice&quot;</code> would
          merge into one. Using the generated id as the name keeps every instance independent.
        </>
      }
      badge={<Badge tone="violet">{hook} · {level} yrs</Badge>}
    >
      <div className="grid-2">
        <RadioGroup
          legend="Favourite hook"
          hint="Pick one."
          value={hook}
          onChange={setHook}
          options={[
            { value: 'useState', label: 'useState' },
            { value: 'useEffect', label: 'useEffect' },
            { value: 'useMemo', label: 'useMemo' },
          ]}
        />
        <RadioGroup
          legend="Experience"
          hint="Years with React."
          value={level}
          onChange={setLevel}
          options={[
            { value: '0-1', label: '0–1 years' },
            { value: '2-3', label: '2–3 years' },
            { value: '4+', label: '4+ years' },
          ]}
        />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseIdExercise() {
  return (
    <DemoGrid>
      <AccessibleFieldDemo />
      <PrefixDemo />
      <ManyInstancesDemo />
      <SsrSimulation />
      <RadioGroupDemo />
      <Notes
        items={[
          <>
            <code>useId()</code> returns a unique string that is <strong>stable</strong> across re-renders and{' '}
            <strong>identical</strong> on the server and the client — it is derived from the component’s position in the
            tree.
          </>,
          <>
            Use it to connect accessibility attributes: <code>htmlFor</code>/<code>id</code>,{' '}
            <code>aria-describedby</code>, <code>aria-labelledby</code>, <code>aria-controls</code> and radio{' '}
            <code>name</code>.
          </>,
          <>
            Call it <strong>once per component</strong> and derive the rest: <code>{'`${id}-hint`'}</code>,{' '}
            <code>{'`${id}-error`'}</code>.
          </>,
          <>
            <strong>Not for list keys</strong> — keys must come from your data so they stay attached to the right item.
          </>,
          <>
            <code>Math.random()</code> and global counters differ between server and client →{' '}
            <strong>hydration mismatch</strong>; counters in render even change on every render.
          </>,
          <>
            Hardcoded ids break as soon as a component renders twice — duplicate ids are invalid HTML and wire labels to
            the wrong input.
          </>,
          <>
            Generated ids contain special characters, so don’t use them in CSS selectors (or escape with{' '}
            <code>CSS.escape</code>).
          </>,
          <>
            Several React roots on one page? Pass <code>{"createRoot(el, { identifierPrefix: 'app2-' })"}</code>. (This
            app’s <code>{'<Field>'}</code> component uses <code>useId</code> internally.)
          </>,
        ]}
      />
    </DemoGrid>
  )
}
