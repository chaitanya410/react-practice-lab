import { useEffect, useRef, useState } from 'react'
import { Badge, Button, Demo, DemoGrid, Notes, RenderBadge, Stat } from '../../components/ui'
import { useRenderCount } from '../../hooks/useRenderCount'
import { formatDuration } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. Accessing DOM nodes                                                      */
/* -------------------------------------------------------------------------- */
function DomRefDemo() {
  const inputRef = useRef(null)

  return (
    <Demo
      step={1}
      title="Reach into the DOM"
      description={
        <>
          Attach <code>ref={'{inputRef}'}</code> to a JSX element and React sets <code>inputRef.current</code> to the
          real DOM node after it mounts.
        </>
      }
    >
      <input ref={inputRef} className="input" defaultValue="Refs give you the actual <input> element" aria-label="Demo input" />
      <div className="row">
        <Button icon="target" onClick={() => inputRef.current.focus()}>
          Focus
        </Button>
        <Button variant="secondary" onClick={() => inputRef.current.select()}>
          Select all
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            inputRef.current.value = ''
            inputRef.current.focus()
          }}
        >
          Clear
        </Button>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Ref vs state                                                             */
/* -------------------------------------------------------------------------- */
function RefVsState() {
  const [stateCount, setStateCount] = useState(0)
  const refCount = useRef(0)
  const renders = useRenderCount()
  const [, forceRender] = useState(0)

  return (
    <Demo
      step={2}
      title="useRef vs useState"
      description="Changing state re-renders the component. Changing ref.current does not — the value persists silently until the next render reveals it."
      badge={<RenderBadge count={renders} />}
    >
      <div className="grid-2">
        <Stat label="state count" value={stateCount} tone="cyan" />
        {/* oxlint-disable-next-line react/refs -- reading during render on purpose, to show the stale value */}
        <Stat label="ref.current (as last rendered)" value={refCount.current} tone="violet" />
      </div>
      <div className="grid-2">
        <Button variant="secondary" icon="plus" onClick={() => setStateCount((c) => c + 1)}>
          State +1
        </Button>
        <Button
          variant="secondary"
          icon="plus"
          onClick={() => {
            refCount.current += 1
            console.log('ref is now', refCount.current) // updated immediately, but UI is stale
          }}
        >
          Ref +1
        </Button>
      </div>
      <Button variant="ghost" icon="refresh" onClick={() => forceRender((n) => n + 1)}>
        Force a re-render to reveal the ref
      </Button>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Stopwatch — store the interval id in a ref                               */
/* -------------------------------------------------------------------------- */
function Stopwatch() {
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [laps, setLaps] = useState([])
  const intervalRef = useRef(null) // the timer id is not UI → it belongs in a ref
  const startTimeRef = useRef(0)

  function start() {
    if (intervalRef.current) return
    startTimeRef.current = Date.now() - elapsed
    intervalRef.current = setInterval(() => setElapsed(Date.now() - startTimeRef.current), 31)
    setRunning(true)
  }

  function stop() {
    clearInterval(intervalRef.current)
    intervalRef.current = null
    setRunning(false)
  }

  function reset() {
    stop()
    setElapsed(0)
    setLaps([])
  }

  // Clear the interval if the component unmounts while running.
  useEffect(() => () => clearInterval(intervalRef.current), [])

  return (
    <Demo
      step={3}
      title="Stopwatch"
      description="An interval id is needed by several handlers but never displayed — the textbook use-case for a ref."
      badge={<Badge tone={running ? 'green' : 'slate'}>{running ? 'running' : 'idle'}</Badge>}
    >
      <div className="panel" style={{ textAlign: 'center' }}>
        <div className="big-number mono" style={{ fontSize: 48 }}>
          {formatDuration(elapsed)}
        </div>
      </div>
      <div className="row center">
        {running ? (
          <Button variant="danger" icon="pause" onClick={stop}>
            Stop
          </Button>
        ) : (
          <Button icon="play" onClick={start}>
            {elapsed ? 'Resume' : 'Start'}
          </Button>
        )}
        <Button variant="secondary" icon="clock" disabled={!running} onClick={() => setLaps((l) => [elapsed, ...l])}>
          Lap
        </Button>
        <Button variant="ghost" icon="refresh" onClick={reset}>
          Reset
        </Button>
      </div>
      {laps.length > 0 && (
        <ol className="list" style={{ maxHeight: 132, overflowY: 'auto' }}>
          {laps.map((lap, i) => (
            <li key={laps.length - i} className="list-item row between mono small">
              <span className="subtle">Lap {laps.length - i}</span>
              <span>{formatDuration(lap)}</span>
            </li>
          ))}
        </ol>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Previous value                                                           */
/* -------------------------------------------------------------------------- */
// The classic interview answer. (The React docs also show a state-based variant that is
// Compiler-friendly: keep `prev` in state and update it during render when value changes.)
function usePrevious(value) {
  const ref = useRef(undefined)
  useEffect(() => {
    ref.current = value // runs AFTER render, so during render ref still holds the old value
  }, [value])
  // oxlint-disable-next-line react/refs -- the point of usePrevious
  return ref.current
}

function PreviousValue() {
  const [temperature, setTemperature] = useState(24)
  const previous = usePrevious(temperature)
  const trend = previous === undefined || previous === temperature ? 'steady' : temperature > previous ? 'rising' : 'falling'

  return (
    <Demo
      step={4}
      title="usePrevious()"
      description="Because effects run after rendering, a ref updated in an effect still holds the previous render’s value while rendering."
      badge={<Badge tone={trend === 'rising' ? 'rose' : trend === 'falling' ? 'cyan' : 'slate'}>{trend}</Badge>}
    >
      <input
        type="range"
        className="range"
        min={-10}
        max={45}
        value={temperature}
        onChange={(e) => setTemperature(Number(e.target.value))}
        aria-label="Temperature"
      />
      <div className="grid-2">
        <Stat label="current" value={`${temperature}°C`} tone="violet" />
        <Stat label="previous" value={previous === undefined ? '—' : `${previous}°C`} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Many refs — ref callbacks + a Map                                        */
/* -------------------------------------------------------------------------- */
const CITIES = ['Mumbai', 'Pune', 'Delhi', 'Bengaluru', 'Chennai', 'Kolkata', 'Hyderabad', 'Jaipur', 'Kochi', 'Goa', 'Indore', 'Nagpur']

function ScrollToItem() {
  const itemsRef = useRef(new Map())
  const [selected, setSelected] = useState(null)

  function scrollTo(city) {
    setSelected(city)
    itemsRef.current.get(city)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }

  return (
    <Demo
      step={5}
      title="A list of refs"
      description={
        <>
          You can’t call <code>useRef</code> in a loop. Instead, pass a <strong>ref callback</strong> and store each node
          in a <code>Map</code> keyed by id.
        </>
      }
    >
      <div className="row">
        {['Mumbai', 'Bengaluru', 'Kochi', 'Nagpur'].map((city) => (
          <Button key={city} variant="secondary" size="sm" onClick={() => scrollTo(city)}>
            {city}
          </Button>
        ))}
      </div>
      <div className="row-nowrap panel" style={{ overflowX: 'auto', gap: 12, scrollbarWidth: 'thin' }}>
        {CITIES.map((city, i) => (
          <div
            key={city}
            // React 19: a ref callback may return a cleanup function.
            ref={(node) => {
              itemsRef.current.set(city, node)
              return () => itemsRef.current.delete(city)
            }}
            className={`list-item ${selected === city ? 'selected' : ''}`}
            style={{ flex: 'none', width: 130, flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}
          >
            <span className="tiny subtle mono">#{String(i + 1).padStart(2, '0')}</span>
            <strong>{city}</strong>
          </div>
        ))}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseRefExercise() {
  return (
    <DemoGrid>
      <DomRefDemo />
      <RefVsState />
      <Stopwatch />
      <PreviousValue />
      <ScrollToItem />
      <Notes
        items={[
          <>
            <code>useRef(initial)</code> returns a plain object <code>{'{ current }'}</code> that stays the{' '}
            <strong>same object</strong> for the component’s whole lifetime.
          </>,
          <>
            Mutating <code>ref.current</code> does <strong>not</strong> trigger a re-render. Use state for anything the UI
            displays.
          </>,
          <>
            Typical uses: DOM nodes (focus, scroll, measure), timer/interval ids, previous values, latest callbacks, and
            third-party widget instances.
          </>,
          <>
            Avoid reading or writing <code>ref.current</code> during render (except lazy init) — do it in event handlers or
            effects.
          </>,
          <>
            DOM refs are <code>null</code> until React commits the element; they are set before{' '}
            <code>useLayoutEffect</code>/<code>useEffect</code> run.
          </>,
          <>
            In React 19, <code>ref</code> is a normal prop for function components — <code>forwardRef</code> is no longer
            required.
          </>,
          <>
            For dynamic lists, use a <strong>ref callback</strong> that stores nodes in a <code>Map</code>; ref callbacks can
            return a cleanup in React 19.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
