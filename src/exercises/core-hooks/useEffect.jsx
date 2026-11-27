import { StrictMode, memo, useEffect, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, LogPanel, Notes, Segmented, Skeleton, Stat, Switch } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { api, isAbortError, users } from '../../lib/fakeApi'

/* -------------------------------------------------------------------------- */
/* 1. The dependency array — none vs [] vs [dep]                               */
/* -------------------------------------------------------------------------- */

// Why memo()? The effects below write into the PARENT's log state. Without memo, every
// log would re-render this child → the "no deps" effect runs again → logs again → an
// infinite loop. (A great illustration of why effects without deps are risky!)
const EffectProbe = memo(function EffectProbe({ log }) {
  const [count, setCount] = useState(0)
  const [other, setOther] = useState(0)

  // No dependency array → runs after EVERY render of this component.
  useEffect(() => {
    log('useEffect(fn) → ran after a render', 'amber')
  })

  // `log` is stable (useCallback inside useLogs), so this behaves exactly like [] → mount only.
  useEffect(() => {
    log('useEffect(fn, []) → ran once, after mount', 'green')
    return () => log('useEffect(fn, []) cleanup → unmounting', 'rose')
  }, [log])

  // Runs on mount and whenever `count` changes — `other` is ignored.
  useEffect(() => {
    log(`useEffect(fn, [count]) → count is ${count}`, 'cyan')
  }, [count, log])

  return (
    <div className="grid-2">
      <div className="panel stack-sm">
        <span className="stat-label">count · a dependency</span>
        <div className="row between">
          <span className="big-number" style={{ fontSize: 38 }}>
            {count}
          </span>
          <Button size="sm" icon="plus" onClick={() => setCount((c) => c + 1)}>
            count
          </Button>
        </div>
      </div>
      <div className="panel stack-sm">
        <span className="stat-label">other · not a dependency</span>
        <div className="row between">
          <span className="big-number" style={{ fontSize: 38 }}>
            {other}
          </span>
          <Button size="sm" variant="secondary" icon="plus" onClick={() => setOther((o) => o + 1)}>
            other
          </Button>
        </div>
      </div>
    </div>
  )
})

function DependencyDemo() {
  const { logs, log, clear } = useLogs()
  const [mounted, setMounted] = useState(true)

  return (
    <Demo
      step={1}
      title="The dependency array"
      description={
        <>
          <code>useEffect(fn)</code> runs after every render, <code>{'useEffect(fn, [])'}</code> once after mount, and{' '}
          <code>{'useEffect(fn, [count])'}</code> only when <code>count</code> changes. Bump each counter and watch the log.
        </>
      }
      wide
    >
      {mounted ? <EffectProbe log={log} /> : <Empty icon="eyeOff">The component is unmounted — its cleanup has run.</Empty>}
      <Switch checked={mounted} onChange={setMounted} label="Component mounted" />
      <LogPanel logs={logs} onClear={clear} height={180} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Cleanup — event listeners & timers                                       */
/* -------------------------------------------------------------------------- */
function CleanupDemo() {
  const { logs, log, clear } = useLogs()
  const [tracking, setTracking] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [clockOn, setClockOn] = useState(true)
  const [now, setNow] = useState(() => new Date())

  // Subscribe to a browser event. The cleanup MUST remove exactly the same listener.
  useEffect(() => {
    if (!tracking) return
    function onPointerMove(event) {
      setPosition({ x: event.clientX, y: event.clientY })
    }
    window.addEventListener('pointermove', onPointerMove)
    log('addEventListener("pointermove")', 'green')
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      log('cleanup → removeEventListener("pointermove")', 'rose')
    }
  }, [tracking, log])

  // Start a timer. Without clearInterval, every toggle would stack another interval.
  useEffect(() => {
    if (!clockOn) return
    const id = setInterval(() => setNow(new Date()), 1000)
    log(`setInterval started (id ${id})`, 'green')
    return () => {
      clearInterval(id)
      log(`cleanup → clearInterval(${id})`, 'rose')
    }
  }, [clockOn, log])

  return (
    <Demo
      step={2}
      title="Cleanup: listeners & timers"
      description="Every subscription needs an unsubscribe. React runs the cleanup before re-running the effect and when the component unmounts."
      badge={<Badge tone={tracking || clockOn ? 'green' : 'slate'}>{Number(tracking) + Number(clockOn)} active</Badge>}
    >
      <div className="grid-2">
        <Stat label="pointer (window)" value={tracking ? `${position.x}, ${position.y}` : 'off'} tone="violet" />
        <Stat label="clock (setInterval)" value={now.toLocaleTimeString()} tone={clockOn ? 'cyan' : undefined} />
      </div>
      <div className="row between">
        <Switch checked={tracking} onChange={setTracking} label="Track pointer" />
        <Switch checked={clockOn} onChange={setClockOn} label="Run clock" />
      </div>
      <LogPanel logs={logs} onClear={clear} height={140} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Data fetching & race conditions                                          */
/* -------------------------------------------------------------------------- */
const MODES = [
  { value: 'naive', label: 'Naive', icon: 'alert' },
  { value: 'abort', label: 'AbortController', icon: 'checkCircle' },
]

function UserFetcher() {
  const { logs, log, clear } = useLogs()
  const [userId, setUserId] = useState(1)
  const [mode, setMode] = useState('abort')
  const [result, setResult] = useState({ status: 'loading', user: null, error: null })

  // Mark "loading" in the event handler that causes the fetch — not synchronously in the effect.
  function select(id) {
    setUserId(id)
    setResult((r) => ({ ...r, status: 'loading' }))
  }

  function rapidFire() {
    // Simulates a user clicking three users quickly. Responses have random latency…
    ;[3, 6, 2].forEach((id, i) => setTimeout(() => select(id), i * 120))
  }

  useEffect(() => {
    const controller = new AbortController()
    // In "naive" mode we never hand the signal to the request, so nothing gets cancelled.
    const signal = mode === 'abort' ? controller.signal : undefined
    log(`→ GET /users/${userId}`, 'cyan')

    api
      .getUser(userId, { signal })
      .then((user) => {
        log(`← user #${user.id} arrived after ${user.fetchedIn}ms`, 'green')
        setResult({ status: 'success', user, error: null })
      })
      .catch((error) => {
        if (isAbortError(error)) return log(`✕ aborted the request for #${userId}`, 'amber')
        setResult({ status: 'error', user: null, error: error.message })
      })

    // Cleanup runs before the next fetch starts → the previous request is cancelled.
    return () => controller.abort()
  }, [userId, mode, log])

  const { status, user, error } = result
  const isStale = status === 'success' && user.id !== userId

  return (
    <Demo
      step={3}
      title="Fetching without race conditions"
      description={
        <>
          Each request takes a random 0.3–1.6s. In <strong>Naive</strong> mode a slow, older response can land last and
          overwrite the newer one. Aborting in the cleanup fixes it.
        </>
      }
      badge={<Badge tone={mode === 'abort' ? 'green' : 'rose'}>{mode === 'abort' ? 'safe' : 'racy'}</Badge>}
      wide
    >
      <div className="row between">
        <Segmented
          options={MODES}
          value={mode}
          onChange={(m) => {
            setMode(m)
            setResult((r) => ({ ...r, status: 'loading' }))
          }}
          ariaLabel="Fetching mode"
        />
        <Button variant="secondary" icon="zap" onClick={rapidFire}>
          Rapid-fire 3 clicks
        </Button>
      </div>

      <div className="row">
        {users.map((u) => (
          <button key={u.id} type="button" className="chip" aria-pressed={u.id === userId} onClick={() => select(u.id)}>
            #{u.id} {u.name.split(' ')[0]}
          </button>
        ))}
      </div>

      <div className="grid-2">
        <div className="panel">
          {status === 'error' ? (
            <Callout tone="danger" title="Request failed">
              {error}
            </Callout>
          ) : user ? (
            <div className="row-nowrap" style={{ gap: 14, opacity: status === 'loading' ? 0.45 : 1, transition: 'opacity .2s' }}>
              <span className="avatar" style={{ '--tone': `var(--${user.tone})`, width: 52, height: 52, fontSize: 16 }}>
                {user.initials}
              </span>
              <div className="grow">
                <div className="bold">{user.name}</div>
                <div className="small muted">
                  {user.role} · {user.city}
                </div>
                <div className="tiny subtle mono">
                  user #{user.id} · fetched in {user.fetchedIn}ms
                </div>
              </div>
            </div>
          ) : (
            <div className="stack-sm">
              <Skeleton width="60%" height={16} />
              <Skeleton width="85%" height={12} />
              <Skeleton width="40%" height={12} />
            </div>
          )}
        </div>
        <div className="stack-sm">
          <Stat label="selected user" value={`#${userId}`} tone="violet" />
          {isStale ? (
            <Callout tone="danger" title="Race condition!">
              Showing user #{user.id}, but you selected #{userId}. A stale response won.
            </Callout>
          ) : (
            <Callout tone={status === 'loading' ? 'info' : 'success'}>
              {status === 'loading' ? 'Loading the latest selection…' : 'UI matches the latest selection.'}
            </Callout>
          )}
        </div>
      </div>
      <LogPanel logs={logs} onClear={clear} height={150} title="network" />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. StrictMode — mount → unmount → mount (development only)                  */
/* -------------------------------------------------------------------------- */
const ROOMS = ['general', 'random', 'react-india']

function ChatRoom({ roomId, label, log }) {
  useEffect(() => {
    // Imagine this opens a WebSocket connection.
    log(`[${label}] connect → #${roomId}`, 'green')
    return () => log(`[${label}] disconnect ← #${roomId}`, 'rose')
  }, [roomId, label, log])

  return (
    <div className="list-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
      <Badge tone={label === 'strict' ? 'amber' : 'slate'}>{label === 'strict' ? '<StrictMode>' : 'normal'}</Badge>
      <span className="small">
        Connected to <strong>#{roomId}</strong>
      </span>
    </div>
  )
}

function StrictModeDemo() {
  const { logs, log, clear } = useLogs()
  const [mounted, setMounted] = useState(false)
  const [roomId, setRoomId] = useState(ROOMS[0])

  return (
    <Demo
      step={4}
      title="Why does my effect run twice?"
      description={
        <>
          In development, <code>{'<StrictMode>'}</code> mounts every component, unmounts it, and mounts it again — to prove
          your cleanup is correct. Production builds run effects once.
        </>
      }
    >
      <div className="row between">
        <Switch checked={mounted} onChange={setMounted} label="Mount both rooms" />
        <select className="select" style={{ width: 170 }} value={roomId} onChange={(e) => setRoomId(e.target.value)} aria-label="Room">
          {ROOMS.map((room) => (
            <option key={room} value={room}>
              #{room}
            </option>
          ))}
        </select>
      </div>
      {mounted ? (
        <div className="grid-2">
          <ChatRoom roomId={roomId} label="normal" log={log} />
          <StrictMode>
            <ChatRoom roomId={roomId} label="strict" log={log} />
          </StrictMode>
        </div>
      ) : (
        <Empty icon="wifiOff">Switch on to mount a normal and a strict-mode chat room.</Empty>
      )}
      <Callout tone="info">Changing the room disconnects from the old one before connecting to the new one — that is the cleanup at work.</Callout>
      <LogPanel logs={logs} onClear={clear} height={150} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Synchronising a browser API — document.title                             */
/* -------------------------------------------------------------------------- */
function DocumentTitleDemo() {
  const [enabled, setEnabled] = useState(false)
  const [unread, setUnread] = useState(3)
  const title = unread > 0 ? `(${unread}) Inbox · React Exercise` : 'Inbox zero ✓ · React Exercise'

  useEffect(() => {
    if (!enabled) return
    const previous = document.title
    document.title = title
    // Restore the original title when disabled, unmounted, or before the next update.
    return () => {
      document.title = previous
    }
  }, [enabled, title])

  return (
    <Demo
      step={5}
      title="Sync with document.title"
      description="The browser tab title lives outside React. An effect keeps it in sync with state — and the cleanup puts the old title back."
      badge={<Badge tone={enabled ? 'green' : 'slate'}>{enabled ? 'syncing' : 'off'}</Badge>}
    >
      <div className="panel row-nowrap" style={{ gap: 10, borderRadius: '12px 12px 4px 4px' }}>
        <img src="/favicon.svg" alt="" width={16} height={16} />
        <span className="small truncate grow">{enabled ? title : 'useEffect · React Exercise'}</span>
        <span className="subtle">✕</span>
      </div>
      <div className="row between">
        <Switch checked={enabled} onChange={setEnabled} label="Sync the real browser tab" />
        <div className="row">
          <Button size="sm" variant="secondary" icon="mail" onClick={() => setUnread((n) => n + 1)}>
            New mail
          </Button>
          <Button size="sm" variant="ghost" icon="check" disabled={unread === 0} onClick={() => setUnread(0)}>
            Read all
          </Button>
        </div>
      </div>
      <p className="tiny subtle">Switch to the “Source code” tab — the effect is cleaned up and the title is restored.</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseEffectExercise() {
  return (
    <DemoGrid>
      <DependencyDemo />
      <CleanupDemo />
      <DocumentTitleDemo />
      <UserFetcher />
      <StrictModeDemo />
      <Notes
        items={[
          <>
            Effects <strong>synchronise</strong> a component with an external system — network, timers, subscriptions,
            browser APIs — and run <strong>after</strong> React commits and the browser paints.
          </>,
          <>
            No array → after every render. <code>[]</code> → after mount (cleanup on unmount). <code>[a, b]</code> → whenever a
            dependency changes, compared with <code>Object.is</code>.
          </>,
          <>
            The <strong>cleanup</strong> runs before the effect re-runs and on unmount. Pair every{' '}
            <code>addEventListener</code>, <code>setInterval</code> or subscription with its undo.
          </>,
          <>
            Prevent <strong>race conditions</strong> by aborting with <code>AbortController</code> or setting an{' '}
            <code>ignore</code> flag in the cleanup so stale responses are dropped.
          </>,
          <>
            <code>{'<StrictMode>'}</code> double-runs effects in development only. If that breaks your app, the bug is a
            missing cleanup — don’t remove StrictMode.
          </>,
          <>
            You might not need an effect: <strong>derive</strong> values during render and handle user actions in{' '}
            <strong>event handlers</strong>, not in effects that watch state.
          </>,
          <>
            Objects and functions created during render are new every time — as dependencies they re-trigger the effect.
            Move them inside the effect or memoise them.
          </>,
          <>
            For real apps, fetch with a data library (TanStack Query, SWR) or a router loader / <code>use()</code> + Suspense
            — they handle caching, dedupe and races for you.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
