import { Component, Suspense, lazy, useRef, useState, useTransition } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, LogPanel, Notes, Segmented, Skeleton, Spinner, Switch } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { sleep } from '../../lib/fakeApi'

/*
 * The dynamic import() is what makes Vite split ./lazy/SalesChart.jsx into its own chunk.
 * sleep() adds an artificial "slow network" delay so the Suspense fallback is visible —
 * in real life the delay is the time it takes to download the chunk.
 */
const loadSalesChart = (delay) => sleep(delay).then(() => import('./lazy/SalesChart.jsx'))
const loadPhotoGallery = (delay) => sleep(delay).then(() => import('./lazy/PhotoGallery.jsx'))

// ✅ Declared once at module level — a stable component identity.
const SalesChart = lazy(() => loadSalesChart(1200))

/* ------------------------------- skeletons -------------------------------- */
const BAR_HEIGHTS = [40, 55, 48, 70, 62, 80, 74, 88, 82, 95, 90, 100]

function ChartSkeleton() {
  return (
    <div className="stack-sm">
      <Skeleton width="35%" height={12} />
      <Skeleton width="22%" height={22} />
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120 }}>
        {BAR_HEIGHTS.map((h, i) => (
          <Skeleton key={i} height={`${h}%`} style={{ flex: 1 }} radius={6} />
        ))}
      </div>
    </div>
  )
}

function GallerySkeleton() {
  return (
    <div className="stack-sm">
      <Skeleton height={140} radius={16} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', gap: 6 }}>
        {Array.from({ length: 9 }, (_, i) => (
          <Skeleton key={i} height={28} radius={8} />
        ))}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 1. Load on demand                                                          */
/* -------------------------------------------------------------------------- */
function OnDemand() {
  const [show, setShow] = useState(false)
  const [opened, setOpened] = useState(0)

  return (
    <Demo
      step={1}
      title="Load a component on demand"
      description={
        <>
          <code>{"lazy(() => import('./SalesChart.jsx'))"}</code> downloads the chart only when it is first rendered.{' '}
          <code>{'<Suspense fallback>'}</code> shows a placeholder meanwhile.
        </>
      }
      badge={<Badge tone="cyan">~1.2s simulated network</Badge>}
    >
      <Button
        icon={show ? 'eyeOff' : 'eye'}
        onClick={() => {
          setShow((s) => !s)
          if (!show) setOpened((n) => n + 1)
        }}
      >
        {show ? 'Hide' : 'Show'} sales chart
      </Button>
      <div className="panel" style={{ minHeight: 210 }}>
        {show ? (
          <Suspense fallback={<ChartSkeleton />}>
            <SalesChart />
          </Suspense>
        ) : (
          <Empty icon="cube">The chart’s JavaScript has not been requested yet.</Empty>
        )}
      </div>
      {opened > 1 && (
        <Callout tone="success">
          Opened {opened} times — after the first load React.lazy caches the module, so it renders instantly.
        </Callout>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. One boundary vs nested boundaries (+ replay)                            */
/* -------------------------------------------------------------------------- */
// Creating NEW lazy components lets us replay the loading state. Never do this during
// render — here it only happens in a state initializer or an event handler.
function createWidgets() {
  return {
    Chart: lazy(() => loadSalesChart(1000)),
    Gallery: lazy(() => loadPhotoGallery(2400)),
  }
}

const LAYOUTS = [
  { value: 'single', label: 'One boundary', icon: 'cube' },
  { value: 'nested', label: 'Nested boundaries', icon: 'layers' },
]

function NestedBoundaries() {
  const [layout, setLayout] = useState('nested')
  const [widgets, setWidgets] = useState(createWidgets)
  const { Chart, Gallery } = widgets

  function reload(nextLayout = layout) {
    setLayout(nextLayout)
    setWidgets(createWidgets()) // fresh lazy() instances → loading starts over
  }

  const chart = (
    <div className="panel">
      <Chart />
    </div>
  )
  const gallery = (
    <div className="panel">
      <Gallery />
    </div>
  )

  return (
    <Demo
      wide
      step={3}
      title="Where you put Suspense boundaries matters"
      description={
        <>
          A single boundary waits for the <strong>slowest</strong> child (gallery, 2.4s). Nested boundaries let each
          widget reveal itself as soon as <strong>its own</strong> code arrives (chart at 1s).
        </>
      }
    >
      <div className="row between">
        <Segmented options={LAYOUTS} value={layout} onChange={(value) => reload(value)} ariaLabel="Boundary layout" />
        <Button variant="secondary" icon="refresh" onClick={() => reload()}>
          Replay loading
        </Button>
      </div>

      {layout === 'single' ? (
        <Suspense
          fallback={
            <div className="grid-2">
              <div className="panel">
                <ChartSkeleton />
              </div>
              <div className="panel">
                <GallerySkeleton />
              </div>
            </div>
          }
        >
          <div className="grid-2">
            {chart}
            {gallery}
          </div>
        </Suspense>
      ) : (
        <div className="grid-2">
          <Suspense
            fallback={
              <div className="panel">
                <ChartSkeleton />
              </div>
            }
          >
            {chart}
          </Suspense>
          <Suspense
            fallback={
              <div className="panel">
                <GallerySkeleton />
              </div>
            }
          >
            {gallery}
          </Suspense>
        </div>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Preload on hover                                                        */
/* -------------------------------------------------------------------------- */
// lazy() + a shared promise: calling preload() early starts the download, and lazy()
// later reuses the very same promise instead of starting a second request.
function lazyWithPreload(factory) {
  let promise = null
  const load = () => (promise ??= factory())
  return { Component: lazy(load), preload: load }
}

const createPreloadableGallery = () => lazyWithPreload(() => loadPhotoGallery(1500))

function PreloadOnHover() {
  const [gallery, setGallery] = useState(createPreloadableGallery)
  const [show, setShow] = useState(false)
  const [preloadEnabled, setPreloadEnabled] = useState(true)
  const hoverStarted = useRef(0)
  const { logs, log, clear } = useLogs()
  const Gallery = gallery.Component

  function onIntent() {
    if (!preloadEnabled || show || hoverStarted.current) return
    hoverStarted.current = performance.now()
    log('hover/focus → preload() started', 'cyan')
    gallery.preload().then(() => log(`chunk ready after ${Math.round(performance.now() - hoverStarted.current)}ms ✔`, 'green'))
  }

  function reset() {
    setGallery(createPreloadableGallery())
    setShow(false)
    hoverStarted.current = 0
    clear()
  }

  return (
    <Demo
      step={2}
      title="Preload on hover / focus"
      description="Users usually hover a button ~200–500ms before clicking. Start downloading the chunk on intent and the click often feels instant."
    >
      <div className="row between">
        <Switch checked={preloadEnabled} onChange={setPreloadEnabled} label="Preload on intent" />
        <Button variant="ghost" size="sm" icon="refresh" onClick={reset}>
          Reset
        </Button>
      </div>
      <Button
        icon="eye"
        disabled={show}
        onPointerEnter={onIntent}
        onFocus={onIntent}
        onClick={() => {
          log('click → render <Gallery />', 'violet')
          setShow(true)
        }}
      >
        Open photo gallery
      </Button>
      <div className="panel" style={{ minHeight: 120 }}>
        {show ? (
          <Suspense fallback={<GallerySkeleton />}>
            <Gallery />
          </Suspense>
        ) : (
          <Empty icon="eye">Hover the button, wait a second, then click.</Empty>
        )}
      </div>
      <LogPanel logs={logs} onClear={clear} height={100} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. A chunk that fails to load                                              */
/* -------------------------------------------------------------------------- */
class ChunkErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) return this.props.fallback(this.state.error)
    return this.props.children
  }
}

function createFlakyWidget(shouldFail) {
  return lazy(async () => {
    await sleep(900)
    if (shouldFail) {
      // This is the exact error browsers throw when a deploy removed the old chunk or the network dropped.
      throw new TypeError('Failed to fetch dynamically imported module: /assets/SalesChart-3f9a1c.js')
    }
    return import('./lazy/SalesChart.jsx')
  })
}

function FailedChunk() {
  const [failNetwork, setFailNetwork] = useState(true)
  const [show, setShow] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [Widget, setWidget] = useState(() => createFlakyWidget(true))

  function load() {
    setWidget(() => createFlakyWidget(failNetwork))
    setAttempt((a) => a + 1)
    setShow(true)
  }

  return (
    <Demo
      step={4}
      title="Handle a failed chunk"
      description={
        <>
          A rejected <code>import()</code> is thrown during render, so an <strong>error boundary</strong> must wrap the{' '}
          <code>Suspense</code>. To retry you need a <strong>new</strong> <code>lazy()</code> — it caches the rejection.
        </>
      }
      badge={<Badge tone="slate">attempts: {attempt}</Badge>}
    >
      <div className="row between">
        <Switch checked={failNetwork} onChange={setFailNetwork} label="Simulate network failure" />
        <Button icon="play" onClick={load}>
          {show ? 'Retry' : 'Load widget'}
        </Button>
      </div>
      <div className="panel" style={{ minHeight: 200 }}>
        {show ? (
          // key={attempt} remounts the boundary, clearing its error state for the retry.
          <ChunkErrorBoundary
            key={attempt}
            fallback={(error) => (
              <div className="stack-sm">
                <Callout tone="danger" title="Chunk failed to load">
                  <span className="mono tiny">{error.message}</span>
                </Callout>
                <Button variant="secondary" icon="refresh" onClick={load}>
                  Retry {failNetwork ? '(still failing — turn the switch off)' : ''}
                </Button>
              </div>
            )}
          >
            <Suspense
              fallback={
                <div className="row-nowrap small subtle" style={{ gap: 10 }}>
                  <Spinner size={16} /> Downloading chunk…
                </div>
              }
            >
              <Widget />
            </Suspense>
          </ChunkErrorBoundary>
        ) : (
          <Empty icon="alert">Load the widget with the failure switch on, then off.</Empty>
        )}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Switching lazy tabs without flashing the fallback                       */
/* -------------------------------------------------------------------------- */
const TAB_OPTIONS = [
  { value: 'chart', label: 'Chart', icon: 'zap' },
  { value: 'gallery', label: 'Gallery', icon: 'eye' },
]

function TransitionTabs() {
  const [tab, setTab] = useState('chart')
  const [withTransition, setWithTransition] = useState(true)
  const [widgets, setWidgets] = useState(createWidgets)
  const [isPending, startTabTransition] = useTransition()
  const { Chart, Gallery } = widgets

  function select(next) {
    // A transition tells React: keep showing the current tab until the next one is ready,
    // instead of replacing already-visible content with a fallback.
    if (withTransition) startTabTransition(() => setTab(next))
    else setTab(next)
  }

  return (
    <Demo
      step={5}
      title="Lazy tabs + startTransition"
      description="Without a transition, switching to a not-yet-loaded tab swaps the visible content for a skeleton. With one, the old tab stays (dimmed) until the new code arrives."
      badge={isPending ? <Badge tone="amber" icon="clock">isPending</Badge> : null}
    >
      <div className="row between">
        <Switch checked={withTransition} onChange={setWithTransition} label="startTransition" />
        <Button variant="ghost" size="sm" icon="refresh" onClick={() => setWidgets(createWidgets())}>
          Reset chunks
        </Button>
      </div>
      <Segmented options={TAB_OPTIONS} value={tab} onChange={select} ariaLabel="Widget" />
      <div className="panel" style={{ minHeight: 200, opacity: isPending ? 0.5 : 1, transition: 'opacity 0.2s' }}>
        <Suspense fallback={tab === 'chart' ? <ChartSkeleton /> : <GallerySkeleton />}>
          {tab === 'chart' ? <Chart /> : <Gallery />}
        </Suspense>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function LazyAndSuspenseExercise() {
  return (
    <DemoGrid>
      <OnDemand />
      <PreloadOnHover />
      <NestedBoundaries />
      <FailedChunk />
      <TransitionTabs />
      <Notes
        items={[
          <>
            <code>{"lazy(() => import('./X'))"}</code> code-splits a component into its own chunk. The module must have a{' '}
            <strong>default export</strong> (or map it: <code>{'.then(m => ({ default: m.X }))'}</code>).
          </>,
          <>
            Declare lazy components at <strong>module level</strong>. Calling <code>lazy()</code> inside a component creates
            a new type every render — state resets and it suspends again.
          </>,
          <>
            <code>{'<Suspense fallback>'}</code> shows the fallback while <strong>any</strong> child suspends; the{' '}
            <strong>nearest</strong> boundary wins. Nest boundaries so independent parts reveal independently.
          </>,
          <>
            A failed <code>import()</code> throws during render → wrap with an <strong>error boundary</strong>.{' '}
            <code>lazy()</code> caches the rejection, so retrying needs a fresh <code>lazy()</code> (or a page reload).
          </>,
          <>
            <strong>Preload</strong> on hover, focus or idle by calling the same <code>import()</code> early — the module
            system and the shared promise dedupe the request.
          </>,
          <>
            Wrap navigation in <code>startTransition</code> so already-visible content is not replaced by a fallback.
          </>,
          <>
            Biggest win: <strong>route-level</strong> splitting. This very app lazy-loads every exercise via{' '}
            <code>import.meta.glob</code>.
          </>,
          <>
            Suspense works with <code>lazy</code>, <code>use(promise)</code> and Suspense-enabled data libraries — not with
            data fetched in <code>useEffect</code>.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
