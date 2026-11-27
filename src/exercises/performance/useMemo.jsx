import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Notes, RenderBadge, Stat, Switch } from '../../components/ui'
import { useRenderCount } from '../../hooks/useRenderCount'
import { slowDown } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. Skip an expensive calculation                                            */
/* -------------------------------------------------------------------------- */

/** Sieve of Eratosthenes + an artificial delay so the cost is easy to *feel*. */
function countPrimesUpTo(limit) {
  slowDown(120)
  const composite = new Uint8Array(limit + 1)
  let count = 0
  for (let i = 2; i <= limit; i++) {
    if (composite[i]) continue
    count++
    for (let j = i * i; j <= limit; j += i) composite[j] = 1
  }
  return count
}

function ExpensiveCalculation() {
  const [limit, setLimit] = useState(500_000)
  const [memoOn, setMemoOn] = useState(false)
  const [note, setNote] = useState('')
  const renders = useRenderCount()

  // Measuring how long THIS render spends on the calculation (demo instrumentation).
  // oxlint-disable-next-line react/purity -- timing the render is the point of the demo
  const start = performance.now()
  // Hooks can't be conditional, so the memoised branch always runs useMemo…
  const memoized = useMemo(() => (memoOn ? countPrimesUpTo(limit) : null), [memoOn, limit])
  // …and the un-memoised branch recalculates on every single render.
  const primes = memoOn ? memoized : countPrimesUpTo(limit)
  // oxlint-disable-next-line react/purity
  const elapsed = performance.now() - start

  return (
    <Demo
      step={1}
      title="Skip an expensive calculation"
      description={
        <>
          Counting primes takes ~120ms. Without <code>useMemo</code> it re-runs on <strong>every</strong> keystroke in the
          unrelated input below — feel the lag, then switch memoisation on.
        </>
      }
      badge={<RenderBadge count={renders} />}
    >
      <Switch checked={memoOn} onChange={setMemoOn} label="Wrap the calculation in useMemo" />
      <Field label={`Count primes up to ${limit.toLocaleString()}`}>
        {(id) => (
          <input
            id={id}
            type="range"
            className="range"
            min={100_000}
            max={2_000_000}
            step={100_000}
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
          />
        )}
      </Field>
      <Field label="Unrelated state" hint="Typing here changes nothing the calculation depends on.">
        {(id) => <input id={id} className="input" placeholder="Type quickly…" value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
      <div className="grid-2">
        <Stat label="primes found" value={primes.toLocaleString()} tone="violet" />
        <Stat label="calc time this render" value={`${elapsed.toFixed(1)} ms`} tone={elapsed > 16 ? 'rose' : 'green'} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Filtering & sorting a big list                                           */
/* -------------------------------------------------------------------------- */
const FIRST = ['Aarav', 'Diya', 'Kabir', 'Ananya', 'Rohan', 'Meera', 'Vihaan', 'Isha', 'Arjun', 'Sara', 'Dev', 'Tara']
const LAST = ['Sharma', 'Patel', 'Mehta', 'Iyer', 'Gupta', 'Nair', 'Rao', 'Kulkarni', 'Singh', 'Das', 'Joshi']
const CITIES = ['Pune', 'Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Kochi', 'Jaipur', 'Nagpur', 'Indore']

// Generated once at module load — 20,000 rows.
const PEOPLE = Array.from({ length: 20_000 }, (_, i) => ({
  id: i + 1,
  name: `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`,
  city: CITIES[(i * 13) % CITIES.length],
  score: (i * 7919) % 1000,
}))

function BigListFilter() {
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [compact, setCompact] = useState(false) // unrelated, purely visual state

  // Re-computed only when query or sortBy change. Toggling "compact" re-renders but reuses the cache.
  // (performance.now / Date are demo instrumentation — they prove when the calculation actually ran.)
  /* oxlint-disable react/purity */
  const result = useMemo(() => {
    const t0 = performance.now()
    const q = query.trim().toLowerCase()
    const items = PEOPLE.filter((p) => !q || p.name.toLowerCase().includes(q) || p.city.toLowerCase().includes(q)).sort((a, b) =>
      sortBy === 'score' ? b.score - a.score : a[sortBy].localeCompare(b[sortBy]),
    )
    return { items, ms: performance.now() - t0, computedAt: new Date().toISOString().slice(11, 23) }
  }, [query, sortBy])
  /* oxlint-enable react/purity */

  return (
    <Demo
      step={2}
      title="Filter & sort 20,000 rows"
      description="The memoised result carries the time it was computed. Toggle the unrelated “compact rows” switch — the timestamp doesn’t move."
      badge={<Badge tone="cyan">{result.items.length.toLocaleString()} matches</Badge>}
    >
      <div className="row-nowrap">
        <input className="input" placeholder="Search name or city…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search people" />
        <select className="select" style={{ width: 140 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort by">
          <option value="name">Name</option>
          <option value="city">City</option>
          <option value="score">Score</option>
        </select>
      </div>
      <div className="grid-2">
        <Stat label="last computed in" value={`${result.ms.toFixed(1)} ms`} tone="amber" />
        <Stat label="last computed at" value={<span className="mono">{result.computedAt}</span>} />
      </div>
      <Switch checked={compact} onChange={setCompact} label="Compact rows (unrelated state)" />
      <ul className="list" style={{ maxHeight: 220, overflowY: 'auto', gap: compact ? 4 : 8 }}>
        {result.items.slice(0, 40).map((p) => (
          <li key={p.id} className="list-item" style={compact ? { padding: '4px 12px' } : undefined}>
            <span className="grow small truncate">{p.name}</span>
            <span className="tiny subtle">{p.city}</span>
            <span className="mono tiny" style={{ width: 34, textAlign: 'right' }}>
              {p.score}
            </span>
          </li>
        ))}
      </ul>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Referential equality                                                     */
/* -------------------------------------------------------------------------- */
const OptionsPreview = memo(function OptionsPreview({ title, options, good }) {
  const renders = useRenderCount()
  const effectRuns = useRef(0)
  const effectRunsEl = useRef(null)

  useEffect(() => {
    // Count effect runs by writing to the DOM directly (not state) — so counting can't cause renders.
    effectRuns.current += 1
    if (effectRunsEl.current) effectRunsEl.current.textContent = String(effectRuns.current)
  }, [options])

  return (
    <div className="panel stack-sm" data-tone={options.color}>
      <div className="row between">
        <Badge tone={good ? 'green' : 'rose'}>{title}</Badge>
        <RenderBadge count={renders} />
      </div>
      <div
        style={{
          height: 54,
          borderRadius: 12,
          background: 'linear-gradient(135deg, var(--tone), color-mix(in srgb, var(--tone) 30%, transparent))',
        }}
      />
      <span className="tiny subtle">
        effect <code>[options]</code> ran{' '}
        <strong ref={effectRunsEl} className="mono">
          0
        </strong>{' '}
        times
      </span>
    </div>
  )
})

function ReferentialEquality() {
  const [color, setColor] = useState('violet')
  const [ticks, setTicks] = useState(0)

  // ❌ A new object on every render: { color } !== { color }
  const inlineOptions = { color, size: 'lg' }
  // ✅ Same object until `color` changes.
  const memoOptions = useMemo(() => ({ color, size: 'lg' }), [color])

  return (
    <Demo
      step={3}
      title="Stable object references"
      description={
        <>
          <code>{'{ color } === { color }'}</code> is <strong>false</strong>. Inline objects break <code>React.memo</code> and
          re-trigger effects; <code>useMemo</code> keeps the same reference.
        </>
      }
    >
      <div className="row between">
        <div className="row">
          {['violet', 'cyan', 'pink', 'amber'].map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={c === color} onClick={() => setColor(c)}>
              {c}
            </button>
          ))}
        </div>
        <Button variant="secondary" size="sm" icon="refresh" onClick={() => setTicks((t) => t + 1)}>
          Re-render parent ({ticks})
        </Button>
      </div>
      <div className="grid-2">
        <OptionsPreview title="inline object" options={inlineOptions} good={false} />
        <OptionsPreview title="useMemo object" options={memoOptions} good />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Memoising a JSX subtree                                                  */
/* -------------------------------------------------------------------------- */
function makeBars(seed) {
  return Array.from({ length: 14 }, (_, i) => 18 + ((seed * 37 + i * 53 + i * i * 11) % 82))
}

function SlowChart({ data }) {
  slowDown(60) // pretend this chart is expensive to render
  const renders = useRenderCount()
  return (
    <div className="panel stack-sm">
      <div className="row between">
        <span className="tiny subtle">SlowChart · ~60ms per render</span>
        <RenderBadge count={renders} />
      </div>
      <div className="row-nowrap" style={{ alignItems: 'flex-end', height: 120, gap: 6 }}>
        {data.map((value, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: `${value}%`,
              borderRadius: '6px 6px 2px 2px',
              background: 'var(--accent-gradient)',
              opacity: 0.55 + value / 250,
              transition: 'height .4s var(--ease-out)',
            }}
          />
        ))}
      </div>
    </div>
  )
}

function MemoizedElement() {
  const [memoOn, setMemoOn] = useState(true)
  const [seed, setSeed] = useState(1)
  const [comment, setComment] = useState('')

  const data = useMemo(() => makeBars(seed), [seed])
  // React bails out of re-rendering when it sees the SAME element object as last time.
  const memoChart = useMemo(() => <SlowChart data={data} />, [data])
  const chart = memoOn ? memoChart : <SlowChart data={data} />

  return (
    <Demo
      step={4}
      title="Memoise a JSX element"
      description="useMemo can cache an element. When React receives the identical element object, it skips rendering that subtree — like React.memo, without wrapping the component."
    >
      <div className="row between">
        <Switch checked={memoOn} onChange={setMemoOn} label="Cache <SlowChart /> with useMemo" />
        <Button variant="secondary" size="sm" icon="refresh" onClick={() => setSeed((s) => s + 1)}>
          New data
        </Button>
      </div>
      {chart}
      <input className="input" placeholder="Type a comment (unrelated state)…" value={comment} onChange={(e) => setComment(e.target.value)} aria-label="Comment" />
      <Callout tone="info">With the cache off, every keystroke re-renders the 60ms chart.</Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseMemoExercise() {
  return (
    <DemoGrid>
      <ExpensiveCalculation />
      <BigListFilter />
      <ReferentialEquality />
      <MemoizedElement />
      <Notes
        items={[
          <>
            <code>useMemo(calculate, deps)</code> caches the <strong>result</strong> of <code>calculate</code> and recomputes
            only when a dependency changes (<code>Object.is</code>).
          </>,
          <>
            Three real reasons to use it: an <strong>expensive</strong> calculation, keeping an object/array{' '}
            <strong>reference stable</strong> for a memo child or a dependency, and caching a JSX subtree.
          </>,
          <>
            Measure before memoising — <code>console.time</code> or the Profiler. Wrapping cheap work adds comparison and memory
            overhead for nothing.
          </>,
          <>
            It is a <strong>performance hint</strong>, not a guarantee: React may discard the cache. Your code must still be
            correct without it.
          </>,
          <>
            The calculation must be <strong>pure</strong> — no state updates, requests or mutations inside{' '}
            <code>useMemo</code>.
          </>,
          <>
            <code>useMemo</code> caches a value, <code>useCallback</code> caches a function:{' '}
            <code>{'useCallback(fn, d) ≡ useMemo(() => fn, d)'}</code>.
          </>,
          <>
            Often a better fix is structural: move state down, pass expensive parts as <code>children</code>, or defer with{' '}
            <code>useDeferredValue</code>.
          </>,
          <>
            The <strong>React Compiler</strong> auto-memoises most of this, but interviews (and most existing codebases) still
            expect you to reason about it manually.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
