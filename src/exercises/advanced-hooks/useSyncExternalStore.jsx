import { useState, useSyncExternalStore } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Icon, Notes, RenderBadge, Segmented, Stat } from '../../components/ui'
import { useRenderCount } from '../../hooks/useRenderCount'
import { products } from '../../lib/fakeApi'
import { formatPrice } from '../../lib/utils'

/*
 * useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)
 *
 *  subscribe(callback)  → start listening, call `callback` on every change, return an unsubscribe fn
 *  getSnapshot()        → return the current value; must return the SAME value if nothing changed
 *  getServerSnapshot()  → value used during server rendering / hydration
 */

/* -------------------------------------------------------------------------- */
/* 1. Browser API as a store: navigator.onLine                                 */
/* -------------------------------------------------------------------------- */

// Defined OUTSIDE the component → a stable function, so React never re-subscribes.
function subscribeToNetwork(callback) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

function useOnlineStatus() {
  return useSyncExternalStore(
    subscribeToNetwork,
    () => navigator.onLine, // client snapshot
    () => true, // server snapshot — assume online during SSR
  )
}

function NetworkBanner() {
  const online = useOnlineStatus()
  return (
    <div className="panel row-nowrap" data-tone={online ? 'green' : 'rose'}>
      <span className="section-icon" style={{ width: 40, height: 40 }}>
        <Icon name={online ? 'wifi' : 'wifiOff'} size={19} />
      </span>
      <span className="grow">
        <strong>{online ? 'You are online' : 'You are offline'}</strong>
        <span className="tiny subtle" style={{ display: 'block' }}>
          {online ? 'Changes sync automatically.' : 'Changes will sync when the connection returns.'}
        </span>
      </span>
    </div>
  )
}

function SaveDraftButton() {
  // A completely separate component reading the same store — always consistent.
  const online = useOnlineStatus()
  return (
    <Button icon={online ? 'check' : 'wifiOff'} variant={online ? 'primary' : 'secondary'} disabled={!online}>
      {online ? 'Save draft' : 'Reconnecting…'}
    </Button>
  )
}

function OnlineStatusDemo() {
  const online = useOnlineStatus()
  return (
    <Demo
      step={1}
      title="Subscribing to a browser API"
      description={
        <>
          <code>navigator.onLine</code> lives outside React. Wrap it once in a hook and any component can read it — no
          useState + useEffect sync code required.
        </>
      }
      badge={<Badge tone={online ? 'green' : 'rose'}>{online ? 'online' : 'offline'}</Badge>}
    >
      <NetworkBanner />
      <SaveDraftButton />
      <Callout tone="info">
        Open DevTools → Network → switch throttling to <strong>Offline</strong>. Both components update at the same moment.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Snapshot granularity: width vs breakpoint                                */
/* -------------------------------------------------------------------------- */
function subscribeToResize(callback) {
  window.addEventListener('resize', callback)
  return () => window.removeEventListener('resize', callback)
}

function getBreakpoint(width) {
  if (width < 640) return 'sm'
  if (width < 1024) return 'md'
  if (width < 1440) return 'lg'
  return 'xl'
}

function useWindowWidth() {
  return useSyncExternalStore(subscribeToResize, () => window.innerWidth, () => 1280)
}

function useBreakpoint() {
  // Same subscription, coarser snapshot → React compares with Object.is and skips
  // re-rendering until the *string* actually changes.
  return useSyncExternalStore(subscribeToResize, () => getBreakpoint(window.innerWidth), () => 'lg')
}

function WidthMeter() {
  const width = useWindowWidth()
  const renders = useRenderCount()
  const percent = Math.min(100, Math.round((width / window.screen.width) * 100))
  return (
    <div className="panel stack-sm">
      <div className="row between">
        <span className="panel-title" style={{ margin: 0 }}>
          useWindowWidth()
        </span>
        <RenderBadge count={renders} />
      </div>
      <div className="big-number" style={{ fontSize: 40 }}>
        {width}px
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

function BreakpointBadge() {
  const breakpoint = useBreakpoint()
  const renders = useRenderCount()
  return (
    <div className="panel stack-sm">
      <div className="row between">
        <span className="panel-title" style={{ margin: 0 }}>
          useBreakpoint()
        </span>
        <RenderBadge count={renders} />
      </div>
      <div className="big-number" style={{ fontSize: 40 }}>
        {breakpoint}
      </div>
      <span className="tiny subtle">sm &lt; 640 · md &lt; 1024 · lg &lt; 1440 · xl</span>
    </div>
  )
}

function WindowSizeDemo() {
  return (
    <Demo
      step={2}
      title="Snapshot granularity"
      description="Both hooks subscribe to resize events, but React only re-renders when the snapshot changes. Resize the window and compare the render badges."
    >
      <div className="grid-2">
        <WidthMeter />
        <BreakpointBadge />
      </div>
      <Callout tone="success" title="Performance tip">
        Return the <strong>smallest value you need</strong> from getSnapshot. A derived primitive (a breakpoint name)
        re-renders far less often than the raw number.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. A hand-rolled global store (a mini Zustand)                              */
/* -------------------------------------------------------------------------- */
function createStore(initialState) {
  let state = initialState
  const listeners = new Set()

  return {
    getState: () => state,
    setState(updater) {
      const next = typeof updater === 'function' ? updater(state) : updater
      if (Object.is(next, state)) return
      state = next // replace, never mutate → old snapshots stay valid
      listeners.forEach((listener) => listener())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

// Lives at module level — outside React — so it survives navigation between exercises.
const cartStore = createStore({ count: 0, total: 0, coupon: false })

// Selector hook: each component subscribes to exactly the slice it needs.
function useCartStore(selector) {
  return useSyncExternalStore(cartStore.subscribe, () => selector(cartStore.getState()))
}

const SHELF = products.slice(0, 3)

function ProductShelf() {
  // Never reads the store, only writes to it → never re-renders when the cart changes.
  const renders = useRenderCount()
  return (
    <div className="panel stack-sm">
      <div className="row between">
        <span className="panel-title" style={{ margin: 0 }}>
          ProductShelf (writes only)
        </span>
        <RenderBadge count={renders} />
      </div>
      {SHELF.map((product) => (
        <div key={product.id} className="list-item">
          <span className="grow truncate small">{product.name}</span>
          <span className="mono tiny subtle">{formatPrice(product.price)}</span>
          <Button
            size="sm"
            variant="secondary"
            iconOnly
            icon="plus"
            aria-label={`Add ${product.name}`}
            onClick={() => cartStore.setState((s) => ({ ...s, count: s.count + 1, total: s.total + product.price }))}
          />
        </div>
      ))}
    </div>
  )
}

function CartCount() {
  const count = useCartStore((s) => s.count)
  const renders = useRenderCount()
  return (
    <div className="stack-sm">
      <Stat label="items" value={count} tone="violet" />
      <RenderBadge count={renders} />
    </div>
  )
}

function CartTotal() {
  const total = useCartStore((s) => s.total)
  const renders = useRenderCount()
  return (
    <div className="stack-sm">
      <Stat label="total" value={formatPrice(total)} tone="cyan" />
      <RenderBadge count={renders} />
    </div>
  )
}

function CouponStatus() {
  const coupon = useCartStore((s) => s.coupon)
  const renders = useRenderCount()
  return (
    <div className="stack-sm">
      <Stat label="coupon" value={coupon ? 'REACT19' : 'none'} tone={coupon ? 'green' : undefined} />
      <RenderBadge count={renders} />
    </div>
  )
}

function GlobalStoreDemo() {
  return (
    <Demo
      step={3}
      title="Your own global store"
      description={
        <>
          A 15-line store with <code>getState</code> / <code>setState</code> / <code>subscribe</code>. Separate components
          subscribe to separate slices — toggling the coupon re-renders <strong>only</strong> the coupon tile.
        </>
      }
      badge={<Badge tone="pink">mini Zustand</Badge>}
      wide
    >
      <div className="grid-2">
        <ProductShelf />
        <div className="panel stack">
          <span className="panel-title" style={{ margin: 0 }}>
            Subscribers
          </span>
          <div className="grid-3">
            <CartCount />
            <CartTotal />
            <CouponStatus />
          </div>
          <div className="row">
            <Button variant="secondary" size="sm" icon="sparkles" onClick={() => cartStore.setState((s) => ({ ...s, coupon: !s.coupon }))}>
              Toggle coupon
            </Button>
            <Button variant="ghost" size="sm" icon="refresh" onClick={() => cartStore.setState({ count: 0, total: 0, coupon: false })}>
              Reset store
            </Button>
          </div>
        </div>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. The rules: cached snapshots, stable subscribe, and tearing               */
/* -------------------------------------------------------------------------- */
const PITFALLS = {
  loop: {
    tone: 'danger',
    title: 'getSnapshot must return a cached value',
    bad: `// ❌ A NEW object on every call. React calls getSnapshot
//    on each render to check for changes → never equal
//    → re-render → check again → infinite loop.
const cart = useSyncExternalStore(store.subscribe, () => ({
  count: store.getState().count,
  total: store.getState().total,
}))`,
    good: `// ✅ Return primitives or existing (immutable) objects
const count = useSyncExternalStore(store.subscribe, () => store.getState().count)
const total = useSyncExternalStore(store.subscribe, () => store.getState().total)

// ✅ Returning the whole state is fine too — the store
//    replaces it on change, so the reference is stable otherwise
const state = useSyncExternalStore(store.subscribe, store.getState)`,
  },
  subscribe: {
    tone: 'warning',
    title: 'subscribe must be a stable function',
    bad: `function useWidth() {
  // ❌ A new subscribe function on every render →
  //    React unsubscribes and re-subscribes every time
  return useSyncExternalStore((cb) => {
    window.addEventListener('resize', cb)
    return () => window.removeEventListener('resize', cb)
  }, () => window.innerWidth)
}`,
    good: `// ✅ Declare it outside the component…
function subscribe(cb) {
  window.addEventListener('resize', cb)
  return () => window.removeEventListener('resize', cb)
}

// ✅ …or memoise it when it depends on arguments
const subscribe = useCallback((cb) => {
  const mql = window.matchMedia(query)
  mql.addEventListener('change', cb)
  return () => mql.removeEventListener('change', cb)
}, [query])`,
  },
  tearing: {
    tone: 'info',
    title: 'Why not useState + useEffect? Tearing.',
    bad: `// ❌ The old way: copy the external value into state
const [width, setWidth] = useState(window.innerWidth)
useEffect(() => {
  const onResize = () => setWidth(window.innerWidth)
  window.addEventListener('resize', onResize)
  return () => window.removeEventListener('resize', onResize)
}, [])
// In a concurrent render React may pause halfway through the tree.
// If the store changes during the pause, components rendered before
// and after it show DIFFERENT values for the same store = "tearing".`,
    good: `// ✅ useSyncExternalStore detects a changed snapshot during a
//    concurrent render and re-renders synchronously, so every
//    component sees the same value. It is what Redux, Zustand,
//    Jotai and React Query use under the hood.
const width = useSyncExternalStore(subscribe, () => window.innerWidth)`,
  },
}

const PITFALL_TABS = [
  { value: 'loop', label: 'Infinite loop' },
  { value: 'subscribe', label: 'Unstable subscribe' },
  { value: 'tearing', label: 'Tearing' },
]

function RulesDemo() {
  const [tab, setTab] = useState('loop')
  const pitfall = PITFALLS[tab]

  return (
    <Demo
      step={4}
      title="Rules & pitfalls"
      description="The three things interviewers ask about useSyncExternalStore."
      wide
    >
      <Segmented options={PITFALL_TABS} value={tab} onChange={setTab} ariaLabel="Pitfall" />
      <Callout tone={pitfall.tone} title={pitfall.title}>
        Compare the broken version with the fix below.
      </Callout>
      <div className="grid-2" key={tab}>
        <div className="stack-sm fade-in">
          <Badge tone="rose" icon="x">
            Avoid
          </Badge>
          <pre className="json-view" style={{ color: '#fda4af', maxHeight: 'none' }}>
            {pitfall.bad}
          </pre>
        </div>
        <div className="stack-sm fade-in">
          <Badge tone="green" icon="check">
            Prefer
          </Badge>
          <pre className="json-view" style={{ maxHeight: 'none' }}>
            {pitfall.good}
          </pre>
        </div>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseSyncExternalStoreExercise() {
  return (
    <DemoGrid>
      <OnlineStatusDemo />
      <WindowSizeDemo />
      <GlobalStoreDemo />
      <RulesDemo />
      <Notes
        items={[
          <>
            <code>useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)</code> is the official way to read data
            that lives <strong>outside React</strong> — browser APIs, global stores, third-party libraries.
          </>,
          <>
            <code>subscribe(callback)</code> must start listening, call <code>callback</code> on change and return an
            unsubscribe function. Keep it <strong>stable</strong> (module-level or <code>useCallback</code>).
          </>,
          <>
            <code>getSnapshot</code> must return the <strong>same value</strong> when nothing changed. Returning a fresh
            object/array each call causes an infinite re-render loop.
          </>,
          <>
            Stores must be <strong>immutable</strong>: replace state on update so old snapshots stay valid and{' '}
            <code>Object.is</code> comparisons work.
          </>,
          <>
            It prevents <strong>tearing</strong> in concurrent rendering — every component sees the same store version in a
            single render.
          </>,
          <>
            Select the <strong>smallest slice</strong> you need; components re-render only when their selected snapshot
            changes. This is how Redux’s <code>useSelector</code> and Zustand work.
          </>,
          <>
            <code>getServerSnapshot</code> is required for SSR/hydration; it must return the same value on the server and
            during hydration on the client.
          </>,
          <>
            Prefer plain <code>useState</code>/<code>useReducer</code> for state React owns. Reach for this hook only for{' '}
            <strong>external, mutable sources</strong>.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
