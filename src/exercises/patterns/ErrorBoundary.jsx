import { Component, useCallback, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Icon, LogPanel, Notes } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { fakeRequest, users } from '../../lib/fakeApi'

/* -------------------------------------------------------------------------- */
/* The boundary — still a class component, because only classes have          */
/* getDerivedStateFromError / componentDidCatch.                               */
/* -------------------------------------------------------------------------- */
function keysChanged(prev = [], next = []) {
  return prev.length !== next.length || prev.some((key, i) => !Object.is(key, next[i]))
}

class ErrorBoundary extends Component {
  state = { error: null }

  // Render phase: switch to the fallback UI. Must be pure — no side effects here.
  static getDerivedStateFromError(error) {
    return { error }
  }

  // Commit phase: the place for side effects such as logging to Sentry/Datadog.
  componentDidCatch(error, info) {
    this.props.onError?.(error, info)
  }

  // Automatically recover when one of the resetKeys changes (e.g. a new userId).
  // `prevState.error !== null` skips the very update in which the error was caught —
  // otherwise a key change that *causes* the crash would immediately reset it again.
  componentDidUpdate(prevProps, prevState) {
    if (prevState.error !== null && this.state.error !== null && keysChanged(prevProps.resetKeys, this.props.resetKeys)) {
      this.reset()
    }
  }

  reset = () => {
    this.props.onReset?.()
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (error === null) return this.props.children

    const { fallback, FallbackComponent } = this.props
    if (FallbackComponent) return <FallbackComponent error={error} resetErrorBoundary={this.reset} />
    if (typeof fallback === 'function') return fallback({ error, reset: this.reset })
    if (fallback !== undefined) return fallback
    return <DefaultFallback error={error} resetErrorBoundary={this.reset} />
  }
}

function DefaultFallback({ error, resetErrorBoundary }) {
  return (
    <Callout tone="danger" title="Something went wrong">
      <div className="stack-sm" style={{ alignItems: 'flex-start' }}>
        <span className="mono tiny">{error.message}</span>
        <Button size="sm" variant="danger" icon="refresh" onClick={resetErrorBoundary}>
          Try again
        </Button>
      </div>
    </Callout>
  )
}

function firstFrame(componentStack = '') {
  return componentStack.trim().split('\n')[0]?.trim().replace(/\s*\(.*\)$/, '') ?? ''
}

/* -------------------------------------------------------------------------- */
/* 1. Catching a render error                                                  */
/* -------------------------------------------------------------------------- */
function BuggyCounter() {
  const [count, setCount] = useState(0)
  if (count === 3) throw new Error('💥 BuggyCounter crashed when count reached 3')
  return (
    <div className="panel row between">
      <div>
        <div className="big-number">{count}</div>
        <div className="tiny subtle">crashes at 3</div>
      </div>
      <Button icon="plus" onClick={() => setCount((c) => c + 1)}>
        Increment
      </Button>
    </div>
  )
}

function BasicBoundaryDemo() {
  const { logs, log, clear } = useLogs()

  return (
    <Demo
      step={1}
      title="Catch a render error"
      description={
        <>
          <code>getDerivedStateFromError</code> swaps in the fallback, <code>componentDidCatch</code> logs the error and
          component stack. “Try again” resets the boundary and re-mounts the children with fresh state.
        </>
      }
    >
      <ErrorBoundary
        FallbackComponent={DefaultFallback}
        onError={(error, info) => {
          log(`componentDidCatch → ${error.message}`, 'rose')
          log(`component stack → ${firstFrame(info.componentStack)}`, 'amber')
        }}
        onReset={() => log('↺ boundary reset — children re-mounted', 'green')}
      >
        <BuggyCounter />
      </ErrorBoundary>
      <LogPanel logs={logs} onClear={clear} height={120} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Granular vs top-level boundaries                                         */
/* -------------------------------------------------------------------------- */
const WIDGETS = [
  { name: 'Weather', icon: 'sun', value: '28°C · Pune' },
  { name: 'Markets', icon: 'zap', value: 'NIFTY ▲ 1.2%' },
  { name: 'Inbox', icon: 'mail', value: '3 unread messages' },
]

function Widget({ name, icon, value }) {
  const [broken, setBroken] = useState(false)
  if (broken) throw new Error(`${name} widget crashed`)
  return (
    <div className="list-item">
      <Icon name={icon} size={18} className="text-violet" />
      <div className="grow">
        <div className="small bold">{name}</div>
        <div className="tiny subtle">{value}</div>
      </div>
      <Button size="sm" variant="danger" onClick={() => setBroken(true)}>
        Break
      </Button>
    </div>
  )
}

function WidgetFallback({ error, resetErrorBoundary }) {
  return (
    <div
      className="list-item"
      role="alert"
      style={{ borderColor: 'color-mix(in srgb, var(--rose) 45%, transparent)', background: 'color-mix(in srgb, var(--rose) 8%, transparent)' }}
    >
      <Icon name="alert" size={18} className="text-rose" />
      <span className="grow small">{error.message}</span>
      <Button size="sm" variant="secondary" icon="refresh" onClick={resetErrorBoundary}>
        Retry
      </Button>
    </div>
  )
}

function GranularityDemo() {
  return (
    <Demo
      wide
      step={2}
      title="Where you place boundaries matters"
      description="Break any widget. On the left one boundary wraps the whole dashboard; on the right each widget has its own, so a crash stays contained."
    >
      <div className="grid-2">
        <div className="stack-sm">
          <div className="row between">
            <strong className="small">One top-level boundary</strong>
            <Badge tone="rose">all-or-nothing</Badge>
          </div>
          <ErrorBoundary
            fallback={({ error, reset }) => (
              <Callout tone="danger" title="The whole dashboard is gone">
                <div className="stack-sm" style={{ alignItems: 'flex-start' }}>
                  <span>
                    “{error.message}” took every sibling down with it.
                  </span>
                  <Button size="sm" variant="danger" icon="refresh" onClick={reset}>
                    Reload dashboard
                  </Button>
                </div>
              </Callout>
            )}
          >
            <div className="stack-sm">
              {WIDGETS.map((widget) => (
                <Widget key={widget.name} {...widget} />
              ))}
            </div>
          </ErrorBoundary>
        </div>

        <div className="stack-sm">
          <div className="row between">
            <strong className="small">A boundary per widget</strong>
            <Badge tone="green">isolated</Badge>
          </div>
          <div className="stack-sm">
            {WIDGETS.map((widget) => (
              <ErrorBoundary key={widget.name} FallbackComponent={WidgetFallback}>
                <Widget {...widget} />
              </ErrorBoundary>
            ))}
          </div>
        </div>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Auto-recovery with resetKeys                                             */
/* -------------------------------------------------------------------------- */
const CORRUPTED_ID = 4

function UserCard({ userId }) {
  const user = users.find((u) => u.id === userId)
  if (user.id === CORRUPTED_ID) throw new Error(`Profile #${userId} has corrupted data`)
  return (
    <div className="list-item fade-in">
      <span className="avatar" data-tone={user.tone}>
        {user.initials}
      </span>
      <div>
        <div className="bold">{user.name}</div>
        <div className="tiny subtle">
          {user.role} · {user.city}
        </div>
      </div>
    </div>
  )
}

function ResetKeysDemo() {
  const [userId, setUserId] = useState(1)
  const { logs, log, clear } = useLogs()

  return (
    <Demo
      step={3}
      title="Auto-recover with resetKeys"
      description={
        <>
          The boundary receives <code>{'resetKeys={[userId]}'}</code>. Pick the ⚠ user to crash it, then pick anyone else —
          it recovers without a “retry” click.
        </>
      }
    >
      <div className="row">
        {users.slice(0, 5).map((u) => (
          <button key={u.id} type="button" className="chip" aria-pressed={u.id === userId} onClick={() => setUserId(u.id)}>
            {u.name.split(' ')[0]}
            {u.id === CORRUPTED_ID && ' ⚠'}
          </button>
        ))}
      </div>
      <ErrorBoundary
        resetKeys={[userId]}
        onError={(error) => log(`caught → ${error.message}`, 'rose')}
        onReset={() => log('resetKeys changed → boundary reset itself', 'green')}
        fallback={
          <Callout tone="danger" title="Could not render this profile">
            Select another user — <code>userId</code> is a reset key.
          </Callout>
        }
      >
        <UserCard userId={userId} />
      </ErrorBoundary>
      <LogPanel logs={logs} onClear={clear} height={100} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. What boundaries do NOT catch                                             */
/* -------------------------------------------------------------------------- */

/** Re-throws an error during render so the nearest boundary can catch it. */
function useAsyncError() {
  const [, setState] = useState(null)
  return useCallback((error) => {
    setState(() => {
      throw error // updater functions run during render → the boundary sees it
    })
  }, [])
}

function UncaughtPanel({ log }) {
  const throwToBoundary = useAsyncError()

  function throwInHandler() {
    log('onClick threw → boundary did NOT catch it (see DevTools console)', 'rose')
    throw new Error('Error thrown inside an event handler')
  }

  function throwInTimeout() {
    log('setTimeout will throw in 300 ms → NOT caught (see console)', 'amber')
    setTimeout(() => {
      throw new Error('Error thrown inside setTimeout')
    }, 300)
  }

  async function failAndRethrow() {
    log('fetching… the request will fail and be re-thrown into render', 'cyan')
    try {
      await fakeRequest(null, { delay: 800, failRate: 1, errorMessage: 'Request failed (500)' })
    } catch (error) {
      throwToBoundary(error) // ✅ now the boundary can show a fallback
    }
  }

  return (
    <div className="stack-sm">
      <div className="grid-2">
        <Button variant="secondary" icon="alert" onClick={throwInHandler}>
          Throw in onClick
        </Button>
        <Button variant="secondary" icon="clock" onClick={throwInTimeout}>
          Throw in setTimeout
        </Button>
      </div>
      <Button variant="danger" icon="refresh" onClick={failAndRethrow}>
        Failed fetch → rethrow into render
      </Button>
    </div>
  )
}

function UncaughtDemo() {
  const { logs, log, clear } = useLogs()

  return (
    <Demo
      step={4}
      title="What boundaries don’t catch"
      description={
        <>
          Boundaries only catch errors thrown while <strong>rendering</strong>, in lifecycle methods and in effects. Event
          handlers, timers and promises run outside of render.
        </>
      }
    >
      <ErrorBoundary
        onError={(error) => log(`✅ boundary caught: ${error.message}`, 'green')}
        fallback={({ error, reset }) => (
          <Callout tone="danger" title="Caught by the boundary">
            <div className="stack-sm" style={{ alignItems: 'flex-start' }}>
              <span className="mono tiny">{error.message}</span>
              <Button size="sm" variant="danger" icon="refresh" onClick={reset}>
                Reset
              </Button>
            </div>
          </Callout>
        )}
      >
        <UncaughtPanel log={log} />
      </ErrorBoundary>
      <LogPanel logs={logs} onClear={clear} height={120} />
      <Callout tone="info">
        For handlers use <code>try/catch</code> and put the error in state. For async work, re-throw it inside a state
        updater — that is how libraries surface async errors to boundaries.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function ErrorBoundaryExercise() {
  return (
    <DemoGrid>
      <BasicBoundaryDemo />
      <ResetKeysDemo />
      <GranularityDemo />
      <UncaughtDemo />
      <Notes
        items={[
          <>
            Error boundaries must be <strong>class components</strong> implementing{' '}
            <code>static getDerivedStateFromError</code> and/or <code>componentDidCatch</code> — there is no hook
            equivalent (libraries like <code>react-error-boundary</code> wrap one for you).
          </>,
          <>
            <code>getDerivedStateFromError</code> runs during render to switch to the fallback;{' '}
            <code>componentDidCatch(error, info)</code> runs at commit time for logging (<code>info.componentStack</code>).
          </>,
          <>
            They catch errors in <strong>rendering, lifecycle methods and effects</strong> of the tree below them — not in
            the boundary itself.
          </>,
          <>
            They do <strong>not</strong> catch errors in event handlers, <code>setTimeout</code>, promises or SSR. Use{' '}
            <code>try/catch</code>, or re-throw via <code>{'setState(() => { throw error })'}</code>.
          </>,
          <>
            Without any boundary, an uncaught render error <strong>unmounts the whole app</strong> in React 18+.
          </>,
          <>
            Place boundaries <strong>granularly</strong> (per route, widget or panel) so one failure doesn’t take down
            unrelated UI.
          </>,
          <>
            Offer recovery: a reset callback re-mounts the children with fresh state; <code>resetKeys</code> reset
            automatically when inputs change.
          </>,
          <>
            Boundaries also catch errors thrown by <code>use(promise)</code> rejections and lazy-loading failures inside{' '}
            <code>Suspense</code>.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
