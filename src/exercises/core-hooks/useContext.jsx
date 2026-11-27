import { Component, createContext, useCallback, useContext, useMemo, useReducer, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Notes, RenderBadge, Switch } from '../../components/ui'
import { useRenderCount } from '../../hooks/useRenderCount'
import { sleep } from '../../lib/fakeApi'

/* -------------------------------------------------------------------------- */
/* 1. Prop drilling vs context                                                 */
/* -------------------------------------------------------------------------- */
const CurrentUserContext = createContext(null)

/** A visual "box" for one level of the component tree. */
function Level({ name, note, tone = 'slate', children }) {
  return (
    <div
      className="panel"
      data-tone={tone}
      style={{ padding: '10px 12px', borderLeft: '3px solid color-mix(in srgb, var(--tone) 70%, transparent)' }}
    >
      <div className="row between tiny">
        <span className="mono bold">{name}</span>
        <span style={{ color: 'var(--tone)' }}>{note}</span>
      </div>
      {children && <div style={{ marginTop: 8 }}>{children}</div>}
    </div>
  )
}

function UserChip({ user }) {
  return (
    <span className="row-nowrap small">
      <span className="avatar" style={{ width: 28, height: 28, fontSize: 11, borderRadius: 9 }}>
        {user.name.slice(0, 2).toUpperCase()}
      </span>
      {user.name}
    </span>
  )
}

// ❌ Prop drilling: Layout and Header don't need `user`, but must accept and forward it.
function DrillLayout({ user }) {
  return (
    <Level name="<Layout user>" note="forwards user ↓" tone="amber">
      <DrillHeader user={user} />
    </Level>
  )
}
function DrillHeader({ user }) {
  return (
    <Level name="<Header user>" note="forwards user ↓" tone="amber">
      <Level name="<Avatar user>" note="uses it ✓" tone="green">
        <UserChip user={user} />
      </Level>
    </Level>
  )
}

// ✅ Context: the middle layers know nothing about `user`.
function CtxLayout() {
  return (
    <Level name="<Layout>" note="no props">
      <CtxHeader />
    </Level>
  )
}
function CtxHeader() {
  return (
    <Level name="<Header>" note="no props">
      <CtxAvatar />
    </Level>
  )
}
function CtxAvatar() {
  const user = useContext(CurrentUserContext)
  return (
    <Level name="<Avatar>" note="useContext ✓" tone="green">
      <UserChip user={user} />
    </Level>
  )
}

function PropDrillingDemo() {
  const [name, setName] = useState('Aarav Sharma')
  const user = useMemo(() => ({ name: name || 'Anonymous' }), [name])

  return (
    <Demo
      step={1}
      title="Prop drilling vs context"
      description="Both trees render the same avatar. On the left every layer forwards the prop; on the right the Avatar reads it straight from context."
      wide
    >
      <Field label="Signed-in user (owned by the top component)">
        {(id) => <input id={id} className="input" value={name} onChange={(e) => setName(e.target.value)} />}
      </Field>
      <div className="grid-2">
        <div className="stack-sm">
          <Badge tone="amber" icon="alert">
            Prop drilling
          </Badge>
          <Level name="<App>" note="owns user" tone="violet">
            <DrillLayout user={user} />
          </Level>
        </div>
        <div className="stack-sm">
          <Badge tone="green" icon="checkCircle">
            Context
          </Badge>
          {/* React 19: render the context itself as the provider — <Ctx.Provider> still works too. */}
          <CurrentUserContext value={user}>
            <Level name="<App>" note="provides user" tone="violet">
              <CtxLayout />
            </Level>
          </CurrentUserContext>
        </div>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Provider + custom hook that guards against a missing provider            */
/* -------------------------------------------------------------------------- */
// `null` default → lets useAccent() detect that no <AccentProvider> is above it.
const AccentContext = createContext(null)
const ACCENTS = ['violet', 'cyan', 'pink', 'green', 'amber']

function AccentProvider({ children }) {
  const [accent, setAccent] = useState('violet')
  const value = useMemo(() => ({ accent, setAccent }), [accent])
  return <AccentContext value={value}>{children}</AccentContext>
}

function useAccent() {
  const ctx = useContext(AccentContext)
  if (!ctx) throw new Error('useAccent() must be used inside <AccentProvider>.')
  return ctx
}

function AccentPicker() {
  const { accent, setAccent } = useAccent()
  return (
    <div className="row">
      {ACCENTS.map((tone) => (
        <button key={tone} type="button" className="chip" aria-pressed={tone === accent} data-tone={tone} onClick={() => setAccent(tone)}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--tone)' }} />
          {tone}
        </button>
      ))}
    </div>
  )
}

function AccentPreview() {
  const { accent } = useAccent()
  return (
    <div
      className="panel row between"
      data-tone={accent}
      style={{
        borderColor: 'color-mix(in srgb, var(--tone) 45%, transparent)',
        background: 'color-mix(in srgb, var(--tone) 10%, var(--surface))',
      }}
    >
      <div>
        <div className="bold" style={{ color: 'var(--tone)' }}>
          Deeply nested card
        </div>
        <div className="tiny subtle">reads the accent with useAccent()</div>
      </div>
      <Badge tone={accent} icon="sparkles">
        {accent}
      </Badge>
    </div>
  )
}

/** Tiny error boundary so the "outside the provider" error is shown instead of crashing the page. */
class CatchError extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <Callout tone="danger" title="Thrown by useAccent()">
          {this.state.error.message}
        </Callout>
      )
    }
    return this.props.children
  }
}

function AccentDemo() {
  const [showOutside, setShowOutside] = useState(false)

  return (
    <Demo
      step={2}
      title="Provider + guarded custom hook"
      description={
        <>
          Wrap <code>useContext</code> in a custom hook that <strong>throws</strong> when there is no provider. Consumers get
          a clear error instead of a mysterious <code>undefined</code>.
        </>
      }
    >
      <AccentProvider>
        <AccentPicker />
        <AccentPreview />
      </AccentProvider>
      <Switch checked={showOutside} onChange={setShowOutside} label="Render <AccentPreview> outside the provider" />
      {showOutside && (
        <CatchError>
          <AccentPreview />
        </CatchError>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Auth context — app-wide user session                                     */
/* -------------------------------------------------------------------------- */
const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isPending, setIsPending] = useState(false)

  const login = useCallback(async (name) => {
    setIsPending(true)
    await sleep(700) // pretend to call an auth API
    setUser({ name: name.trim() || 'Guest', role: 'Frontend Engineer', since: new Date().toLocaleTimeString() })
    setIsPending(false)
  }, [])

  const logout = useCallback(() => setUser(null), [])

  // Stable functions + useMemo → consumers only re-render when user / isPending change.
  const value = useMemo(() => ({ user, isPending, login, logout }), [user, isPending, login, logout])
  return <AuthContext value={value}>{children}</AuthContext>
}

function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth() must be used inside <AuthProvider>.')
  return ctx
}

function NavBar() {
  const { user, logout } = useAuth()
  return (
    <div className="panel row between" style={{ padding: '10px 14px' }}>
      <span className="row-nowrap small bold">
        <span className="gradient-text">●</span> Acme Dashboard
      </span>
      {user ? (
        <span className="row-nowrap">
          <span className="small muted">Hi, {user.name.split(' ')[0]}</span>
          <Button size="sm" variant="ghost" onClick={logout}>
            Log out
          </Button>
        </span>
      ) : (
        <Badge tone="slate" icon="lock">
          guest
        </Badge>
      )}
    </div>
  )
}

function LoginForm() {
  const { login, isPending } = useAuth()
  const [name, setName] = useState('Diya Patel')
  return (
    <form
      className="row-nowrap"
      onSubmit={(e) => {
        e.preventDefault()
        login(name)
      }}
    >
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" disabled={isPending} />
      <Button type="submit" icon="user" loading={isPending}>
        Log in
      </Button>
    </form>
  )
}

function Protected({ children }) {
  const { user } = useAuth()
  if (!user) {
    return (
      <Callout tone="warning" title="Protected content">
        Log in to see the dashboard. This guard reads the session from context — no props needed.
      </Callout>
    )
  }
  return children
}

function DashboardCard() {
  const { user } = useAuth()
  return (
    <div className="panel fade-in">
      <div className="bold">Welcome back, {user.name} 🎉</div>
      <div className="small muted">
        {user.role} · session started at {user.since}
      </div>
    </div>
  )
}

function AuthDemo() {
  return (
    <Demo
      step={3}
      title="Auth context"
      description="A NavBar, a login form and a route guard all share one session — the classic real-world context use-case."
    >
      <AuthProvider>
        <NavBar />
        <LoginFormOrNothing />
        <Protected>
          <DashboardCard />
        </Protected>
      </AuthProvider>
    </Demo>
  )
}

function LoginFormOrNothing() {
  const { user } = useAuth()
  return user ? null : <LoginForm />
}

/* -------------------------------------------------------------------------- */
/* 4. Who re-renders? Memoising the context value                              */
/* -------------------------------------------------------------------------- */
const CountContext = createContext(null)

function CountProvider({ memoize, children }) {
  const [count, setCount] = useState(0)
  const [ticks, setTicks] = useState(0)
  const increment = useCallback(() => setCount((c) => c + 1), [])

  const memoized = useMemo(() => ({ count, increment }), [count, increment])
  // ❌ Without useMemo a brand-new object is created on every provider render,
  //    so every consumer re-renders even though `count` did not change.
  const value = memoize ? memoized : { count, increment }

  return (
    <CountContext value={value}>
      <Button variant="secondary" size="sm" icon="refresh" onClick={() => setTicks((t) => t + 1)}>
        Re-render the provider ({ticks})
      </Button>
      {/* `children` were created by the parent, so they are NOT re-rendered just because the provider was. */}
      {children}
    </CountContext>
  )
}

function CountReader() {
  const { count } = useContext(CountContext)
  const renders = useRenderCount()
  return (
    <div className="list-item row between">
      <span className="small">
        Reads <code>count</code> → <strong>{count}</strong>
      </span>
      <RenderBadge count={renders} />
    </div>
  )
}

function IncrementButton() {
  const { increment } = useContext(CountContext)
  const renders = useRenderCount()
  return (
    <div className="list-item row between">
      <Button size="sm" icon="plus" onClick={increment}>
        increment()
      </Button>
      <RenderBadge count={renders} />
    </div>
  )
}

function NotAConsumer() {
  const renders = useRenderCount()
  return (
    <div className="list-item row between">
      <span className="small muted">Doesn’t read the context</span>
      <RenderBadge count={renders} />
    </div>
  )
}

function RerenderDemo() {
  const [memoize, setMemoize] = useState(false)
  return (
    <Demo
      step={4}
      title="Who re-renders?"
      description={
        <>
          Every consumer re-renders when the context <strong>value</strong> changes identity. Toggle memoisation, then click
          “Re-render the provider”.
        </>
      }
    >
      <Switch checked={memoize} onChange={setMemoize} label="Memoise value with useMemo" />
      <CountProvider memoize={memoize}>
        <div className="list">
          <CountReader />
          <IncrementButton />
          <NotAConsumer />
        </div>
      </CountProvider>
      <p className="tiny subtle">
        Notice: clicking <code>increment()</code> also re-renders the button, even though it never reads{' '}
        <code>count</code>. Demo 5 fixes that.
      </p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Split state and dispatch into two contexts                               */
/* -------------------------------------------------------------------------- */
const TodosStateContext = createContext(null)
const TodosDispatchContext = createContext(null)

const TASKS = ['Write tests', 'Review PR', 'Fix flaky build', 'Update docs', 'Refactor hook', 'Pair with a junior']

function todosReducer(todos, action) {
  switch (action.type) {
    case 'added':
      return [...todos, { id: action.id, text: action.text, done: false }]
    case 'toggled':
      return todos.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t))
    case 'cleared_done':
      return todos.filter((t) => !t.done)
    default:
      throw new Error(`Unknown action: ${action.type}`)
  }
}

function TodosProvider({ children }) {
  const [todos, dispatch] = useReducer(todosReducer, [
    { id: 1, text: 'Learn useContext', done: true },
    { id: 2, text: 'Split my contexts', done: false },
  ])
  // `dispatch` is guaranteed stable, so the dispatch context value NEVER changes.
  return (
    <TodosStateContext value={todos}>
      <TodosDispatchContext value={dispatch}>{children}</TodosDispatchContext>
    </TodosStateContext>
  )
}

function AddTodoButtons() {
  const dispatch = useContext(TodosDispatchContext) // dispatch only → unaffected by todo changes
  const renders = useRenderCount()
  return (
    <div className="panel row between">
      <Button
        size="sm"
        icon="plus"
        onClick={() => dispatch({ type: 'added', id: crypto.randomUUID(), text: TASKS[Math.floor(Math.random() * TASKS.length)] })}
      >
        Add task
      </Button>
      <Button size="sm" variant="ghost" icon="trash" onClick={() => dispatch({ type: 'cleared_done' })}>
        Clear done
      </Button>
      <RenderBadge count={renders} label="dispatch-only" />
    </div>
  )
}

function TodoItems() {
  const todos = useContext(TodosStateContext) // state → re-renders on every change
  const dispatch = useContext(TodosDispatchContext)
  const renders = useRenderCount()
  return (
    <div className="stack-sm">
      <div className="row between">
        <span className="tiny subtle">{todos.length} tasks</span>
        <RenderBadge count={renders} label="state reader" />
      </div>
      <ul className="list" style={{ maxHeight: 180, overflowY: 'auto' }}>
        {todos.map((todo) => (
          <li key={todo.id} className="list-item">
            <label className="check-row grow">
              <input type="checkbox" checked={todo.done} onChange={() => dispatch({ type: 'toggled', id: todo.id })} />
              <span className="small" style={todo.done ? { textDecoration: 'line-through', opacity: 0.55 } : undefined}>
                {todo.text}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SplitContextDemo() {
  return (
    <Demo
      step={5}
      title="Split state & dispatch"
      description={
        <>
          Put <code>todos</code> and <code>dispatch</code> in <strong>separate</strong> contexts. Components that only
          dispatch never re-render when the list changes.
        </>
      }
    >
      <TodosProvider>
        <AddTodoButtons />
        <TodoItems />
      </TodosProvider>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseContextExercise() {
  return (
    <DemoGrid>
      <PropDrillingDemo />
      <AccentDemo />
      <AuthDemo />
      <RerenderDemo />
      <SplitContextDemo />
      <Notes
        items={[
          <>
            <code>createContext(default)</code> → wrap a subtree in <code>{'<Ctx value={…}>'}</code> (React 19; the old{' '}
            <code>{'<Ctx.Provider>'}</code> still works) → read it anywhere below with <code>useContext(Ctx)</code>.
          </>,
          <>
            <code>useContext</code> returns the value of the <strong>nearest</strong> provider above. The default value is
            only used when there is no provider at all.
          </>,
          <>
            Context removes <strong>prop drilling</strong> for app-wide data (theme, auth, locale). It transports state — pair
            it with <code>useState</code>/<code>useReducer</code> to actually manage it.
          </>,
          <>
            Every consumer re-renders when the value changes (<code>Object.is</code>) — <code>React.memo</code> cannot stop
            that. Memoise object values with <code>useMemo</code>/<code>useCallback</code>.
          </>,
          <>
            <strong>Split contexts</strong> by how often they change (state vs dispatch, user vs theme) so consumers subscribe
            only to what they need.
          </>,
          <>
            Expose a <strong>custom hook</strong> (<code>useAuth</code>) that throws outside its provider — better errors and a
            single import for consumers.
          </>,
          <>
            Passing <code>children</code> into a provider keeps non-consumers from re-rendering when the provider’s state
            changes.
          </>,
          <>
            For frequently changing global state with fine-grained selectors, reach for an external store (Zustand, Redux,
            or <code>useSyncExternalStore</code>).
          </>,
        ]}
      />
    </DemoGrid>
  )
}
