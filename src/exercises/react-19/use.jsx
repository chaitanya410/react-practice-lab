import { Component, Suspense, createContext, use, useEffect, useState, useTransition } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Icon, Notes, Segmented, Skeleton, Spinner, Stat, Switch } from '../../components/ui'
import { api, fakeRequest, posts, products, users } from '../../lib/fakeApi'

/*
 * use(resource) reads a Promise or a Context during render.
 *  - Promise pending  → the component SUSPENDS (nearest <Suspense> shows its fallback)
 *  - Promise resolved → returns the value
 *  - Promise rejected → throws to the nearest error boundary
 *
 * Golden rule: never create the promise during render — every render would create a NEW
 * promise and suspend forever. Create it in an event handler, a lazy initialiser, a
 * module-level cache, a loader, or a Server Component.
 */

/* -------------------------------------------------------------------------- */
/* 1. use(promise) + Suspense + a promise cache                                */
/* -------------------------------------------------------------------------- */
const userCache = new Map()

function fetchUserCached(id) {
  // Same id → same promise object → use() resolves instantly the second time.
  if (!userCache.has(id)) userCache.set(id, api.getUser(id, { delay: 1000 }))
  return userCache.get(id)
}

function UserCard({ userPromise }) {
  const user = use(userPromise) // suspends until the promise settles
  return (
    <div className="panel row-nowrap fade-in" style={{ gap: 14 }}>
      <span className="avatar" style={{ '--tone': `var(--${user.tone})`, width: 52, height: 52, fontSize: 16 }}>
        {user.initials}
      </span>
      <span className="grow truncate">
        <strong>{user.name}</strong>
        <span className="small muted" style={{ display: 'block' }}>
          {user.role} · {user.city}
        </span>
        <span className="tiny subtle mono" style={{ display: 'block' }}>
          {user.email}
        </span>
      </span>
    </div>
  )
}

function UserCardSkeleton() {
  return (
    <div className="panel row-nowrap" style={{ gap: 14 }}>
      <Skeleton width={52} height={52} radius={12} />
      <div className="grow stack-sm">
        <Skeleton width="55%" height={14} />
        <Skeleton width="75%" height={11} />
        <Skeleton width="40%" height={10} />
      </div>
    </div>
  )
}

function UserProfileDemo() {
  const [userId, setUserId] = useState(1)
  // Lazy initialiser → the first request is created exactly once, not on every render.
  const [userPromise, setUserPromise] = useState(() => fetchUserCached(1))
  const [smooth, setSmooth] = useState(true)
  const [isPending, startTransition] = useTransition()
  const [, setCacheVersion] = useState(0)

  function selectUser(id) {
    const promise = fetchUserCached(id) // the request starts HERE, in the event handler
    setUserId(id)
    // In a transition React keeps showing the old card instead of flashing the fallback.
    if (smooth) startTransition(() => setUserPromise(promise))
    else setUserPromise(promise)
  }

  return (
    <Demo
      step={1}
      title="use(promise) + Suspense"
      description={
        <>
          The card calls <code>use(userPromise)</code> and simply receives the user. Loading UI is declared once by the{' '}
          <code>{'<Suspense>'}</code> boundary around it.
        </>
      }
      badge={isPending ? <Spinner size={16} /> : <Badge tone="cyan">{userCache.size} cached</Badge>}
    >
      <div className="row">
        {users.slice(0, 5).map((user) => (
          <button key={user.id} type="button" className="chip" aria-pressed={user.id === userId} onClick={() => selectUser(user.id)}>
            {user.name.split(' ')[0]}
            {userCache.has(user.id) && <Icon name="bolt" size={12} />}
          </button>
        ))}
      </div>
      <div style={{ opacity: isPending ? 0.6 : 1, transition: 'opacity .2s' }}>
        <Suspense fallback={<UserCardSkeleton />}>
          <UserCard userPromise={userPromise} />
        </Suspense>
      </div>
      <div className="row between">
        <Switch checked={smooth} onChange={setSmooth} label="Wrap in startTransition" />
        <Button
          variant="ghost"
          size="sm"
          icon="trash"
          onClick={() => {
            userCache.clear()
            setCacheVersion((v) => v + 1)
          }}
        >
          Clear cache
        </Button>
      </div>
      <p className="tiny subtle">⚡ = already cached, renders instantly. Clear the cache and turn the switch off to see the fallback.</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. use(context) — allowed inside conditions                                 */
/* -------------------------------------------------------------------------- */
const AccentContext = createContext('violet')

const SKILLS = [
  { name: 'Hooks', hot: true },
  { name: 'Context', hot: false },
  { name: 'Suspense', hot: true },
  { name: 'Testing', hot: false },
  { name: 'Server Components', hot: true },
  { name: 'Routing', hot: false },
]

function SkillTag({ name, highlighted }) {
  if (!highlighted) return <span className="chip">{name}</span>

  // ✅ useContext can’t run after an early return — use() can.
  // The context is only read when this branch actually needs it.
  const accent = use(AccentContext)
  return (
    <span className="badge" data-tone={accent} style={{ height: 30, padding: '0 12px', fontSize: 13 }}>
      <Icon name="sparkles" size={13} />
      {name}
    </span>
  )
}

const ACCENT_OPTIONS = ['violet', 'cyan', 'pink', 'green'].map((value) => ({ value, label: value }))

function ConditionalContextDemo() {
  const [accent, setAccent] = useState('violet')

  return (
    <Demo
      step={2}
      title="use(context) in a condition"
      description={
        <>
          <code>use(SomeContext)</code> works like <code>useContext</code> but, unlike every other hook, it may be called
          inside <code>if</code> blocks and after early returns.
        </>
      }
    >
      <Segmented options={ACCENT_OPTIONS} value={accent} onChange={setAccent} ariaLabel="Accent colour" />
      {/* React 19: the context object itself is the provider. */}
      <AccentContext value={accent}>
        <div className="panel row">
          {SKILLS.map((skill) => (
            <SkillTag key={skill.name} name={skill.name} highlighted={skill.hot} />
          ))}
        </div>
      </AccentContext>
      <p className="tiny subtle">Only the highlighted tags read the context; the plain chips return before reaching use().</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. use() in a loop — parallel requests, no waterfall                         */
/* -------------------------------------------------------------------------- */
function loadDashboard() {
  // All three requests start at the same time…
  return [
    fakeRequest({ label: 'Users', value: users.length, tone: 'violet', ms: 500 }, { delay: 500 }),
    fakeRequest({ label: 'Products', value: products.length, tone: 'cyan', ms: 1000 }, { delay: 1000 }),
    fakeRequest({ label: 'Posts', value: posts.length, tone: 'pink', ms: 1500 }, { delay: 1500 }),
  ]
}

function DashboardStats({ promises }) {
  const stats = []
  // ✅ use() may be called in a loop (inside the component body).
  for (const promise of promises) stats.push(use(promise))

  const slowest = Math.max(...stats.map((s) => s.ms))
  const sum = stats.reduce((total, s) => total + s.ms, 0)

  return (
    <div className="stack fade-in">
      <div className="grid-3">
        {stats.map((s) => (
          <Stat key={s.label} label={s.label} value={s.value} tone={s.tone} />
        ))}
      </div>
      <Callout tone="success">
        Waited ≈ <strong>{(slowest / 1000).toFixed(1)}s</strong> (the slowest request) instead of{' '}
        <strong>{(sum / 1000).toFixed(1)}s</strong> — the requests ran in parallel.
      </Callout>
    </div>
  )
}

function ParallelDemo() {
  const [promises, setPromises] = useState(loadDashboard) // lazy initialiser
  const [isPending, startTransition] = useTransition()

  return (
    <Demo
      step={3}
      title="use() in a loop"
      description="Start every request first, then read them all. Because the promises already exist, nothing waits for anything else."
      badge={isPending ? <Spinner size={16} /> : <Badge tone="green">parallel</Badge>}
    >
      <Suspense
        fallback={
          <div className="grid-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={66} radius={12} />
            ))}
          </div>
        }
      >
        <DashboardStats promises={promises} />
      </Suspense>
      <div className="row">
        <Button variant="secondary" icon="refresh" onClick={() => setPromises(loadDashboard())}>
          Reload (show fallback)
        </Button>
        <Button variant="ghost" icon="refresh" onClick={() => startTransition(() => setPromises(loadDashboard()))}>
          Reload in a transition
        </Button>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Rejected promises → error boundary                                        */
/* -------------------------------------------------------------------------- */
class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    return this.state.error ? this.props.fallback(this.state.error) : this.props.children
  }
}

const QUOTES = [
  { text: 'Make it work, make it right, make it fast.', author: 'Kent Beck' },
  { text: 'Simplicity is prerequisite for reliability.', author: 'Edsger W. Dijkstra' },
  { text: 'UI is a function of state.', author: 'Every React developer, eventually' },
]

function loadQuote(attempt, shouldFail) {
  return fakeRequest(QUOTES[attempt % QUOTES.length], {
    delay: 900,
    failRate: shouldFail ? 1 : 0,
    errorMessage: 'Quote service returned 500 — the promise rejected',
  })
}

function Quote({ quotePromise }) {
  const quote = use(quotePromise) // a rejected promise is THROWN here
  return (
    <blockquote className="panel fade-in" style={{ margin: 0 }}>
      <p style={{ fontSize: 17, fontWeight: 600 }}>“{quote.text}”</p>
      <p className="small subtle" style={{ marginTop: 6 }}>
        — {quote.author}
      </p>
    </blockquote>
  )
}

function ErrorHandlingDemo() {
  const [attempt, setAttempt] = useState(0)
  const [quotePromise, setQuotePromise] = useState(() => loadQuote(0, false))

  function load(shouldFail) {
    const next = attempt + 1
    setAttempt(next)
    setQuotePromise(loadQuote(next, shouldFail))
  }

  return (
    <Demo
      step={4}
      title="Errors go to error boundaries"
      description={
        <>
          You can’t wrap <code>use()</code> in try/catch. A rejected promise is thrown to the nearest error boundary —
          Suspense handles “loading”, the boundary handles “failed”.
        </>
      }
    >
      <div className="row">
        <Button variant="success" icon="check" onClick={() => load(false)}>
          Load quote
        </Button>
        <Button variant="danger" icon="alert" onClick={() => load(true)}>
          Load (will fail)
        </Button>
      </div>
      {/* key={attempt} remounts the boundary, clearing a previous error for each new request. */}
      <ErrorBoundary
        key={attempt}
        fallback={(error) => (
          <Callout tone="danger" title="Caught by the error boundary">
            {error.message}
            <div style={{ marginTop: 8 }}>
              <Button variant="secondary" size="sm" icon="refresh" onClick={() => load(false)}>
                Retry
              </Button>
            </div>
          </Callout>
        )}
      >
        <Suspense
          fallback={
            <div className="panel stack-sm">
              <Skeleton width="85%" height={16} />
              <Skeleton width="30%" height={11} />
            </div>
          }
        >
          <Quote quotePromise={quotePromise} />
        </Suspense>
      </ErrorBoundary>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. useEffect fetching vs use()                                              */
/* -------------------------------------------------------------------------- */
function MiniUser({ user }) {
  return (
    <div className="list-item fade-in">
      <span className="avatar" style={{ '--tone': `var(--${user.tone})` }}>
        {user.initials}
      </span>
      <span className="grow truncate">
        <strong className="small">{user.name}</strong>
        <span className="tiny subtle" style={{ display: 'block' }}>
          {user.role}
        </span>
      </span>
    </div>
  )
}

// The classic way: fetch AFTER the first render, juggle loading state by hand.
// (The parent gives it key={id}, so its state resets for every new user.)
function EffectUser({ id }) {
  const [user, setUser] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false // guards against a slow, outdated response arriving last
    api.getUser(id, { delay: 900 }).then(
      (data) => !ignore && setUser(data),
      (err) => !ignore && setError(err),
    )
    return () => {
      ignore = true
    }
  }, [id])

  if (error) return <Callout tone="danger">{error.message}</Callout>
  if (!user) return <Skeleton height={58} radius={12} />
  return <MiniUser user={user} />
}

// The React 19 way: read the promise, let boundaries handle loading and errors.
function UseUser({ userPromise }) {
  return <MiniUser user={use(userPromise)} />
}

const COMPARISON = [
  ['Request starts', 'after render + commit', 'in the event handler'],
  ['Loading UI', 'manual if/else in every component', '<Suspense> boundary'],
  ['Errors', 'manual error state', 'error boundary'],
  ['Race conditions', 'ignore flag / AbortController', 'promise identity'],
]

function ComparisonDemo() {
  const [id, setId] = useState(2)
  const [userPromise, setUserPromise] = useState(() => api.getUser(2, { delay: 900 }))

  function pick(nextId) {
    setId(nextId)
    setUserPromise(api.getUser(nextId, { delay: 900 }))
  }

  return (
    <Demo
      step={5}
      title="useEffect fetching vs use()"
      description="Same request, two mental models. Pick a user and watch both columns load."
      wide
    >
      <div className="row">
        {users.slice(1, 6).map((user) => (
          <button key={user.id} type="button" className="chip" aria-pressed={user.id === id} onClick={() => pick(user.id)}>
            {user.name.split(' ')[0]}
          </button>
        ))}
      </div>
      <div className="grid-2">
        <div className="stack-sm">
          <Badge tone="amber">useEffect + useState</Badge>
          <EffectUser key={id} id={id} />
        </div>
        <div className="stack-sm">
          <Badge tone="green">use() + Suspense</Badge>
          <Suspense fallback={<Skeleton height={58} radius={12} />}>
            <UseUser userPromise={userPromise} />
          </Suspense>
        </div>
      </div>
      <ul className="list">
        {COMPARISON.map(([label, effect, withUse]) => (
          <li key={label} className="list-item small" style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr 1.3fr', gap: 12 }}>
            <strong>{label}</strong>
            <span className="text-amber">{effect}</span>
            <span className="text-green">{withUse}</span>
          </li>
        ))}
      </ul>
      <Callout tone="warning" title="In real apps">
        Most teams don’t hand-roll promise caches — frameworks (Next.js, React Router loaders) and libraries (TanStack
        Query) create and cache the promises, and <code>use()</code> or their own hooks read them.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseExercise() {
  return (
    <DemoGrid>
      <UserProfileDemo />
      <ConditionalContextDemo />
      <ParallelDemo />
      <ErrorHandlingDemo />
      <ComparisonDemo />
      <Notes
        items={[
          <>
            <code>use(resource)</code> reads a <strong>Promise</strong> or a <strong>Context</strong> during render. It is
            an API, not a regular hook.
          </>,
          <>
            Unlike other hooks, <code>use</code> can be called inside <strong>conditions and loops</strong> — but still only
            inside components or hooks, never in plain functions or try/catch.
          </>,
          <>
            A pending promise <strong>suspends</strong> the component; the nearest <code>{'<Suspense>'}</code> shows its
            fallback until it resolves.
          </>,
          <>
            A rejected promise is thrown to the nearest <strong>error boundary</strong>. Reset the boundary (e.g. with a{' '}
            <code>key</code>) to retry.
          </>,
          <>
            Never create the promise during render — it would be new every render and suspend forever. Create it in an
            event handler, a lazy initialiser, a cache, a loader or a Server Component.
          </>,
          <>
            Wrapping the state update in <code>startTransition</code> keeps the previous UI visible instead of flashing
            the Suspense fallback.
          </>,
          <>
            Creating promises before reading them enables <strong>parallel</strong> loading (render-as-you-fetch) and avoids
            request waterfalls.
          </>,
          <>
            <code>use(Context)</code> is the flexible version of <code>useContext</code> — prefer it when the context is
            only needed in some branches.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
