import { useEffect, useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, LogPanel, Notes, Segmented, Skeleton, Stat, Switch } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { api, fakeRequest, isAbortError, users } from '../../lib/fakeApi'

/* -------------------------------------------------------------------------- */
/* 1. Every request is a state machine: idle → loading → success|empty|error   */
/* -------------------------------------------------------------------------- */
const SERVER_MODES = [
  { value: 'healthy', label: 'Healthy' },
  { value: 'flaky', label: 'Flaky 50%' },
  { value: 'down', label: 'Down' },
  { value: 'empty', label: 'Empty' },
]
const FAIL_RATES = { healthy: 0, flaky: 0.5, down: 1 }
const STATUS_TONES = { idle: 'slate', loading: 'cyan', success: 'green', empty: 'amber', error: 'rose' }

function requestUsers(mode, signal) {
  if (mode === 'empty') return fakeRequest([], { signal, delay: 800 })
  return api.getUsers({ signal, delay: 900, failRate: FAIL_RATES[mode] })
}

function SkeletonRows({ count = 3 }) {
  return (
    <div className="stack-sm">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="list-item">
          <Skeleton width={36} height={36} radius={12} />
          <div className="grow stack-sm">
            <Skeleton width="50%" height={12} />
            <Skeleton width="30%" height={10} />
          </div>
        </div>
      ))}
    </div>
  )
}

function StatesDemo() {
  const [mode, setMode] = useState('flaky')
  // One object instead of three booleans → impossible states (loading AND error) can’t happen.
  const [state, setState] = useState({ status: 'idle', data: [], error: null })
  const [attempts, setAttempts] = useState(0)
  const controllerRef = useRef(null)

  // Fetching caused by a USER ACTION belongs in the event handler, not in an effect.
  async function load() {
    controllerRef.current?.abort() // cancel any request that is still in flight
    const controller = new AbortController()
    controllerRef.current = controller

    setAttempts((n) => n + 1)
    setState((prev) => ({ ...prev, status: 'loading', error: null }))
    try {
      const data = await requestUsers(mode, controller.signal)
      setState({ status: data.length ? 'success' : 'empty', data, error: null })
    } catch (error) {
      if (isAbortError(error)) return // superseded by a newer request — not a real error
      setState({ status: 'error', data: [], error })
    }
  }

  // Abort on unmount.
  useEffect(() => () => controllerRef.current?.abort(), [])

  return (
    <Demo
      step={1}
      title="Loading · error · empty · success"
      description="Choose how the fake server behaves, then fetch. Each status renders its own UI — and errors always offer a way out."
      badge={<Badge tone={STATUS_TONES[state.status]}>{state.status}</Badge>}
    >
      <Segmented ariaLabel="Server behaviour" value={mode} onChange={setMode} options={SERVER_MODES} />
      <div className="row between">
        <Button icon="refresh" loading={state.status === 'loading'} onClick={load}>
          Fetch users
        </Button>
        <span className="tiny subtle mono">attempts: {attempts}</span>
      </div>

      {state.status === 'idle' && <Empty icon="play">Press “Fetch users” to send the first request.</Empty>}
      {state.status === 'loading' && <SkeletonRows />}
      {state.status === 'error' && (
        <Callout tone="danger" title="Request failed">
          <div className="stack-sm">
            <span>{state.error.message}</span>
            <Button size="sm" variant="secondary" icon="refresh" onClick={load} style={{ alignSelf: 'flex-start' }}>
              Retry
            </Button>
          </div>
        </Callout>
      )}
      {state.status === 'empty' && <Empty icon="users">The API answered with an empty list — show a helpful empty state.</Empty>}
      {state.status === 'success' && (
        <ul className="list fade-in">
          {state.data.slice(0, 3).map((user) => (
            <li key={user.id} className="list-item">
              <span className="avatar" data-tone={user.tone}>
                {user.initials}
              </span>
              <div className="grow">
                <div className="bold truncate">{user.name}</div>
                <div className="tiny subtle">{user.role}</div>
              </div>
            </li>
          ))}
          {state.data.length > 3 && <li className="tiny subtle">+ {state.data.length - 3} more</li>}
        </ul>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Race conditions                                                          */
/* -------------------------------------------------------------------------- */
function RaceConditionDemo() {
  const [selectedId, setSelectedId] = useState(1)
  const [protect, setProtect] = useState(false)
  const [shown, setShown] = useState(null)
  const latestIdRef = useRef(selectedId)
  const { logs, log, clear } = useLogs()

  // Fetching caused by RENDERING ("show user #id") belongs in an effect.
  useEffect(() => {
    latestIdRef.current = selectedId
    let ignore = false
    const controller = new AbortController()

    api
      // Random latency (300–1600ms): a later request can easily finish first.
      .getUser(selectedId, { signal: protect ? controller.signal : undefined })
      .then((user) => {
        if (protect && ignore) return // belt and braces: never apply a stale response
        const stale = user.id !== latestIdRef.current
        setShown({ ...user, stale })
        log(
          stale ? `← #${user.id} arrived LATE (${user.fetchedIn}ms) and overwrote the UI!` : `← #${user.id} arrived (${user.fetchedIn}ms)`,
          stale ? 'rose' : 'green',
        )
      })
      .catch((error) => {
        if (isAbortError(error)) log(`✕ #${selectedId} aborted by cleanup`, 'amber')
      })

    return () => {
      ignore = true
      if (protect) controller.abort()
    }
  }, [selectedId, protect, log])

  function select(id) {
    log(`→ GET /users/${id}`, 'cyan')
    setSelectedId(id)
  }

  const status = !shown ? 'loading' : shown.stale ? 'stale' : shown.id === selectedId ? 'in sync' : 'loading'

  return (
    <Demo
      step={2}
      title="Race conditions"
      description="Click several users quickly. Without protection, whichever response arrives LAST wins — not the last click."
      badge={<Badge tone={status === 'stale' ? 'rose' : status === 'in sync' ? 'green' : 'cyan'}>{status}</Badge>}
    >
      <div className="row between">
        <Switch checked={protect} onChange={setProtect} label="AbortController + ignore flag" />
      </div>
      <div className="row">
        {users.map((user) => (
          <button key={user.id} type="button" className="chip" aria-pressed={selectedId === user.id} onClick={() => select(user.id)}>
            #{user.id}
          </button>
        ))}
      </div>
      <div className="grid-2">
        <Stat label="You selected" value={`#${selectedId}`} tone="violet" />
        <Stat label="Screen shows" value={shown ? `#${shown.id} ${shown.name.split(' ')[0]}` : '…'} tone={status === 'stale' ? 'rose' : 'green'} />
      </div>
      <LogPanel logs={logs} onClear={clear} height={140} emptyText="Click users quickly to start a race…" />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Cache + stale-while-revalidate                                           */
/* -------------------------------------------------------------------------- */
function CacheDemo() {
  const cacheRef = useRef(new Map()) // id → { user, at }
  const controllerRef = useRef(null)
  const latestRef = useRef(null)
  const [view, setView] = useState({ id: null, user: null, status: 'idle', cachedAt: null })
  const [stats, setStats] = useState({ hits: 0, misses: 0, size: 0 })

  async function select(id) {
    latestRef.current = id
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    const cached = cacheRef.current.get(id)
    if (cached) {
      // 1) STALE: show the cached copy instantly…
      setView({ id, user: cached.user, status: 'revalidating', cachedAt: cached.at })
      setStats((s) => ({ ...s, hits: s.hits + 1 }))
    } else {
      setView({ id, user: null, status: 'loading', cachedAt: null })
      setStats((s) => ({ ...s, misses: s.misses + 1 }))
    }

    try {
      // 2) …WHILE REVALIDATING in the background.
      const user = await api.getUser(id, { signal: controller.signal, delay: 1300 })
      const at = new Date().toLocaleTimeString()
      cacheRef.current.set(id, { user, at })
      setStats((s) => ({ ...s, size: cacheRef.current.size }))
      if (latestRef.current === id) setView({ id, user, status: 'fresh', cachedAt: at })
    } catch (error) {
      if (!isAbortError(error)) setView((v) => ({ ...v, status: 'error' }))
    }
  }

  function clearCache() {
    cacheRef.current.clear()
    setStats({ hits: 0, misses: 0, size: 0 })
  }

  const tone = { idle: 'slate', loading: 'cyan', revalidating: 'amber', fresh: 'green', error: 'rose' }[view.status]

  return (
    <Demo
      step={3}
      title="Cache · stale-while-revalidate"
      description="First visit: spinner. Second visit: cached data appears instantly and quietly refreshes in the background — the idea behind SWR and TanStack Query."
      badge={<Badge tone={tone}>{view.status}</Badge>}
    >
      <div className="row">
        {users.slice(0, 4).map((user) => (
          <button key={user.id} type="button" className="chip" aria-pressed={view.id === user.id} onClick={() => select(user.id)}>
            {user.name.split(' ')[0]}
          </button>
        ))}
        <Button variant="ghost" size="sm" icon="trash" onClick={clearCache}>
          Clear cache
        </Button>
      </div>

      <div className="panel" style={{ minHeight: 86 }}>
        {view.status === 'idle' && <span className="small subtle">Pick someone, then pick them again.</span>}
        {view.status === 'loading' && <SkeletonRows count={1} />}
        {view.user && view.status !== 'loading' && (
          <div className="row-nowrap fade-in" style={{ opacity: view.status === 'revalidating' ? 0.75 : 1, transition: 'opacity .3s' }}>
            <span className="avatar" data-tone={view.user.tone}>
              {view.user.initials}
            </span>
            <div className="grow">
              <div className="bold">{view.user.name}</div>
              <div className="tiny subtle">
                {view.status === 'revalidating' ? `cached at ${view.cachedAt} · refreshing…` : `fresh · fetched at ${view.cachedAt}`}
              </div>
            </div>
            {view.status === 'revalidating' && <span className="spinner" />}
          </div>
        )}
      </div>

      <div className="grid-3">
        <Stat label="Cache hits" value={stats.hits} tone="green" />
        <Stat label="Misses" value={stats.misses} tone="amber" />
        <Stat label="Entries" value={stats.size} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Sequential vs parallel requests                                          */
/* -------------------------------------------------------------------------- */
const REQUESTS = [
  { label: 'GET /users/1', run: () => api.getUser(1, { delay: 700 }) },
  { label: 'GET /users/1/posts', run: () => api.getPostsByUser(1, { delay: 900 }) },
  { label: 'GET /products', run: () => api.searchProducts('', { delay: 600 }) },
]
const SCALE_MS = 2400

function Waterfall({ title, result, gradient }) {
  return (
    <div className="panel stack-sm">
      <div className="row between">
        <span className="panel-title" style={{ margin: 0 }}>
          {title}
        </span>
        <span className="mono small bold">{result ? `${Math.round(result.total)} ms` : '—'}</span>
      </div>
      {REQUESTS.map((req, i) => {
        const row = result?.rows[i]
        return (
          <div key={req.label} style={{ display: 'grid', gridTemplateColumns: '128px 1fr', alignItems: 'center', gap: 10 }}>
            <span className="mono tiny subtle truncate">{req.label}</span>
            <div style={{ position: 'relative', height: 10, borderRadius: 999, background: 'rgba(127,127,170,.15)' }}>
              {row && (
                <div
                  className="fade-in"
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${(row.start / SCALE_MS) * 100}%`,
                    width: `${((row.end - row.start) / SCALE_MS) * 100}%`,
                    borderRadius: 999,
                    background: gradient,
                  }}
                />
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ParallelDemo() {
  const [results, setResults] = useState({ sequential: null, parallel: null })
  const [running, setRunning] = useState(null)

  async function run(mode) {
    setRunning(mode)
    const t0 = performance.now()
    const timed = async (req) => {
      const start = performance.now() - t0
      await req.run()
      return { start, end: performance.now() - t0 }
    }

    let rows
    if (mode === 'sequential') {
      // Each await blocks the next request → a waterfall. Total ≈ sum of all durations.
      rows = []
      for (const req of REQUESTS) rows.push(await timed(req))
    } else {
      // All requests start together. Total ≈ the slowest one.
      rows = await Promise.all(REQUESTS.map(timed))
    }

    setResults((prev) => ({ ...prev, [mode]: { rows, total: performance.now() - t0 } }))
    setRunning(null)
  }

  const { sequential, parallel } = results
  const speedup = sequential && parallel ? (sequential.total / parallel.total).toFixed(1) : null

  return (
    <Demo
      step={4}
      title="Sequential vs Promise.all"
      description={
        <>
          Independent requests should not wait for each other. Accidental <code>await</code> chains are the most common cause
          of slow pages.
        </>
      }
      badge={speedup && <Badge tone="green">{speedup}× faster</Badge>}
    >
      <div className="row">
        <Button variant="secondary" loading={running === 'sequential'} disabled={running !== null} onClick={() => run('sequential')}>
          Run sequentially
        </Button>
        <Button loading={running === 'parallel'} disabled={running !== null} onClick={() => run('parallel')}>
          Run with Promise.all
        </Button>
      </div>
      <Waterfall title="await one by one" result={sequential} gradient="linear-gradient(90deg, var(--amber), var(--rose))" />
      <Waterfall title="Promise.all" result={parallel} gradient="linear-gradient(90deg, var(--green), var(--cyan))" />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Polling with cleanup                                                     */
/* -------------------------------------------------------------------------- */
function PollingDemo() {
  const [live, setLive] = useState(false)
  const [samples, setSamples] = useState([])
  const { logs, log, clear } = useLogs()

  useEffect(() => {
    if (!live) return
    const controller = new AbortController()

    async function poll() {
      // Don’t waste requests while the tab is in the background.
      if (document.hidden) return log('tab hidden → poll skipped', 'amber')
      try {
        const value = await fakeRequest(Math.round(140 + Math.random() * 90), { delay: 350, signal: controller.signal })
        setSamples((prev) => [...prev.slice(-23), value])
        log(`poll → ${value} active users`, 'cyan')
      } catch (error) {
        if (!isAbortError(error)) log(error.message, 'rose')
      }
    }

    log('▶ interval created — polling every 2s', 'green')
    poll()
    const id = setInterval(poll, 2000)

    // Without this cleanup the interval would keep running after unmount (or after switching off).
    return () => {
      clearInterval(id)
      controller.abort()
      log('■ cleanup — interval cleared, in-flight request aborted', 'rose')
    }
  }, [live, log])

  const latest = samples.at(-1)

  return (
    <Demo
      step={5}
      title="Polling with cleanup"
      description="An effect starts an interval; its cleanup clears the interval and aborts the in-flight request. It also pauses while the tab is hidden."
      badge={<Badge tone={live ? 'green' : 'slate'}>{live ? 'live' : 'paused'}</Badge>}
    >
      <div className="row between">
        <Switch checked={live} onChange={setLive} label="Live updates" />
        <span className="big-number" style={{ fontSize: 36 }}>
          {latest ?? '—'}
        </span>
      </div>
      <div className="panel" style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 96 }}>
        {samples.length === 0 && <span className="small subtle" style={{ alignSelf: 'center', margin: '0 auto' }}>No samples yet</span>}
        {samples.map((value, i) => (
          <span
            key={i}
            style={{
              flex: 1,
              height: `${Math.max(8, ((value - 120) / 120) * 100)}%`,
              borderRadius: 4,
              background: 'var(--accent-gradient)',
              opacity: 0.45 + (i / samples.length) * 0.55,
              transition: 'height .3s',
            }}
          />
        ))}
      </div>
      <LogPanel logs={logs} onClear={clear} height={120} emptyText="Switch on live updates…" />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function DataFetchingExercise() {
  return (
    <DemoGrid>
      <StatesDemo />
      <RaceConditionDemo />
      <CacheDemo />
      <ParallelDemo />
      <PollingDemo />
      <Notes
        items={[
          <>
            Model a request as a <strong>status</strong> (<code>idle | loading | success | empty | error</code>) in one state
            object — separate booleans allow impossible combinations.
          </>,
          <>
            Fetches caused by a <strong>user action</strong> go in event handlers; fetches caused by <strong>rendering</strong>{' '}
            (“show user #id”) go in an effect keyed on that input.
          </>,
          <>
            Effects that fetch must clean up: <code>AbortController</code> cancels the request and an <code>ignore</code>{' '}
            flag drops late responses — otherwise <strong>race conditions</strong> show stale data.
          </>,
          <>
            An <code>AbortError</code> is not a failure — swallow it instead of showing an error message.
          </>,
          <>
            Run independent requests in parallel with <code>Promise.all</code> (or <code>Promise.allSettled</code> when partial
            failure is acceptable). Avoid accidental waterfalls.
          </>,
          <>
            <strong>Stale-while-revalidate</strong>: show cached data instantly, refresh in the background, key the cache by
            request parameters.
          </>,
          <>
            Polling and subscriptions must be torn down in the effect cleanup (<code>clearInterval</code>, abort) and should
            pause when the tab is hidden.
          </>,
          <>
            In production reach for <strong>TanStack Query</strong> (or SWR / RTK Query / router loaders): caching, dedupe,
            retries, refetch-on-focus, pagination and mutations for free. React 19’s <code>use(promise)</code> + Suspense is the
            built-in primitive underneath such libraries.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
