import { useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Icon, Notes, Skeleton, Spinner, Stat, Switch } from '../../components/ui'
import { useDebounce } from '../../hooks/useDebounce'
import { useFetch } from '../../hooks/useFetch'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useOnClickOutside } from '../../hooks/useOnClickOutside'
import { useToggle } from '../../hooks/useToggle'
import { api } from '../../lib/fakeApi'
import { formatPrice } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. useToggle — every call owns its own, isolated state                      */
/* -------------------------------------------------------------------------- */
const FAQS = [
  {
    q: 'What makes a function a custom hook?',
    a: 'Its name starts with “use” and it calls other hooks. No registration, no magic — just a function.',
  },
  {
    q: 'Do two components using the same hook share state?',
    a: 'No. Every call gets its own isolated state. Hooks share logic, not data — use context or a store to share data.',
  },
  {
    q: 'Can a custom hook return JSX?',
    a: 'It can, but then it is really a component. Hooks usually return values and functions.',
  },
]

function FaqItem({ q, a }) {
  // Each FaqItem calls useToggle → three completely independent booleans.
  const [open, toggle] = useToggle(false)

  return (
    <li className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="row-nowrap between"
        style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left', fontWeight: 600 }}
      >
        <span>{q}</span>
        <Icon name={open ? 'minus' : 'plus'} size={16} />
      </button>
      {open && <p className="small muted fade-in">{a}</p>}
    </li>
  )
}

function ToggleDemo() {
  const [showDetails, toggleDetails] = useToggle(true)

  return (
    <Demo
      step={1}
      title="useToggle"
      description={
        <>
          The smallest useful custom hook: <code>useState</code> + a memoised <code>toggle</code>. Each FAQ row calls it
          separately — opening one never opens another.
        </>
      }
      badge={<Badge tone="violet">{FAQS.length + 1} isolated states</Badge>}
    >
      <div className="panel stack-sm">
        <div className="row between">
          <strong className="small">Release notes</strong>
          <Switch checked={showDetails} onChange={toggleDetails} label={showDetails ? 'Shown' : 'Hidden'} />
        </div>
        {showDetails && (
          <p className="small muted fade-in">
            <code>toggle</code> accepts an optional boolean, so it works both as an <code>onClick</code> handler and as a
            Switch’s <code>onChange(checked)</code> callback.
          </p>
        )}
      </div>
      <ul className="list">
        {FAQS.map((faq) => (
          <FaqItem key={faq.q} {...faq} />
        ))}
      </ul>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. useDebounce + useFetch — hooks compose like functions                    */
/* -------------------------------------------------------------------------- */
function ProductSearch() {
  const [query, setQuery] = useState('')
  const [debounceOn, setDebounceOn] = useState(true)
  const [keystrokes, setKeystrokes] = useState(0)
  const [requests, setRequests] = useState(0)

  const debouncedQuery = useDebounce(query, debounceOn ? 450 : 0)

  // A custom hook consuming the output of another custom hook.
  const { data: results = [], isLoading } = useFetch(
    (signal) => {
      setRequests((n) => n + 1)
      return api.searchProducts(debouncedQuery, { signal })
    },
    [debouncedQuery],
  )

  return (
    <Demo
      step={2}
      title="useDebounce × useFetch"
      description={
        <>
          The request only fires once you stop typing for 450 ms. Turn debouncing off and every keystroke sends (and
          aborts) a request.
        </>
      }
      badge={isLoading ? <Spinner size={16} /> : <Badge tone="cyan">{results.length} results</Badge>}
    >
      <div className="row-nowrap">
        <input
          className="input"
          placeholder="Search products… try “lamp” or “audio”"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setKeystrokes((n) => n + 1)
          }}
          aria-label="Search products"
        />
      </div>
      <Switch checked={debounceOn} onChange={setDebounceOn} label="Debounce (450 ms)" />
      <div className="grid-3">
        <Stat label="keystrokes" value={keystrokes} tone="violet" />
        <Stat label="requests" value={requests} tone={debounceOn ? 'green' : 'rose'} />
        <Stat label="debounced" value={debouncedQuery ? `“${debouncedQuery}”` : '—'} />
      </div>
      <ul className="list" style={{ opacity: isLoading ? 0.55 : 1, transition: 'opacity .2s' }}>
        {results.slice(0, 5).map((product) => (
          <li key={product.id} className="list-item">
            <span className="grow truncate">
              <strong className="small">{product.name}</strong>
              <span className="tiny subtle" style={{ display: 'block' }}>
                {product.category} · ★ {product.rating}
              </span>
            </span>
            <span className="mono small">{formatPrice(product.price)}</span>
          </li>
        ))}
        {!isLoading && results.length === 0 && <li className="tiny subtle">No products match “{debouncedQuery}”.</li>}
      </ul>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. useLocalStorage — state that survives a reload                           */
/* -------------------------------------------------------------------------- */
const ACCENTS = ['violet', 'cyan', 'pink', 'green', 'amber']
const DEFAULT_PREFS = { compact: false, accent: 'violet' }

function PersistedNotes() {
  const [note, setNote, resetNote] = useLocalStorage('rx:demo:note', 'Hooks share logic, not state ✨')
  const [prefs, setPrefs, resetPrefs] = useLocalStorage('rx:demo:prefs', DEFAULT_PREFS)

  return (
    <Demo
      step={3}
      title="useLocalStorage"
      description={
        <>
          Same API as <code>useState</code>, but the value is saved to <code>localStorage</code> and re-read (lazily) on
          the next visit. Reload the page — everything is still here.
        </>
      }
      badge={<Badge tone={prefs.accent} icon="lock">persisted</Badge>}
    >
      <Field label="Scratch note" hint={`${note.length} characters · key: rx:demo:note`}>
        {(id, describedBy) => (
          <textarea
            id={id}
            aria-describedby={describedBy}
            className="textarea"
            rows={prefs.compact ? 2 : 4}
            style={{ minHeight: prefs.compact ? 60 : 96 }}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        )}
      </Field>
      <div className="row">
        {ACCENTS.map((accent) => (
          <button
            key={accent}
            type="button"
            className="chip"
            aria-pressed={prefs.accent === accent}
            onClick={() => setPrefs((prev) => ({ ...prev, accent }))}
          >
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: `var(--${accent})`, flex: 'none' }} />
            {accent}
          </button>
        ))}
      </div>
      <div className="row between">
        <Switch checked={prefs.compact} onChange={(compact) => setPrefs((prev) => ({ ...prev, compact }))} label="Compact editor" />
        <Button
          variant="ghost"
          size="sm"
          icon="refresh"
          onClick={() => {
            resetNote()
            resetPrefs()
          }}
        >
          Reset
        </Button>
      </div>
      <Callout tone="info">Open this page in a second tab and edit the note — the hook listens to the <code>storage</code> event and syncs tabs.</Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. useFetch — loading / error / retry in one line                           */
/* -------------------------------------------------------------------------- */
function UsersDirectory() {
  const [flaky, setFlaky] = useState(false)

  // `flaky` is deliberately NOT a dependency: useFetch reads the latest fetcher through an
  // Effect Event, so the new failure rate applies the next time you press “Refetch”.
  const { data: people, error, status, isLoading, refetch } = useFetch(
    (signal) => api.getUsers({ signal, delay: 900, failRate: flaky ? 0.6 : 0 }),
    [],
  )

  const tone = status === 'success' ? 'green' : status === 'error' ? 'rose' : 'amber'

  return (
    <Demo
      step={4}
      title="useFetch"
      description="Loading, error, stale data, abort-on-unmount and retry — wrapped once, reused everywhere."
      badge={<Badge tone={tone}>{status}</Badge>}
    >
      <div className="row between">
        <Switch checked={flaky} onChange={setFlaky} label="Flaky server (60% fail)" />
        <Button variant="secondary" size="sm" icon="refresh" loading={isLoading} onClick={refetch}>
          Refetch
        </Button>
      </div>

      {error && (
        <Callout tone="danger" title="Request failed">
          {error.message}.{' '}
          <Button variant="ghost" size="sm" onClick={refetch}>
            Retry
          </Button>
        </Callout>
      )}

      {!people && isLoading ? (
        <div className="stack-sm">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={52} radius={12} />
          ))}
        </div>
      ) : (
        <ul className="list" style={{ opacity: isLoading ? 0.5 : 1, transition: 'opacity .2s', maxHeight: 280, overflowY: 'auto' }}>
          {(people ?? []).map((person) => (
            <li key={person.id} className="list-item">
              <span className="avatar" style={{ '--tone': `var(--${person.tone})` }}>
                {person.initials}
              </span>
              <span className="grow truncate">
                <strong className="small">{person.name}</strong>
                <span className="tiny subtle" style={{ display: 'block' }}>
                  {person.role} · {person.city}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. useOnClickOutside — a dropdown that closes itself                         */
/* -------------------------------------------------------------------------- */
const SORTS = [
  { value: 'newest', label: 'Newest first', icon: 'clock' },
  { value: 'popular', label: 'Most popular', icon: 'heart' },
  { value: 'rating', label: 'Top rated', icon: 'star' },
  { value: 'price', label: 'Lowest price', icon: 'filter' },
]

function SortDropdown() {
  const [open, toggle] = useToggle(false)
  const [sort, setSort] = useState('popular')
  const [outsideClicks, setOutsideClicks] = useState(0)
  const wrapperRef = useRef(null)

  // Only listens while the menu is open (third argument) — no idle global listeners.
  useOnClickOutside(
    wrapperRef,
    () => {
      toggle(false)
      setOutsideClicks((n) => n + 1)
    },
    open,
  )

  const current = SORTS.find((s) => s.value === sort)

  return (
    <Demo
      step={5}
      title="useOnClickOutside"
      description="Clicking anywhere outside the menu closes it. Composes with useToggle — two hooks, zero duplicated logic."
      badge={<Badge tone={open ? 'green' : 'slate'}>{open ? 'open' : 'closed'}</Badge>}
    >
      <div className="panel" style={{ minHeight: 240 }}>
        <div
          ref={wrapperRef}
          style={{ position: 'relative', display: 'inline-block' }}
          onKeyDown={(e) => e.key === 'Escape' && toggle(false)}
        >
          <Button variant="secondary" icon={current.icon} iconRight="chevronDown" onClick={toggle} aria-haspopup="menu" aria-expanded={open}>
            Sort: {current.label}
          </Button>
          {open && (
            <div
              role="menu"
              className="glass pop"
              style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, zIndex: 20, minWidth: 230, padding: 6, borderRadius: 14 }}
            >
              {SORTS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={option.value === sort}
                  className="btn btn-ghost"
                  style={{ width: '100%', justifyContent: 'flex-start' }}
                  onClick={() => {
                    setSort(option.value)
                    toggle(false)
                  }}
                >
                  <Icon name={option.icon} size={16} />
                  {option.label}
                  {option.value === sort && <Icon name="check" size={16} style={{ marginLeft: 'auto' }} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="grid-2">
        <Stat label="sorted by" value={current.label} tone="violet" />
        <Stat label="outside clicks" value={outsideClicks} tone="cyan" />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 6. useMediaQuery — CSS media queries, live in JS                            */
/* -------------------------------------------------------------------------- */
const QUERIES = [
  { label: 'Prefers dark scheme', query: '(prefers-color-scheme: dark)' },
  { label: 'Reduced motion', query: '(prefers-reduced-motion: reduce)' },
  { label: 'Portrait orientation', query: '(orientation: portrait)' },
  { label: 'Hover-capable pointer', query: '(hover: hover)' },
  { label: 'High-DPI screen', query: '(min-resolution: 2dppx)' },
]

// Hooks can’t be called in a loop — so each row is its own component that calls the hook once.
function QueryRow({ label, query }) {
  const matches = useMediaQuery(query)
  return (
    <li className="list-item">
      <span className="grow truncate">
        <strong className="small">{label}</strong>
        <span className="tiny subtle mono" style={{ display: 'block' }}>
          {query}
        </span>
      </span>
      <Badge tone={matches ? 'green' : 'slate'}>{String(matches)}</Badge>
    </li>
  )
}

function MediaQueryDemo() {
  const isMobile = useMediaQuery('(max-width: 640px)')
  const isTablet = useMediaQuery('(min-width: 641px) and (max-width: 1024px)')
  const device = isMobile ? 'Mobile' : isTablet ? 'Tablet' : 'Desktop'

  return (
    <Demo
      step={6}
      title="useMediaQuery"
      description={
        <>
          Built on <code>useSyncExternalStore</code>. Resize the window or switch your OS theme — the values update live,
          without a resize listener in sight.
        </>
      }
      badge={<Badge tone="pink" icon="eye">{device}</Badge>}
    >
      <div className="grid-3">
        <Stat label="≤ 640px" value={isMobile ? 'yes' : 'no'} tone={isMobile ? 'green' : undefined} />
        <Stat label="641–1024px" value={isTablet ? 'yes' : 'no'} tone={isTablet ? 'green' : undefined} />
        <Stat label="≥ 1025px" value={!isMobile && !isTablet ? 'yes' : 'no'} tone={!isMobile && !isTablet ? 'green' : undefined} />
      </div>
      <ul className="list">
        {QUERIES.map((q) => (
          <QueryRow key={q.query} {...q} />
        ))}
      </ul>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function CustomHooksExercise() {
  return (
    <DemoGrid>
      <ToggleDemo />
      <ProductSearch />
      <PersistedNotes />
      <UsersDirectory />
      <SortDropdown />
      <MediaQueryDemo />
      <Notes
        items={[
          <>
            A custom hook is just a function whose name starts with <code>use</code> and that calls other hooks. The prefix
            lets React’s linter enforce the <strong>Rules of Hooks</strong> inside it.
          </>,
          <>
            <strong>Rules of Hooks:</strong> call hooks only at the top level of components or other hooks — never inside
            conditions, loops, nested functions or after an early return.
          </>,
          <>
            Hooks share <strong>logic, not state</strong>. Every call creates its own isolated state; to share data, lift
            state up, use context or an external store.
          </>,
          <>
            Hooks <strong>compose</strong>: <code>useDebounce</code> feeds <code>useFetch</code>, <code>useToggle</code>{' '}
            powers the dropdown. Small focused hooks beat one giant hook.
          </>,
          <>
            Return a stable API: memoise returned functions with <code>useCallback</code> so consumers can safely put them
            in dependency arrays or pass them to <code>React.memo</code> children.
          </>,
          <>
            Use <code>useDebugValue</code> to label a hook’s state in React DevTools — great for shared library hooks.
          </>,
          <>
            Extract a hook when logic is <strong>repeated</strong> or when it hides an effect behind an intention-revealing
            name (<code>useOnlineStatus</code> vs a raw <code>useEffect</code>).
          </>,
          <>
            Effects inside hooks still need cleanup — abort requests, remove listeners and clear timers, or the hook leaks
            when the component unmounts.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
