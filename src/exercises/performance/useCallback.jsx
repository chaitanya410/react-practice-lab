import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Notes, RenderBadge, Stat, Switch } from '../../components/ui'
import { useRenderCount } from '../../hooks/useRenderCount'
import { api } from '../../lib/fakeApi'
import { formatPrice } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. Same handler, different identity                                         */
/* -------------------------------------------------------------------------- */
const LikeButton = memo(function LikeButton({ label, onLike }) {
  const renders = useRenderCount()
  return (
    <div className="list-item">
      <span className="grow">
        <code>{label}</code>
        <span className="tiny subtle" style={{ display: 'block', marginTop: 4 }}>
          memo(LikeButton)
        </span>
      </span>
      <RenderBadge count={renders} />
      <Button size="sm" variant="secondary" icon="heart" onClick={onLike}>
        Like
      </Button>
    </div>
  )
})

function HandlerIdentity() {
  const [likes, setLikes] = useState(0)
  const [draft, setDraft] = useState('')

  // ❌ A brand-new function on every render → memo() sees a "changed" prop.
  const inlineLike = () => setLikes((l) => l + 1)
  // ✅ The same function instance across renders (no dependencies needed thanks to the updater form).
  const stableLike = useCallback(() => setLikes((l) => l + 1), [])

  return (
    <Demo
      step={1}
      title="memo child + callback prop"
      description={
        <>
          Functions are objects: <code>{'(() => {}) !== (() => {})'}</code>. Type in the box to re-render the parent and
          compare the render badges.
        </>
      }
      badge={<Badge tone="pink" icon="heart">{likes} likes</Badge>}
    >
      <input className="input" placeholder="Type to re-render the parent…" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Draft" />
      <div className="list">
        <LikeButton label="onLike={() => …}" onLike={inlineLike} />
        <LikeButton label="onLike={useCallback(…, [])}" onLike={stableLike} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Dependencies vs the updater form                                         */
/* -------------------------------------------------------------------------- */
const FRUITS = ['🍎', '🍌', '🍇', '🍓', '🥭', '🍍', '🥝', '🍑', '🍒', '🍉']

const AddButton = memo(function AddButton({ label, onAdd, tone }) {
  const renders = useRenderCount()
  return (
    <div className="panel stack-sm">
      <div className="row between">
        <Badge tone={tone}>{label}</Badge>
        <RenderBadge count={renders} />
      </div>
      <Button size="sm" variant="secondary" icon="plus" onClick={onAdd}>
        Add fruit
      </Button>
    </div>
  )
})

function DepsVsUpdater() {
  const [basket, setBasket] = useState(['🍎'])

  // ❌ Reads `basket` → it must be a dependency → a new function after every add.
  const addWithDeps = useCallback(() => {
    setBasket([...basket, FRUITS[basket.length % FRUITS.length]])
  }, [basket])

  // ✅ The updater receives the latest state, so nothing is read from the closure → [] deps.
  const addWithUpdater = useCallback(() => {
    setBasket((prev) => [...prev, FRUITS[prev.length % FRUITS.length]])
  }, [])

  return (
    <Demo
      step={2}
      title="Deps vs updater form"
      description={
        <>
          A callback that reads state must list it in its deps — so it changes whenever that state changes. The updater form{' '}
          <code>{'setX(prev => …)'}</code> removes the dependency entirely.
        </>
      }
    >
      <div className="panel" style={{ fontSize: 24, letterSpacing: 4, minHeight: 58, overflowWrap: 'anywhere' }}>
        {basket.join('')}
      </div>
      <div className="grid-2">
        <AddButton label="deps: [basket]" tone="rose" onAdd={addWithDeps} />
        <AddButton label="deps: [] + updater" tone="green" onAdd={addWithUpdater} />
      </div>
      <Button variant="ghost" size="sm" icon="refresh" onClick={() => setBasket(['🍎'])}>
        Reset basket
      </Button>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. useCallback without memo() is pointless                                  */
/* -------------------------------------------------------------------------- */
function PlainChild({ onPing }) {
  const renders = useRenderCount()
  return (
    <div className="list-item">
      <span className="grow small">
        Plain child <span className="tiny subtle">(not memoised)</span>
      </span>
      <RenderBadge count={renders} />
      <Button size="sm" variant="ghost" onClick={onPing}>
        Ping
      </Button>
    </div>
  )
}

const MemoChild = memo(function MemoChild({ onPing }) {
  const renders = useRenderCount()
  return (
    <div className="list-item">
      <span className="grow small">
        memo(child) <span className="tiny subtle">(memoised)</span>
      </span>
      <RenderBadge count={renders} />
      <Button size="sm" variant="ghost" onClick={onPing}>
        Ping
      </Button>
    </div>
  )
})

function UselessWithoutMemo() {
  const [pings, setPings] = useState(0)
  const [ticks, setTicks] = useState(0)
  const ping = useCallback(() => setPings((p) => p + 1), []) // stable for BOTH children

  return (
    <Demo
      step={3}
      title="Useless without memo()"
      description="Both children receive the exact same stable callback. Only the memoised one can use that to skip rendering — a plain child re-renders whenever its parent does."
    >
      <div className="grid-2">
        <Stat label="pings" value={pings} tone="cyan" />
        <Stat label="parent renders" value={ticks + pings + 1} />
      </div>
      <div className="list">
        <PlainChild onPing={ping} />
        <MemoChild onPing={ping} />
      </div>
      <Button variant="secondary" icon="refresh" onClick={() => setTicks((t) => t + 1)}>
        Re-render parent
      </Button>
      <Callout tone="warning">
        <code>useCallback</code> by itself never prevents a render. It only helps a consumer that compares the function:{' '}
        <code>memo</code>, an effect’s deps, or another hook’s deps.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Functions as effect dependencies                                         */
/* -------------------------------------------------------------------------- */
function ProductResults({ fetchResults }) {
  const [results, setResults] = useState([])
  const requestsRef = useRef(0)
  const requestsEl = useRef(null)

  useEffect(() => {
    // Count requests by writing to the DOM — keeps the counter itself from causing renders.
    requestsRef.current += 1
    if (requestsEl.current) requestsEl.current.textContent = String(requestsRef.current)

    let ignore = false
    fetchResults().then((data) => {
      if (!ignore) setResults(data.slice(0, 4))
    })
    return () => {
      ignore = true
    }
  }, [fetchResults]) // ← re-runs whenever the function identity changes

  return (
    <div className="stack-sm">
      <div className="row between">
        <span className="small muted">Results</span>
        <Badge tone="amber" icon="zap">
          requests fired: <span ref={requestsEl}>0</span>
        </Badge>
      </div>
      <ul className="list">
        {results.map((p) => (
          <li key={p.id} className="list-item" style={{ padding: '6px 12px' }}>
            <span className="grow small truncate">{p.name}</span>
            <span className="mono tiny">{formatPrice(p.price)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const QUERIES = ['audio', 'desk', 'lamp', 'home']

function EffectDependency() {
  const [query, setQuery] = useState(QUERIES[0])
  const [stable, setStable] = useState(true)
  const [ticks, setTicks] = useState(0)

  // ✅ Only changes when `query` changes → the child effect re-fetches only when it should.
  const stableFetch = useCallback(() => api.searchProducts(query, { delay: 350 }), [query])
  // ❌ New function every render → the child's effect re-fetches on EVERY parent render.
  const unstableFetch = () => api.searchProducts(query, { delay: 350 })

  return (
    <Demo
      step={4}
      title="Callbacks in effect dependencies"
      description={
        <>
          The child fetches in <code>{'useEffect(…, [fetchResults])'}</code>. With an unstable function, every unrelated
          parent render fires another request.
        </>
      }
      badge={<Badge tone={stable ? 'green' : 'rose'}>{stable ? 'useCallback' : 'inline fn'}</Badge>}
    >
      <div className="row between">
        <Switch checked={stable} onChange={setStable} label="Wrap fetcher in useCallback" />
        <Button variant="secondary" size="sm" icon="refresh" onClick={() => setTicks((t) => t + 1)}>
          Unrelated re-render ({ticks})
        </Button>
      </div>
      <div className="row">
        {QUERIES.map((q) => (
          <button key={q} type="button" className="chip" aria-pressed={q === query} onClick={() => setQuery(q)}>
            {q}
          </button>
        ))}
      </div>
      <ProductResults fetchResults={stable ? stableFetch : unstableFetch} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseCallbackExercise() {
  return (
    <DemoGrid>
      <HandlerIdentity />
      <DepsVsUpdater />
      <UselessWithoutMemo />
      <EffectDependency />
      <Notes
        items={[
          <>
            <code>useCallback(fn, deps)</code> returns the <strong>same function instance</strong> until a dependency changes.
            It caches the function — it does not call it.
          </>,
          <>
            It only matters when something <strong>compares</strong> the function: a <code>memo()</code> child, the deps of{' '}
            <code>useEffect</code>/<code>useMemo</code>, or consumers of a custom hook.
          </>,
          <>
            Passing a stable callback to a <strong>non-memoised</strong> child achieves nothing — the child re-renders with its
            parent anyway.
          </>,
          <>
            Shrink dependencies with the <strong>updater form</strong> (<code>{'setX(prev => …)'}</code>) or{' '}
            <code>dispatch</code> from <code>useReducer</code>, which is always stable.
          </>,
          <>
            Never “lie” about deps to keep a function stable — you get <strong>stale closures</strong>. Let the
            exhaustive-deps lint rule guide you.
          </>,
          <>
            <code>{'useCallback(fn, deps)'}</code> is just <code>{'useMemo(() => fn, deps)'}</code>.
          </>,
          <>
            Custom hooks that return functions should wrap them in <code>useCallback</code> so consumers can safely use them
            as dependencies.
          </>,
          <>
            For effect-only logic that needs the latest values without re-subscribing, React 19’s{' '}
            <code>useEffectEvent</code> is the better tool.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
