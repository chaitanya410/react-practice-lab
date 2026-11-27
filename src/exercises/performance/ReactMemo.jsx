import { Profiler, memo, useCallback, useEffect, useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Notes, RenderBadge, Switch } from '../../components/ui'
import { useRenderCount } from '../../hooks/useRenderCount'
import { users } from '../../lib/fakeApi'
import { slowDown } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. The basics                                                               */
/* -------------------------------------------------------------------------- */
function Greeting({ label, name }) {
  const renders = useRenderCount()
  return (
    <div className="list-item">
      <span className="grow">
        <span className="tiny subtle mono" style={{ display: 'block' }}>
          {label}
        </span>
        <span className="small">
          Hello, <strong>{name || 'stranger'}</strong> 👋
        </span>
      </span>
      <RenderBadge count={renders} />
    </div>
  )
}

// memo() returns a new component that skips rendering when its props are shallowly equal.
const MemoGreeting = memo(Greeting)

function BasicsDemo() {
  const [name, setName] = useState('Meera')
  const [clicks, setClicks] = useState(0)

  return (
    <Demo
      step={1}
      title="memo() in one picture"
      description={
        <>
          Both components get the same <code>name</code> prop. When the parent re-renders for an unrelated reason, only the
          memoised one skips work. Edit the name and both update.
        </>
      }
    >
      <div className="grid-2">
        <Field label="name (a prop)">
          {(id) => <input id={id} className="input" value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <div className="field">
          <span className="label">unrelated parent state</span>
          <Button variant="secondary" icon="plus" onClick={() => setClicks((c) => c + 1)}>
            Clicked {clicks} times
          </Button>
        </div>
      </div>
      <div className="list">
        <Greeting label="<Greeting />" name={name} />
        <MemoGreeting label="memo(Greeting)" name={name} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Shallow comparison pitfalls                                              */
/* -------------------------------------------------------------------------- */
const Probe = memo(function Probe({ label, verdict, ok }) {
  const renders = useRenderCount()
  return (
    <div className="panel stack-sm" style={{ padding: 12 }}>
      <code style={{ whiteSpace: 'normal' }}>{label}</code>
      <div className="row between">
        <span className={`tiny ${ok ? 'text-green' : 'text-rose'}`}>{verdict}</span>
        <RenderBadge count={renders} />
      </div>
    </div>
  )
})

const STABLE_STYLE = { color: 'var(--violet)' } // module-level constant → same reference forever
const noop = () => {}

function PitfallsDemo() {
  const [ticks, setTicks] = useState(0)

  return (
    <Demo
      step={2}
      title="What breaks memo?"
      description={
        <>
          <code>memo</code> compares each prop with <code>Object.is</code>. Anything created <strong>during render</strong> —
          objects, arrays, functions, JSX children — is new every time.
        </>
      }
      badge={<Badge tone="slate">parent renders: {ticks + 1}</Badge>}
      wide
    >
      <Button variant="secondary" icon="refresh" onClick={() => setTicks((t) => t + 1)}>
        Re-render parent
      </Button>
      <div className="grid-3">
        <Probe label="count={5}" verdict="primitive — stays memoised" ok count={5} />
        <Probe label="style={{ color }}" verdict="new object — memo broken" style={{ color: 'var(--violet)' }} />
        <Probe label="items={[1, 2, 3]}" verdict="new array — memo broken" items={[1, 2, 3]} />
        <Probe label="onSelect={() => {}}" verdict="new function — memo broken" onSelect={() => {}} />
        <Probe label="<Probe><span /></Probe>" verdict="new children — memo broken">
          <span />
        </Probe>
        <Probe label="style={STABLE_STYLE} onSelect={noop}" verdict="hoisted constants — stays memoised" ok style={STABLE_STYLE} onSelect={noop} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Custom comparison — arePropsEqual                                        */
/* -------------------------------------------------------------------------- */
function UserCard({ title, user }) {
  const renders = useRenderCount()
  return (
    <div className="panel stack-sm">
      <div className="row between">
        <span className="tiny subtle mono">{title}</span>
        <RenderBadge count={renders} />
      </div>
      <div className="row-nowrap">
        <span className="avatar" style={{ '--tone': `var(--${user.tone})` }}>
          {user.initials}
        </span>
        <span className="grow">
          <span className="small bold" style={{ display: 'block' }}>
            {user.name}
          </span>
          <span className="tiny subtle">last seen {user.lastSeen}</span>
        </span>
      </div>
    </div>
  )
}

const DefaultMemoCard = memo(UserCard)

// Return TRUE to SKIP the render (the opposite of shouldComponentUpdate!).
// Here we deliberately ignore `lastSeen`, which changes every second.
const CustomMemoCard = memo(UserCard, (prev, next) => prev.title === next.title && prev.user.id === next.user.id && prev.user.name === next.user.name)

const now = () => new Date().toLocaleTimeString()

function CustomCompareDemo() {
  const [user, setUser] = useState(() => ({ ...users[3], lastSeen: now() }))
  const [live, setLive] = useState(false)

  useEffect(() => {
    if (!live) return
    // Every second the server sends a NEW user object with a fresh `lastSeen`.
    const id = setInterval(() => setUser((u) => ({ ...u, lastSeen: now() })), 1000)
    return () => clearInterval(id)
  }, [live])

  return (
    <Demo
      step={3}
      title="Custom arePropsEqual"
      description={
        <>
          <code>memo(Component, arePropsEqual)</code> lets you decide what “equal” means. Powerful — but if you ignore a prop
          you <strong>display</strong>, the UI goes stale.
        </>
      }
      badge={<Badge tone={live ? 'green' : 'slate'}>{live ? 'live' : 'paused'}</Badge>}
    >
      <div className="row between">
        <Switch checked={live} onChange={setLive} label="Receive live updates" />
        <Button
          size="sm"
          variant="secondary"
          icon="user"
          onClick={() => setUser((u) => ({ ...u, name: u.name === users[3].name ? 'Ananya I.' : users[3].name }))}
        >
          Rename
        </Button>
      </div>
      <div className="grid-2">
        <DefaultMemoCard title="memo(UserCard)" user={user} />
        <CustomMemoCard title="memo(UserCard, compareIdAndName)" user={user} />
      </div>
      <Callout tone="warning">
        The custom card skips every tick (cheap!) but its “last seen” is frozen until the name changes. Deep or partial
        comparisons are a trade-off, not a free win.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. A big list where only the edited row re-renders                          */
/* -------------------------------------------------------------------------- */
const TOPICS = ['hooks', 'memo', 'context', 'routing', 'tests', 'a11y', 'forms', 'suspense']
const INITIAL_TASKS = Array.from({ length: 200 }, (_, i) => ({
  id: i + 1,
  title: `Task #${i + 1} · review ${TOPICS[i % TOPICS.length]}`,
  done: i % 4 === 0,
}))

function TaskRow({ task, onToggle }) {
  slowDown(0.15) // a tiny bit of work per row, so the Profiler numbers are meaningful
  const renders = useRenderCount()
  return (
    <li className="list-item" style={{ padding: '6px 12px' }}>
      <label className="check-row grow" style={{ minWidth: 0 }}>
        <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />
        <span className="small truncate" style={task.done ? { textDecoration: 'line-through', opacity: 0.55 } : undefined}>
          {task.title}
        </span>
      </label>
      <RenderBadge count={renders} label="r" />
    </li>
  )
}

const MemoTaskRow = memo(TaskRow)

function MemoListDemo() {
  const [tasks, setTasks] = useState(INITIAL_TASKS)
  const [memoRows, setMemoRows] = useState(true)
  const [ticks, setTicks] = useState(0)
  const durationEl = useRef(null)

  // Stable callback (updater form + id argument) so it never breaks the rows’ memo.
  const onToggle = useCallback((id) => {
    // map() keeps the SAME object for untouched tasks → their props stay equal.
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  }, [])

  // Profiler reports how long the list took to render. We write to the DOM (not state)
  // because a state update here would trigger another commit → another onRender → a loop.
  function onRender(id, phase, actualDuration) {
    if (durationEl.current) durationEl.current.textContent = `${actualDuration.toFixed(1)} ms · ${phase}`
  }

  const done = tasks.filter((t) => t.done).length

  return (
    <Demo
      step={4}
      title="200 memoised rows"
      description="Tick any checkbox. With memo, only that one row re-renders (watch its r: badge) — the other 199 are skipped. Turn memo off and every row renders on every change."
      badge={<Badge tone="cyan">{done}/200 done</Badge>}
      wide
    >
      <div className="row between">
        <Switch checked={memoRows} onChange={setMemoRows} label="Wrap rows in memo()" />
        <div className="row">
          <Badge tone="amber" icon="clock">
            last commit: <span ref={durationEl}>— (dev only)</span>
          </Badge>
          <Button size="sm" variant="secondary" icon="refresh" onClick={() => setTicks((t) => t + 1)}>
            Re-render list ({ticks})
          </Button>
        </div>
      </div>
      <Profiler id="task-list" onRender={onRender}>
        <ul className="list" style={{ maxHeight: 320, overflowY: 'auto', gap: 6 }}>
          {tasks.map((task) =>
            memoRows ? (
              <MemoTaskRow key={task.id} task={task} onToggle={onToggle} />
            ) : (
              <TaskRow key={task.id} task={task} onToggle={onToggle} />
            ),
          )}
        </ul>
      </Profiler>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Should I memo this? — a decision helper                                  */
/* -------------------------------------------------------------------------- */
const QUESTIONS = [
  { id: 'often', text: 'The parent re-renders often (typing, timers, animations)' },
  { id: 'same', text: 'It usually receives the same props when that happens' },
  { id: 'slow', text: 'Its render is measurably slow in the Profiler (≈ 1ms+, or a big subtree)' },
  { id: 'stable', text: 'Its props are primitives or already memoised references' },
  { id: 'children', text: 'It receives JSX children or inline objects created by the parent' },
]

function verdict(answers) {
  if (answers.children && !answers.stable) {
    return { tone: 'danger', title: 'Skip memo (for now)', text: 'Props change on every render, so memo would compare and still re-render — pure overhead. Stabilise the props first.' }
  }
  if (answers.often && answers.same && answers.slow) {
    return answers.stable
      ? { tone: 'success', title: 'Memo it ✓', text: 'Frequent parent renders + identical props + an expensive render — the textbook case for memo().' }
      : { tone: 'warning', title: 'Memo + stabilise props', text: 'Worth memoising, but wrap callbacks/objects in useCallback/useMemo or memo will never hit.' }
  }
  return { tone: 'info', title: 'Probably not needed', text: 'Re-rendering is usually cheap. Try moving state down or passing children first — memo when the Profiler says so.' }
}

function ShouldIMemoDemo() {
  const [answers, setAnswers] = useState({ often: true, same: true, slow: false, stable: true, children: false })
  const result = verdict(answers)

  return (
    <Demo step={5} title="Should I memo this?" description="memo isn’t free: every render now pays for a props comparison. Tick what’s true for your component.">
      <ul className="list">
        {QUESTIONS.map((q) => (
          <li key={q.id} className="list-item">
            <label className="check-row grow">
              <input type="checkbox" checked={answers[q.id]} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.checked }))} />
              <span className="small">{q.text}</span>
            </label>
          </li>
        ))}
      </ul>
      <Callout tone={result.tone} title={result.title}>
        {result.text}
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function ReactMemoExercise() {
  return (
    <DemoGrid>
      <BasicsDemo />
      <CustomCompareDemo />
      <PitfallsDemo />
      <MemoListDemo />
      <ShouldIMemoDemo />
      <Notes
        items={[
          <>
            <code>memo(Component)</code> skips re-rendering when every prop is <code>Object.is</code>-equal to the previous
            render — a <strong>shallow</strong> comparison.
          </>,
          <>
            It only shields against <strong>parent</strong> re-renders. A memoised component still re-renders for its own
            state changes and for context it consumes.
          </>,
          <>
            Inline objects, arrays, functions and JSX <code>children</code> are new every render and silently break memo.
            Hoist constants or use <code>useMemo</code>/<code>useCallback</code>.
          </>,
          <>
            <code>arePropsEqual(prev, next)</code> returns <strong>true to skip</strong> — the inverse of{' '}
            <code>shouldComponentUpdate</code>. Deep comparisons can cost more than rendering.
          </>,
          <>
            Fast lists = memoised rows + a <strong>stable callback</strong> taking an id + immutable updates that keep untouched
            items’ references.
          </>,
          <>
            Measure with the React DevTools <strong>Profiler</strong> (or <code>{'<Profiler>'}</code>) before and after —
            don’t memo everything by default.
          </>,
          <>
            Cheaper alternatives first: <strong>move state down</strong> into the component that needs it, or lift content up
            and pass it as <code>children</code>.
          </>,
          <>
            Class components get the same behaviour from <code>PureComponent</code>; the <strong>React Compiler</strong> can
            apply memoisation automatically.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
