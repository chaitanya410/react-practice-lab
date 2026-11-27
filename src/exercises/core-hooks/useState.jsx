import { useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, LogPanel, Notes, RenderBadge, Stat, Switch } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { useRenderCount } from '../../hooks/useRenderCount'

/* -------------------------------------------------------------------------- */
/* 1. Counter — direct values vs functional (updater) updates + batching       */
/* -------------------------------------------------------------------------- */
function Counter() {
  const [count, setCount] = useState(0)
  const renders = useRenderCount()

  function addThreeWrong() {
    // All three calls read the same `count` snapshot of THIS render → only +1.
    setCount(count + 1)
    setCount(count + 1)
    setCount(count + 1)
  }

  function addThreeRight() {
    // Updater functions are queued and each receives the latest pending state → +3.
    setCount((c) => c + 1)
    setCount((c) => c + 1)
    setCount((c) => c + 1)
  }

  return (
    <Demo
      step={1}
      title="Counter & functional updates"
      description={
        <>
          <code>setCount(count + 1)</code> three times adds only one, because <code>count</code> is a snapshot. Updater
          functions queue correctly — and all three updates are <strong>batched</strong> into one render.
        </>
      }
      badge={<RenderBadge count={renders} />}
    >
      <div className="panel row between">
        <div className="big-number">{count}</div>
        <div className="row">
          <Button variant="secondary" iconOnly icon="minus" aria-label="Decrement" onClick={() => setCount((c) => c - 1)} />
          <Button variant="secondary" iconOnly icon="plus" aria-label="Increment" onClick={() => setCount((c) => c + 1)} />
          <Button variant="ghost" iconOnly icon="refresh" aria-label="Reset" onClick={() => setCount(0)} />
        </div>
      </div>
      <div className="grid-2">
        <Button variant="danger" onClick={addThreeWrong}>
          +3 using <code>count + 1</code>
        </Button>
        <Button variant="success" onClick={addThreeRight}>
          +3 using <code>{'c => c + 1'}</code>
        </Button>
      </div>
      <p className="tiny subtle">Watch the render badge: each “+3” click causes exactly one re-render.</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Objects — copy with spread, never mutate                                 */
/* -------------------------------------------------------------------------- */
const ROLES = ['Frontend Engineer', 'Full-stack Engineer', 'UI Engineer', 'Tech Lead']

function ProfileEditor() {
  const [profile, setProfile] = useState({
    name: 'Aarav',
    role: ROLES[0],
    remote: true,
    skills: { react: 4, css: 3 },
  })

  // Generic field updater — spread the previous object and overwrite one key.
  const update = (field, value) => setProfile((prev) => ({ ...prev, [field]: value }))

  // Nested objects must be copied at every level that changes.
  const updateSkill = (skill, value) =>
    setProfile((prev) => ({ ...prev, skills: { ...prev.skills, [skill]: value } }))

  function mutateWrongly() {
    // ❌ Same object reference → Object.is(prev, next) is true → React bails out, no re-render.
    // oxlint-disable-next-line react/immutability -- deliberate anti-pattern for the demo
    profile.name = profile.name + '!'
    setProfile(profile)
  }

  return (
    <Demo
      step={2}
      title="Object state"
      description={
        <>
          Update objects immutably with the spread operator. React compares state with <code>Object.is</code>, so a
          mutated object looks “unchanged”.
        </>
      }
    >
      <div className="grid-2">
        <Field label="Name">
          {(id) => <input id={id} className="input" value={profile.name} onChange={(e) => update('name', e.target.value)} />}
        </Field>
        <Field label="Role">
          {(id) => (
            <select id={id} className="select" value={profile.role} onChange={(e) => update('role', e.target.value)}>
              {ROLES.map((role) => (
                <option key={role}>{role}</option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <div className="grid-2">
        {Object.entries(profile.skills).map(([skill, level]) => (
          <Field key={skill} label={`${skill.toUpperCase()} skill · ${level}/5`}>
            {(id) => (
              <input
                id={id}
                type="range"
                className="range"
                min={1}
                max={5}
                value={level}
                onChange={(e) => updateSkill(skill, Number(e.target.value))}
              />
            )}
          </Field>
        ))}
      </div>
      <div className="row between">
        <Switch checked={profile.remote} onChange={(value) => update('remote', value)} label="Open to remote work" />
        <Button variant="danger" size="sm" onClick={mutateWrongly}>
          Mutate directly
        </Button>
      </div>
      <pre className="json-view">{JSON.stringify(profile, null, 2)}</pre>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Arrays — add / toggle / remove immutably, derive the rest                */
/* -------------------------------------------------------------------------- */
function TodoList() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn useState', done: true },
    { id: 2, text: 'Understand batching', done: false },
    { id: 3, text: 'Never mutate state', done: false },
  ])
  const [text, setText] = useState('')

  function add(event) {
    event.preventDefault()
    const value = text.trim()
    if (!value) return
    setTodos((prev) => [...prev, { id: crypto.randomUUID(), text: value, done: false }]) // add → spread
    setText('')
  }

  const toggle = (id) => setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))) // update → map
  const remove = (id) => setTodos((prev) => prev.filter((t) => t.id !== id)) // remove → filter

  // Derived state: computed during render, NOT stored in another useState.
  const remaining = todos.filter((t) => !t.done).length

  return (
    <Demo
      step={3}
      title="Array state"
      description={
        <>
          Use <code>[...arr, item]</code> to add, <code>map</code> to update and <code>filter</code> to remove. Never{' '}
          <code>push</code> / <code>splice</code> state arrays.
        </>
      }
      badge={<Badge tone={remaining ? 'amber' : 'green'}>{remaining} left</Badge>}
    >
      <form className="row-nowrap" onSubmit={add}>
        <input className="input" placeholder="Add a task…" value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" icon="plus" disabled={!text.trim()}>
          Add
        </Button>
      </form>
      <ul className="list">
        {todos.map((todo) => (
          <li key={todo.id} className="list-item">
            <label className="check-row grow">
              <input type="checkbox" checked={todo.done} onChange={() => toggle(todo.id)} />
              <span className="truncate" style={todo.done ? { textDecoration: 'line-through', opacity: 0.55 } : undefined}>
                {todo.text}
              </span>
            </label>
            <Button variant="ghost" size="sm" iconOnly icon="trash" aria-label={`Delete ${todo.text}`} onClick={() => remove(todo.id)} />
          </li>
        ))}
      </ul>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Lazy initial state                                                       */
/* -------------------------------------------------------------------------- */
/* Demo-only instrumentation: refs are read during render purely to *display* call counts. */
/* oxlint-disable react/refs */
function LazyInit() {
  const eagerCalls = useRef(0)
  const lazyCalls = useRef(0)

  function buildBigList(counter) {
    counter.current += 1 // count how many times the "expensive" initializer runs
    return Array.from({ length: 5000 }, (_, i) => i)
  }

  // ❌ The function is CALLED on every render (result is ignored after the first).
  const [eager] = useState(buildBigList(eagerCalls))
  // ✅ React calls the initializer only once, on mount.
  const [lazy] = useState(() => buildBigList(lazyCalls))

  const [text, setText] = useState('')

  return (
    <Demo
      step={4}
      title="Lazy initialisation"
      description={
        <>
          <code>useState(fn())</code> runs <code>fn</code> on every render. <code>{'useState(() => fn())'}</code> runs it
          once. Type below to trigger re-renders.
        </>
      }
    >
      <input className="input" placeholder="Type to re-render…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="grid-2">
        <Stat label="useState(build())" value={`${eagerCalls.current} calls`} tone="rose" />
        <Stat label="useState(() => build())" value={`${lazyCalls.current} call`} tone="green" />
      </div>
      <p className="tiny subtle">
        Both lists hold {eager.length.toLocaleString()} / {lazy.length.toLocaleString()} items — same result, very different cost.
      </p>
    </Demo>
  )
}
/* oxlint-enable react/refs */

/* -------------------------------------------------------------------------- */
/* 5. State is a snapshot                                                      */
/* -------------------------------------------------------------------------- */
function SnapshotDemo() {
  const [message, setMessage] = useState('Hello 👋')
  const { logs, log, clear } = useLogs()

  function sendLater() {
    log(`Click → scheduled “${message}” to send in 2s`, 'cyan')
    // This closure captured `message` from the render in which the click happened.
    setTimeout(() => log(`Sent “${message}” — the snapshot, not the latest text`, 'green'), 2000)
  }

  return (
    <Demo
      step={5}
      title="State as a snapshot"
      description="Every render has its own props, state and event handlers. A timeout started in one render keeps seeing that render’s values."
    >
      <div className="row-nowrap">
        <input className="input" value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Message" />
        <Button icon="send" onClick={sendLater}>
          Send in 2s
        </Button>
      </div>
      <Callout tone="info">Click “Send”, then quickly edit the text. The log still prints the old value.</Callout>
      <LogPanel logs={logs} onClear={clear} height={140} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseStateExercise() {
  return (
    <DemoGrid>
      <Counter />
      <ProfileEditor />
      <TodoList />
      <LazyInit />
      <SnapshotDemo />
      <Notes
        items={[
          <>
            <code>useState</code> returns <code>[value, setValue]</code>. Calling the setter <strong>schedules</strong> a
            re-render; it does not change the variable in the current render.
          </>,
          <>
            Use the <strong>updater form</strong> <code>{'setX(prev => next)'}</code> whenever the next state depends on the
            previous one.
          </>,
          <>
            React <strong>batches</strong> multiple updates in the same event into a single render — since React 18 this
            also applies to timeouts, promises and native events.
          </>,
          <>
            State must be treated as <strong>immutable</strong>. Copy objects/arrays (<code>...spread</code>,{' '}
            <code>map</code>, <code>filter</code>) — React bails out when <code>Object.is(prev, next)</code> is true.
          </>,
          <>
            Pass a function for <strong>lazy initial state</strong> when the initial value is expensive to compute.
          </>,
          <>
            Don’t mirror props or store <strong>derived values</strong> in state — compute them during render.
          </>,
          <>
            State is tied to a component’s <strong>position</strong> in the tree. Changing its <code>key</code> resets it.
          </>,
          <>
            Event handlers and timeouts capture the state <strong>snapshot</strong> of the render they were created in.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
