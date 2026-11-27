import { useEffect, useEffectEvent, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, LogPanel, Notes, Stat } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'

/* -------------------------------------------------------------------------- */
/* A fake chat connection (an "external system")                               */
/* -------------------------------------------------------------------------- */
function createConnection() {
  let timeoutId = null
  let onConnected = null
  return {
    on(event, callback) {
      if (event === 'connected') onConnected = callback
    },
    connect() {
      timeoutId = setTimeout(() => onConnected?.(), 500)
    },
    disconnect() {
      clearTimeout(timeoutId)
    },
  }
}

/* -------------------------------------------------------------------------- */
/* 1. Chat room — reactive vs non-reactive logic                               */
/* -------------------------------------------------------------------------- */
function ChatRoomWithDeps({ roomId, notifyStyle, log }) {
  useEffect(() => {
    const connection = createConnection()
    connection.on('connected', () => log(`✅ Connected to #${roomId} · toast style “${notifyStyle}”`, 'green'))
    log(`🔌 Connecting to #${roomId}…`, 'cyan')
    connection.connect()
    return () => {
      connection.disconnect()
      log(`❌ Disconnected from #${roomId}`, 'rose')
    }
    // notifyStyle is read inside the effect, so it must be a dependency…
    // …which means changing a purely cosmetic setting tears down the connection. 😬
  }, [roomId, notifyStyle, log])

  return null
}

function ChatRoomWithEffectEvent({ roomId, notifyStyle, log }) {
  // Non-reactive: always sees the latest notifyStyle, but never re-triggers the effect.
  const onConnected = useEffectEvent((connectedRoom) => {
    log(`✅ Connected to #${connectedRoom} · toast style “${notifyStyle}”`, 'green')
  })

  useEffect(() => {
    const connection = createConnection()
    connection.on('connected', () => onConnected(roomId))
    log(`🔌 Connecting to #${roomId}…`, 'cyan')
    connection.connect()
    return () => {
      connection.disconnect()
      log(`❌ Disconnected from #${roomId}`, 'rose')
    }
  }, [roomId, log]) // ✅ only the room is reactive — Effect Events are never dependencies

  return null
}

const ROOMS = ['general', 'travel', 'music']
const STYLES = ['glass', 'minimal', 'loud']

function ChatRoomDemo() {
  const [roomId, setRoomId] = useState('general')
  const [notifyStyle, setNotifyStyle] = useState('glass')
  const withDeps = useLogs()
  const withEvent = useLogs()

  const countConnects = (logs) => logs.filter((entry) => entry.message.startsWith('🔌')).length

  return (
    <Demo
      wide
      step={1}
      title="Chat room: don’t reconnect for a cosmetic setting"
      description={
        <>
          Changing the <strong>room</strong> should reconnect. Changing the <strong>notification style</strong> should not
          — it is only read when the “connected” event fires. Change each select and compare the logs.
        </>
      }
    >
      <div className="grid-2">
        <Field label="Room (reactive)">
          {(id) => (
            <select id={id} className="select" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
              {ROOMS.map((room) => (
                <option key={room} value={room}>
                  #{room}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Notification style (non-reactive)">
          {(id) => (
            <select id={id} className="select" value={notifyStyle} onChange={(e) => setNotifyStyle(e.target.value)}>
              {STYLES.map((style) => (
                <option key={style}>{style}</option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <div className="grid-2">
        <div className="stack-sm">
          <div className="row between">
            <strong className="small mono">deps: [roomId, notifyStyle]</strong>
            <Badge tone="rose">{countConnects(withDeps.logs)} connects</Badge>
          </div>
          <LogPanel logs={withDeps.logs} onClear={withDeps.clear} height={170} title="with dependency" />
        </div>
        <div className="stack-sm">
          <div className="row between">
            <strong className="small mono">useEffectEvent(onConnected)</strong>
            <Badge tone="green">{countConnects(withEvent.logs)} connects</Badge>
          </div>
          <LogPanel logs={withEvent.logs} onClear={withEvent.clear} height={170} title="with useEffectEvent" />
        </div>
      </div>

      <ChatRoomWithDeps roomId={roomId} notifyStyle={notifyStyle} log={withDeps.log} />
      <ChatRoomWithEffectEvent roomId={roomId} notifyStyle={notifyStyle} log={withEvent.log} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Intervals — stale closure vs reset vs Effect Event                       */
/* -------------------------------------------------------------------------- */
function StaleCounter({ step, log }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    log('[stale] interval started', 'amber')
    const id = setInterval(() => setCount((c) => c + step), 1000) // `step` frozen at its first value
    return () => clearInterval(id)
    // oxlint-disable-next-line react/exhaustive-deps -- deliberately missing deps to show a stale closure
  }, [])
  return <Stat label="[] deps · stale" value={count} tone="rose" />
}

function ResettingCounter({ step, log }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    log(`[deps] interval (re)started with step ${step}`, 'cyan')
    const id = setInterval(() => setCount((c) => c + step), 1000)
    return () => clearInterval(id)
  }, [step, log]) // correct, but every step change restarts the 1s countdown
  return <Stat label="[step] deps · resets" value={count} tone="amber" />
}

function EffectEventCounter({ step, log }) {
  const [count, setCount] = useState(0)
  const onTick = useEffectEvent(() => setCount((c) => c + step)) // always the latest step
  useEffect(() => {
    log('[event] interval started once', 'green')
    const id = setInterval(() => onTick(), 1000)
    return () => clearInterval(id)
  }, [log])
  return <Stat label="useEffectEvent" value={count} tone="green" />
}

function IntervalDemo() {
  const [step, setStep] = useState(1)
  const { logs, log, clear } = useLogs()

  return (
    <Demo
      step={2}
      title="Intervals that read fresh state"
      description="Three counters add the step every second. Change it: the stale one ignores it, the deps one restarts its timer, the Effect Event one simply uses the new value."
      badge={<Badge tone="violet">step = {step}</Badge>}
    >
      <div className="row-nowrap">
        <Button variant="secondary" iconOnly icon="minus" aria-label="Decrease step" onClick={() => setStep((s) => Math.max(1, s - 1))} />
        <input
          type="range"
          className="range"
          min={1}
          max={10}
          value={step}
          onChange={(e) => setStep(Number(e.target.value))}
          aria-label="Step"
        />
        <Button variant="secondary" iconOnly icon="plus" aria-label="Increase step" onClick={() => setStep((s) => Math.min(10, s + 1))} />
      </div>
      <div className="grid-3">
        <StaleCounter step={step} log={log} />
        <ResettingCounter step={step} log={log} />
        <EffectEventCounter step={step} log={log} />
      </div>
      <Callout tone="info">Drag the slider continuously: the middle counter stalls because its interval keeps restarting.</Callout>
      <LogPanel logs={logs} onClear={clear} height={120} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Analytics — log a visit with the latest cart count                       */
/* -------------------------------------------------------------------------- */
const PAGES = ['/home', '/products', '/checkout']

function AnalyticsDemo() {
  const [page, setPage] = useState('/home')
  const [cartItems, setCartItems] = useState(0)
  const { logs, log, clear } = useLogs()

  // Pass reactive values as arguments: it documents that `url` is what triggers the event.
  const onVisit = useEffectEvent((url) => {
    log(`📊 logVisit(“${url}”) · cart items: ${cartItems}`, 'violet')
  })

  useEffect(() => {
    onVisit(page)
  }, [page]) // re-run per page visit — NOT when the cart changes

  return (
    <Demo
      step={3}
      title="Analytics: one log per page visit"
      description="A visit should be logged when the page changes, including the current cart size — but adding to the cart is not a new visit."
      badge={<Badge tone="cyan">cart: {cartItems}</Badge>}
    >
      <div className="row">
        {PAGES.map((p) => (
          <button key={p} type="button" className="chip mono" aria-pressed={p === page} onClick={() => setPage(p)}>
            {p}
          </button>
        ))}
      </div>
      <div className="row">
        <Button variant="secondary" size="sm" icon="plus" onClick={() => setCartItems((n) => n + 1)}>
          Add to cart
        </Button>
        <Button variant="ghost" size="sm" icon="refresh" onClick={() => setCartItems(0)}>
          Empty cart
        </Button>
      </div>
      <LogPanel logs={logs} onClear={clear} height={140} title="analytics" />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. A global listener attached once                                          */
/* -------------------------------------------------------------------------- */
function VisibilityDemo() {
  const [name, setName] = useState('Aarav')
  const { logs, log, clear } = useLogs()

  const onBecameVisible = useEffectEvent(() => {
    log(`👋 Welcome back, ${name.trim() || 'stranger'}!`, 'green')
  })

  useEffect(() => {
    log('🎧 visibilitychange listener attached', 'cyan')
    function handleVisibility() {
      if (document.visibilityState === 'visible') onBecameVisible()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      log('🧹 listener removed', 'amber')
    }
  }, [log])

  return (
    <Demo
      step={4}
      title="Global listener, latest values"
      description="The listener is attached once, yet the greeting always uses the name you typed last. Switch browser tabs and come back — or simulate it."
    >
      <div className="row-nowrap">
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
        <Button
          variant="secondary"
          icon="eye"
          onClick={() => document.dispatchEvent(new Event('visibilitychange'))}
        >
          Simulate
        </Button>
      </div>
      <LogPanel logs={logs} onClear={clear} height={140} />
      <Callout tone="info">
        Before <code>useEffectEvent</code> this needed the “latest ref” pattern: store the callback in a ref and update it
        after every render.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseEffectEventExercise() {
  return (
    <DemoGrid>
      <ChatRoomDemo />
      <IntervalDemo />
      <AnalyticsDemo />
      <VisibilityDemo />
      <Notes
        items={[
          <>
            <code>useEffectEvent(fn)</code> splits effect code into <strong>reactive</strong> logic (re-syncs when deps
            change) and <strong>non-reactive</strong> logic (reads the latest props/state).
          </>,
          <>
            The returned function always sees the <strong>latest</strong> values, so it fixes stale closures in intervals,
            listeners and subscriptions.
          </>,
          <>
            Only call Effect Events from <strong>inside effects</strong> (or callbacks those effects set up). Never call
            them during render or pass them to other components.
          </>,
          <>
            Effect Events are <strong>not dependencies</strong> — leave them out of the dependency array.
          </>,
          <>
            It is not a way to silence the linter: if the effect <em>should</em> re-run when a value changes, keep it as a
            dependency.
          </>,
          <>
            Pass reactive values as <strong>arguments</strong> (<code>onVisit(url)</code>) to make clear which value
            triggered the event.
          </>,
          <>
            It replaces the older “latest ref” workaround (<code>callbackRef.current = callback</code> in an effect).
          </>,
          <>
            Stable since <strong>React 19.2</strong>; earlier it was <code>experimental_useEffectEvent</code>.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
