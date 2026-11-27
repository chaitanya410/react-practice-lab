import { Suspense, memo, use, useDeferredValue, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, Notes, RenderBadge, Skeleton, Spinner, Switch } from '../../components/ui'
import { useDebounce } from '../../hooks/useDebounce'
import { useRenderCount } from '../../hooks/useRenderCount'
import { api } from '../../lib/fakeApi'
import { formatPrice, slowDown } from '../../lib/utils'

/* ---------------------------------- data ---------------------------------- */
const PREFIXES = ['react', 'vite', 'redux', 'next', 'zustand', 'tanstack', 'framer', 'radix']
const SUFFIXES = ['router', 'query', 'forms', 'table', 'motion', 'icons', 'charts', 'toast', 'dnd', 'i18n']
const PACKAGES = Array.from({ length: 3200 }, (_, i) => {
  const name = `${PREFIXES[i % PREFIXES.length]}-${SUFFIXES[Math.floor(i / PREFIXES.length) % SUFFIXES.length]}`
  return `${name}@${1 + (i % 9)}.${i % 13}.${i % 7}`
})

function searchPackages(query) {
  const q = query.trim().toLowerCase()
  return q ? PACKAGES.filter((pkg) => pkg.includes(q)) : PACKAGES
}

const SlowItem = memo(function SlowItem({ text }) {
  slowDown(0.8) // simulate an expensive row (~0.8ms)
  return (
    <li className="list-item small mono" style={{ padding: '6px 12px' }}>
      {text}
    </li>
  )
})

/*
 * memo() is essential: during the urgent render the deferred query is still the OLD
 * value, so this component receives identical props and React skips it entirely.
 */
const SlowResults = memo(function SlowResults({ query }) {
  const results = searchPackages(query).slice(0, 200)
  if (results.length === 0) return <Empty icon="search">No package matches “{query}”.</Empty>
  return (
    <ul className="list" style={{ maxHeight: 240, overflowY: 'auto', gap: 4 }}>
      {results.map((pkg) => (
        <SlowItem key={pkg} text={pkg} />
      ))}
    </ul>
  )
})

/* -------------------------------------------------------------------------- */
/* 1. Search box + slow results                                               */
/* -------------------------------------------------------------------------- */
function DeferredSearch() {
  const [query, setQuery] = useState('')
  const [enabled, setEnabled] = useState(true)
  const deferredQuery = useDeferredValue(query)

  const shownQuery = enabled ? deferredQuery : query
  const isStale = query !== shownQuery // the classic "stale while rendering" check

  return (
    <Demo
      step={1}
      title="Keep typing snappy"
      description={
        <>
          The input renders with <code>query</code>, the slow list with <code>deferredQuery</code>. React first re-renders
          with the old value, then renders the new list in the background.
        </>
      }
      badge={isStale ? <Badge tone="amber">stale</Badge> : <Badge tone="green">fresh</Badge>}
    >
      <Switch checked={enabled} onChange={setEnabled} label="Use useDeferredValue" />
      <input
        className="input"
        placeholder="Search 3,200 packages… try “query” or “motion@3”"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search packages"
      />
      <div className="row tiny subtle">
        <span>
          query: <code>{query || '∅'}</code>
        </span>
        <span>
          deferred: <code>{shownQuery || '∅'}</code>
        </span>
      </div>
      <div style={{ opacity: isStale ? 0.45 : 1, transition: isStale ? 'opacity 0.2s 0.15s' : 'opacity 0.1s' }}>
        <SlowResults query={shownQuery} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. useDeferredValue vs debounce                                            */
/* -------------------------------------------------------------------------- */
const ResultPanel = memo(function ResultPanel({ title, query, tone }) {
  const renders = useRenderCount()
  const results = searchPackages(query)
  return (
    <div className="panel stack-sm">
      <div className="row between">
        <Badge tone={tone}>{title}</Badge>
        <RenderBadge count={renders} />
      </div>
      <span className="tiny subtle">
        {results.length.toLocaleString()} results for <code>{query || '∅'}</code>
      </span>
      <ul className="list" style={{ gap: 4 }}>
        {results.slice(0, 4).map((pkg) => (
          <li key={pkg} className="list-item tiny mono" style={{ padding: '5px 10px' }}>
            {pkg}
          </li>
        ))}
      </ul>
    </div>
  )
})

function DeferredVsDebounce() {
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query)
  const debounced = useDebounce(query, 500)

  return (
    <Demo
      step={2}
      title="Deferred value vs debounce"
      description="Same input, two strategies. Compare how often each panel re-renders while you type."
    >
      <input
        className="input"
        placeholder="Type “tanstack” at normal speed…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Compare search"
      />
      <div className="grid-2">
        <div style={{ opacity: query !== deferred ? 0.5 : 1 }}>
          <ResultPanel title="useDeferredValue" query={deferred} tone="green" />
        </div>
        <div style={{ opacity: query !== debounced ? 0.5 : 1 }}>
          <ResultPanel title="useDebounce · 500ms" query={debounced} tone="cyan" />
        </div>
      </div>
      <Callout tone="info" title="Which one?">
        Deferred values have <strong>no fixed delay</strong> — fast devices update almost per keystroke, slow devices
        simply lag more, and stale work is interrupted. Debounce always waits, but it <strong>reduces work</strong>, so use
        it to limit network requests.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. React 19: initialValue                                                  */
/* -------------------------------------------------------------------------- */
const SlowCell = memo(function SlowCell({ index }) {
  slowDown(1.2)
  return (
    <span
      style={{
        height: 18,
        borderRadius: 5,
        background: `linear-gradient(135deg, hsl(${(index * 9) % 360} 70% 62%), hsl(${(index * 9 + 50) % 360} 70% 48%))`,
      }}
    />
  )
})

function HeavyReport({ useInitialValue }) {
  // With an initialValue, the FIRST render returns `false` (cheap skeleton, painted at once),
  // then React re-renders in the background with `true`. Without it, mounting blocks.
  const ready = useDeferredValue(true, useInitialValue ? false : undefined)

  if (!ready) {
    return (
      <div className="stack-sm">
        <span className="row-nowrap tiny subtle" style={{ gap: 8 }}>
          <Spinner size={14} /> Preparing report…
        </span>
        <Skeleton height={120} radius={12} />
      </div>
    )
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(20, 1fr)', gap: 3 }}>
      {Array.from({ length: 300 }, (_, i) => (
        <SlowCell key={i} index={i} />
      ))}
    </div>
  )
}

function InitialValueDemo() {
  const [useInitialValue, setUseInitialValue] = useState(true)
  const [mountKey, setMountKey] = useState(0)

  return (
    <Demo
      step={3}
      title="initialValue (React 19)"
      description={
        <>
          <code>useDeferredValue(value, initialValue)</code> renders <code>initialValue</code> on mount, then the real
          value in the background — the UI appears instantly instead of freezing.
        </>
      }
      badge={<Badge tone="green">React 19</Badge>}
    >
      <div className="row between">
        <Switch checked={useInitialValue} onChange={setUseInitialValue} label="Pass an initialValue" />
        <Button size="sm" icon="refresh" onClick={() => setMountKey((k) => k + 1)}>
          {mountKey === 0 ? 'Mount report' : 'Re-mount report'}
        </Button>
      </div>
      <div className="panel" style={{ minHeight: 150 }}>
        {mountKey === 0 ? (
          <Empty icon="play">Click “Mount report” (300 cells × 1.2ms ≈ 360ms of rendering).</Empty>
        ) : (
          <HeavyReport key={mountKey} useInitialValue={useInitialValue} />
        )}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Deferred values + Suspense                                              */
/* -------------------------------------------------------------------------- */
// A promise cache: use() needs the SAME promise for the same query on every render.
const resultCache = new Map()
function fetchProducts(query) {
  const key = query.trim().toLowerCase()
  if (!resultCache.has(key)) resultCache.set(key, api.searchProducts(key, { delay: 800 }))
  return resultCache.get(key)
}

function ProductResults({ query }) {
  const products = use(fetchProducts(query)) // suspends until the promise resolves
  if (products.length === 0) return <Empty icon="search">No products match “{query}”.</Empty>
  return (
    <ul className="list" style={{ gap: 6 }}>
      {products.slice(0, 5).map((p) => (
        <li key={p.id} className="list-item small">
          <span className="grow truncate">{p.name}</span>
          <span className="tiny subtle">{p.category}</span>
          <strong className="tabular">{formatPrice(p.price)}</strong>
        </li>
      ))}
    </ul>
  )
}

function ResultsSkeleton() {
  return (
    <div className="stack-sm">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} height={38} radius={12} />
      ))}
    </div>
  )
}

function SuspenseSearch() {
  const [query, setQuery] = useState('')
  const [enabled, setEnabled] = useState(true)
  const deferredQuery = useDeferredValue(query)
  const shownQuery = enabled ? deferredQuery : query
  const isStale = query !== shownQuery

  return (
    <Demo
      step={4}
      title="Stale results instead of a fallback"
      description={
        <>
          When the deferred render <strong>suspends</strong>, React keeps showing the previous results rather than
          replacing them with the <code>Suspense</code> fallback.
        </>
      }
      badge={isStale ? <Badge tone="amber" icon="clock">loading…</Badge> : null}
    >
      <Switch checked={enabled} onChange={setEnabled} label="Defer the query" />
      <input
        className="input"
        placeholder="Search products… e.g. “desk”, “audio”"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search products"
      />
      <Suspense fallback={<ResultsSkeleton />}>
        <div style={{ opacity: isStale ? 0.5 : 1, transition: 'opacity 0.2s' }}>
          <ProductResults query={shownQuery} />
        </div>
      </Suspense>
      <p className="tiny subtle">Turn the switch off: every keystroke now flashes the skeleton. Results are cached per query.</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseDeferredValueExercise() {
  return (
    <DemoGrid>
      <DeferredSearch />
      <DeferredVsDebounce />
      <InitialValueDemo />
      <SuspenseSearch />
      <Notes
        items={[
          <>
            <code>useDeferredValue(value)</code> returns a copy that can <strong>lag behind</strong>: the urgent render uses
            the old value, then React re-renders in the background with the new one.
          </>,
          <>
            The background render is <strong>interruptible</strong> — if the value changes again, React drops the stale
            work and starts over with the latest value.
          </>,
          <>
            Wrap the slow child in <code>memo</code>; otherwise it re-renders during the urgent pass and nothing is gained.
          </>,
          <>
            Detect staleness with <code>value !== deferredValue</code> and dim the old content as feedback.
          </>,
          <>
            Unlike debounce/throttle there is <strong>no fixed delay</strong> and it adapts to the device — but it does not
            reduce network requests; debounce those.
          </>,
          <>
            With <code>Suspense</code>, a deferred value shows the <strong>previous content</strong> instead of the fallback
            while new data loads.
          </>,
          <>
            React 19 adds <code>initialValue</code>: <code>useDeferredValue(value, initial)</code> renders a cheap
            placeholder on mount first.
          </>,
          <>
            Rule of thumb: <code>useTransition</code> when you own the state update; <code>useDeferredValue</code> when you
            only receive the value (props, a library hook).
          </>,
        ]}
      />
    </DemoGrid>
  )
}
