import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, Icon, Notes, Segmented, Skeleton, Switch } from '../../components/ui'
import { api, isAbortError, users } from '../../lib/fakeApi'

/*
 * Render props: a component owns some BEHAVIOUR (state, events, data) and lets the
 * caller decide the UI by calling a function prop — `render={fn}` or `children={fn}`.
 * "Inversion of control": the component knows *when* to render, the caller knows *what*.
 */

/* -------------------------------------------------------------------------- */
/* 1. <MouseTracker render={...}>                                              */
/* -------------------------------------------------------------------------- */
function MouseTracker({ render, height = 210 }) {
  const [position, setPosition] = useState({ x: 0, y: 0, inside: false })

  function handleMove(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    setPosition({ x: Math.round(event.clientX - rect.left), y: Math.round(event.clientY - rect.top), inside: true })
  }

  return (
    <div
      className="panel"
      style={{ position: 'relative', height, overflow: 'hidden', cursor: 'crosshair', padding: 0, touchAction: 'none' }}
      onPointerMove={handleMove}
      onPointerLeave={() => setPosition((p) => ({ ...p, inside: false }))}
    >
      {/* The tracker has no idea what it is drawing — the caller decides. */}
      {render(position)}
    </div>
  )
}

// Three completely different UIs fed by the same tracking logic.
const RENDERERS = {
  spotlight: ({ x, y, inside }) => (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        background: inside
          ? `radial-gradient(170px circle at ${x}px ${y}px, color-mix(in srgb, var(--violet) 38%, transparent), transparent 70%)`
          : 'none',
      }}
    >
      <span className="small subtle">{inside ? 'The spotlight follows you' : 'Move your pointer in here'}</span>
    </div>
  ),
  crosshair: ({ x, y, inside }) =>
    inside ? (
      <>
        <span style={{ position: 'absolute', left: x, top: 0, bottom: 0, width: 1, background: 'var(--cyan)', opacity: 0.6 }} />
        <span style={{ position: 'absolute', top: y, left: 0, right: 0, height: 1, background: 'var(--cyan)', opacity: 0.6 }} />
        <span className="badge mono" data-tone="cyan" style={{ position: 'absolute', left: x + 10, top: y + 10 }}>
          x: {x} · y: {y}
        </span>
      </>
    ) : (
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }} className="small subtle">
        Coordinates appear on hover
      </div>
    ),
  follower: ({ x, y, inside }) => (
    <span
      aria-hidden
      style={{
        position: 'absolute',
        left: inside ? x : '50%',
        top: inside ? y : '50%',
        transform: 'translate(-50%, -50%)',
        fontSize: 34,
        transition: 'left .25s ease-out, top .25s ease-out',
      }}
    >
      🚀
    </span>
  ),
}

function MouseTrackerDemo() {
  const [mode, setMode] = useState('spotlight')

  return (
    <Demo
      step={1}
      title="<MouseTracker render={…}>"
      description={
        <>
          The component tracks the pointer and calls <code>render(position)</code>. Swap the render function, keep the
          logic.
        </>
      }
      badge={<Badge tone="violet">render prop</Badge>}
    >
      <Segmented
        ariaLabel="Renderer"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'spotlight', label: 'Spotlight' },
          { value: 'crosshair', label: 'Crosshair' },
          { value: 'follower', label: 'Follower' },
        ]}
      />
      <MouseTracker render={RENDERERS[mode]} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. <Toggle>{({ on, toggle }) => …}</Toggle> — children as a function        */
/* -------------------------------------------------------------------------- */
function Toggle({ initial = false, children }) {
  const [on, setOn] = useState(initial)
  const toggle = useCallback(() => setOn((value) => !value), [])
  // `children` is not JSX here — it is a function we call with our state.
  return children({ on, toggle, setOn })
}

function ToggleDemo() {
  return (
    <Demo
      step={2}
      title="Children as a function"
      description={
        <>
          One tiny <code>{'<Toggle>'}</code> powers a switch, a password reveal and a disclosure panel — each with its own
          markup.
        </>
      }
    >
      <Toggle>
        {({ on, setOn }) => (
          <div className="panel row between">
            <Switch checked={on} onChange={setOn} label="Email notifications" />
            <Badge tone={on ? 'green' : 'slate'}>{on ? 'on' : 'off'}</Badge>
          </div>
        )}
      </Toggle>

      <Toggle>
        {({ on, toggle }) => (
          <div className="row-nowrap">
            <input className="input mono" type={on ? 'text' : 'password'} defaultValue="hunter2-react" aria-label="Password" />
            <Button variant="secondary" iconOnly icon={on ? 'eyeOff' : 'eye'} aria-label={on ? 'Hide password' : 'Show password'} onClick={toggle} />
          </div>
        )}
      </Toggle>

      <Toggle initial>
        {({ on, toggle }) => (
          <div className="panel">
            <button
              type="button"
              onClick={toggle}
              aria-expanded={on}
              className="row between"
              style={{ width: '100%', background: 'none', border: 0, padding: 0, cursor: 'pointer', fontWeight: 600 }}
            >
              Why is it called “inversion of control”?
              <Icon name="chevronDown" size={16} style={{ transition: 'transform .3s', transform: on ? 'rotate(180deg)' : 'none' }} />
            </button>
            {on && (
              <p className="small muted fade-in" style={{ marginTop: 8 }}>
                Normally a component decides its own markup. Here the parent hands over a function, so the parent controls the
                output while the child controls the state.
              </p>
            )}
          </div>
        )}
      </Toggle>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. <DataList items filter renderItem renderEmpty>                           */
/* -------------------------------------------------------------------------- */
function DataList({ items, filter, renderItem, renderEmpty }) {
  const visible = filter ? items.filter(filter) : items
  if (visible.length === 0) return renderEmpty ? renderEmpty() : <Empty>Nothing to show.</Empty>
  return (
    <ul className="list">
      {visible.map((item, index) => (
        <li key={item.id}>{renderItem(item, index)}</li>
      ))}
    </ul>
  )
}

const ITEM_RENDERERS = {
  compact: (user) => (
    <div className="list-item row between small">
      <span className="bold">{user.name}</span>
      <span className="subtle tiny">{user.city}</span>
    </div>
  ),
  detailed: (user) => (
    <div className="list-item">
      <span className="avatar" data-tone={user.tone}>
        {user.initials}
      </span>
      <div className="grow">
        <div className="bold truncate">{user.name}</div>
        <div className="tiny subtle truncate">{user.email}</div>
      </div>
      <Badge tone={user.tone}>{user.role.split(' ')[0]}</Badge>
    </div>
  ),
  ranked: (user, index) => (
    <div className="list-item">
      <span className="mono bold gradient-text" style={{ width: 28 }}>
        #{index + 1}
      </span>
      <span className="grow truncate">{user.name}</span>
      <span className="mono tiny subtle">@{user.username}</span>
    </div>
  ),
}

function DataListDemo() {
  const [view, setView] = useState('detailed')
  const [query, setQuery] = useState('')
  const [engineersOnly, setEngineersOnly] = useState(false)

  const q = query.trim().toLowerCase()
  // The filter is also a function prop — the list doesn't know the rules.
  const filter = (user) => user.name.toLowerCase().includes(q) && (!engineersOnly || user.role.includes('Engineer'))

  return (
    <Demo
      step={3}
      title="One list, many renderers"
      description={
        <>
          <code>DataList</code> owns filtering and the empty state; <code>renderItem</code> and <code>renderEmpty</code>{' '}
          decide how things look.
        </>
      }
    >
      <div className="row between">
        <Segmented
          ariaLabel="Item renderer"
          value={view}
          onChange={setView}
          options={[
            { value: 'compact', label: 'Compact' },
            { value: 'detailed', label: 'Detailed' },
            { value: 'ranked', label: 'Ranked' },
          ]}
        />
        <Switch checked={engineersOnly} onChange={setEngineersOnly} label="Engineers" />
      </div>
      <input className="input" placeholder="Filter by name…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter users" />
      <div style={{ maxHeight: 290, overflowY: 'auto' }}>
        <DataList
          items={users}
          filter={filter}
          renderItem={ITEM_RENDERERS[view]}
          renderEmpty={() => <Empty icon="search">Nobody matches “{query}”.</Empty>}
        />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4 + 5. Async data: <Fetcher> render prop built on top of a useAsync hook     */
/* -------------------------------------------------------------------------- */

/** The reusable logic, as a hook. */
function useAsync(asyncFn) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    asyncFn(controller.signal)
      .then((data) => setState({ status: 'success', data, error: null }))
      .catch((error) => {
        if (!isAbortError(error)) setState({ status: 'error', data: null, error })
      })
    return () => controller.abort()
  }, [asyncFn, attempt])

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, status: 'loading', error: null }))
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, loading: state.status === 'loading', reload }
}

/** The same logic exposed as a render prop: a one-line wrapper around the hook. */
function Fetcher({ fetcher, children }) {
  const result = useAsync(fetcher)
  return children(result)
}

// Fetchers live at module level so their identity is stable (they are effect dependencies).
const fetchTeam = (signal) => api.getUsers({ signal, delay: 1000, failRate: 0.35 })
const fetchLatestPosts = (signal) => api.getPosts({ page: 1, limit: 4, signal, delay: 1200 }).then((res) => res.items)

function LoadingRows({ count = 3 }) {
  return (
    <div className="stack-sm">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={44} radius={12} />
      ))}
    </div>
  )
}

function FetcherDemo() {
  return (
    <Demo
      step={4}
      title="<Fetcher> — loading, error, data"
      description="The render function receives { data, loading, error, reload } and renders every state. The API fails 35% of the time — retry until it works."
      badge={<Badge tone="amber">35% failure</Badge>}
    >
      <Fetcher fetcher={fetchTeam}>
        {({ data, loading, error, reload }) => {
          if (loading) return <LoadingRows />
          if (error)
            return (
              <Callout tone="danger" title="Request failed">
                <div className="stack-sm">
                  <span>{error.message}</span>
                  <Button size="sm" variant="secondary" icon="refresh" onClick={reload} style={{ alignSelf: 'flex-start' }}>
                    Retry
                  </Button>
                </div>
              </Callout>
            )
          return (
            <div className="stack fade-in">
              <div className="row" style={{ gap: 0 }}>
                {data.map((user, i) => (
                  <span
                    key={user.id}
                    className="avatar"
                    data-tone={user.tone}
                    title={user.name}
                    style={{ marginLeft: i ? -10 : 0, border: '2px solid var(--bg)' }}
                  >
                    {user.initials}
                  </span>
                ))}
              </div>
              <div className="row between">
                <span className="small muted">{data.length} teammates loaded</span>
                <Button size="sm" variant="ghost" icon="refresh" onClick={reload}>
                  Refetch
                </Button>
              </div>
            </div>
          )
        }}
      </Fetcher>
    </Demo>
  )
}

function LatestPosts() {
  // Same behaviour, no wrapper component, no nesting: just call the hook.
  const { data, loading, error, reload } = useAsync(fetchLatestPosts)

  if (loading) return <LoadingRows count={4} />
  if (error) return <Callout tone="danger">{error.message}</Callout>
  return (
    <ul className="list fade-in">
      {data.map((post) => (
        <li key={post.id} className="list-item small">
          <span className="grow truncate">{post.title}</span>
          <Badge tone={post.tone}>{post.tag}</Badge>
        </li>
      ))}
      <li>
        <Button size="sm" variant="ghost" icon="refresh" onClick={reload}>
          Refetch
        </Button>
      </li>
    </ul>
  )
}

function HookComparisonDemo() {
  return (
    <Demo
      step={5}
      title="Same logic as a custom hook"
      description={
        <>
          <code>Fetcher</code> above is literally <code>children(useAsync(fetcher))</code>. Calling the hook directly avoids
          the extra nesting.
        </>
      }
      badge={<Badge tone="green">useAsync()</Badge>}
    >
      <LatestPosts />
      <pre className="json-view">{`// Render prop
<Fetcher fetcher={fetchPosts}>
  {({ data, loading }) => …}
</Fetcher>

// Custom hook
const { data, loading } = useAsync(fetchPosts)`}</pre>
      <Callout tone="info" title="When are render props still useful?">
        When the parent must control <em>what renders inside</em> a component — list rows, virtualised lists, table cells,
        headless UI libraries.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function RenderPropsExercise() {
  return (
    <DemoGrid>
      <MouseTrackerDemo />
      <ToggleDemo />
      <DataListDemo />
      <FetcherDemo />
      <HookComparisonDemo />
      <Notes
        items={[
          <>
            A <strong>render prop</strong> is a function prop the component calls to decide what to render —{' '}
            <code>{'render={fn}'}</code> or <code>{'children={fn}'}</code>.
          </>,
          <>
            It separates <strong>behaviour</strong> (state, events, data) from <strong>presentation</strong>: the same logic
            can drive completely different UIs.
          </>,
          <>
            <code>children</code> can be any value, including a function: <code>{'<Toggle>{({ on }) => …}</Toggle>'}</code>.
          </>,
          <>
            Render props also pass small <strong>slots</strong> of UI into a component: <code>renderItem</code>,{' '}
            <code>renderEmpty</code>, <code>renderHeader</code>.
          </>,
          <>
            Inline render functions are new each render, which defeats <code>React.memo</code> on the receiving component —
            hoist or memoise them if that matters.
          </>,
          <>
            Deeply nested render props cause the “callback pyramid”. <strong>Custom hooks</strong> replaced most of these
            cases since React 16.8.
          </>,
          <>
            A render-prop component can be a thin wrapper around a hook — ship both and let consumers choose.
          </>,
          <>
            Still common today in libraries: React Router’s <code>{'<NavLink className={fn}>'}</code>, Formik’s{' '}
            <code>{'<Field>'}</code>, react-window rows and headless UI kits.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
