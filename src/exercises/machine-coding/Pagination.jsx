import { useEffect, useMemo, useState } from 'react'
import { Badge, Button, Callout, Checklist, Demo, DemoGrid, Icon, Notes, Skeleton, Spinner } from '../../components/ui'
import { api, isAbortError, products } from '../../lib/fakeApi'
import { formatPrice } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* getPageRange — the algorithm interviewers love                              */
/* -------------------------------------------------------------------------- */
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

/**
 * Returns the page buttons to render, e.g. (6, 12) → [1, '…left', 5, 6, 7, '…right', 12]
 * Always shows: first page, last page, the current page and `siblings` pages on each side.
 */
function getPageRange(current, total, siblings = 1) {
  const slots = siblings * 2 + 5 // first + last + current + 2 ellipses
  if (total <= slots) return range(1, total)

  const left = Math.max(current - siblings, 1)
  const right = Math.min(current + siblings, total)
  const showLeftDots = left > 3
  const showRightDots = right < total - 2
  const edgeCount = 3 + 2 * siblings

  if (!showLeftDots && showRightDots) return [...range(1, edgeCount), '…right', total]
  if (showLeftDots && !showRightDots) return [1, '…left', ...range(total - edgeCount + 1, total)]
  return [1, '…left', ...range(left, right), '…right', total]
}

/* -------------------------------------------------------------------------- */
/* <Pagination> — reusable control                                            */
/* -------------------------------------------------------------------------- */
function Pagination({ page, totalPages, onChange, siblings = 1, disabled = false }) {
  const items = getPageRange(page, totalPages, siblings)

  return (
    <nav aria-label="Pagination" className="row" style={{ gap: 6 }}>
      <Button
        variant="secondary"
        size="sm"
        iconOnly
        icon="chevronLeft"
        aria-label="Previous page"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
      />
      {items.map((item) =>
        typeof item === 'number' ? (
          <Button
            key={item}
            size="sm"
            variant={item === page ? 'primary' : 'ghost'}
            aria-current={item === page ? 'page' : undefined}
            aria-label={`Page ${item}`}
            disabled={disabled}
            onClick={() => onChange(item)}
            style={{ minWidth: 34, padding: '0 8px' }}
            className="tabular"
          >
            {item}
          </Button>
        ) : (
          <span key={item} className="subtle" aria-hidden style={{ width: 20, textAlign: 'center' }}>
            …
          </span>
        ),
      )}
      <Button
        variant="secondary"
        size="sm"
        iconOnly
        icon="chevronRight"
        aria-label="Next page"
        disabled={disabled || page >= totalPages}
        onClick={() => onChange(page + 1)}
      />
    </nav>
  )
}

/* -------------------------------------------------------------------------- */
/* 1. Server-side pagination                                                   */
/* -------------------------------------------------------------------------- */
const COLUMNS = '44px minmax(0, 1fr) minmax(0, 130px) 64px'

function ServerPagination() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  // Each response is stored together with the request it answers…
  const [result, setResult] = useState(null)
  const requestKey = `${page}:${limit}`
  // …so "loading" can be *derived* instead of being yet another piece of state.
  const isLoading = result?.key !== requestKey
  const data = result?.data
  const error = result?.error

  useEffect(() => {
    const controller = new AbortController()
    const key = `${page}:${limit}`
    api
      .getPosts({ page, limit, signal: controller.signal })
      .then((data) => setResult({ key, data }))
      .catch((err) => {
        if (!isAbortError(err)) setResult((prev) => ({ key, data: prev?.data, error: err.message }))
      })
    // Clicking quickly through pages aborts the stale requests.
    return () => controller.abort()
  }, [page, limit])

  const from = (page - 1) * limit + 1
  const to = data ? Math.min(page * limit, data.total) : page * limit

  return (
    <Demo
      step={1}
      wide
      title="Server-side pagination"
      description="Only one page is fetched at a time. While the next page loads, the previous rows stay visible (dimmed) instead of flashing a spinner — the “keep previous data” pattern."
      badge={isLoading ? <Spinner size={16} /> : <Badge tone="cyan">page {page}</Badge>}
    >
      <div className="row between">
        <span className="small muted">
          {data ? (
            <>
              Showing <strong>{from}</strong>–<strong>{to}</strong> of <strong>{data.total}</strong> posts
            </>
          ) : (
            'Loading posts…'
          )}
        </span>
        <label className="row-nowrap small muted">
          Rows per page
          <select
            className="select"
            style={{ width: 90, height: 34 }}
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value))
              setPage(1) // a different page size invalidates the current page number
            }}
          >
            {[5, 10, 20].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="panel" style={{ padding: 8 }}>
        <div className="tiny subtle bold" style={{ display: 'grid', gridTemplateColumns: COLUMNS, gap: 12, padding: '6px 14px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          <span>#</span>
          <span>Title</span>
          <span>Author</span>
          <span style={{ textAlign: 'right' }}>Likes</span>
        </div>
        <ul className="list" style={{ opacity: isLoading && data ? 0.45 : 1, transition: 'opacity .2s' }} aria-busy={isLoading}>
          {data
            ? data.items.map((post) => (
                <li key={post.id} className="list-item small" style={{ display: 'grid', gridTemplateColumns: COLUMNS, gap: 12 }}>
                  <span className="mono subtle">{post.id}</span>
                  <span className="truncate">{post.title}</span>
                  <span className="truncate muted">{post.author}</span>
                  <span className="mono" style={{ textAlign: 'right' }}>
                    {post.likes}
                  </span>
                </li>
              ))
            : Array.from({ length: limit }, (_, i) => (
                <li key={i} className="list-item">
                  <Skeleton height={14} />
                </li>
              ))}
        </ul>
      </div>

      {error && (
        <Callout tone="danger" title="Could not load this page">
          {error}
        </Callout>
      )}

      {data && (
        <div className="row center">
          <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. The algorithm, visualised                                                */
/* -------------------------------------------------------------------------- */
function RangePlayground() {
  const [total, setTotal] = useState(20)
  const [current, setCurrent] = useState(10)
  const [siblings, setSiblings] = useState(1)
  const safeCurrent = Math.min(current, total) // derived — no effect needed to "fix" it
  const result = getPageRange(safeCurrent, total, siblings)

  const slider = (label, value, setValue, min, max) => (
    <label className="field">
      <span className="label row between">
        {label} <span className="mono text-violet">{value}</span>
      </span>
      <input type="range" className="range" min={min} max={max} value={value} onChange={(e) => setValue(Number(e.target.value))} />
    </label>
  )

  return (
    <Demo
      step={2}
      title="getPageRange(current, total, siblings)"
      description="A pure function — easy to unit-test and the heart of every pagination question. Drag the sliders and watch the output."
    >
      <div className="grid-3">
        {slider('total', total, setTotal, 1, 50)}
        {slider('current', safeCurrent, setCurrent, 1, total)}
        {slider('siblings', siblings, setSiblings, 0, 3)}
      </div>
      <div className="panel row center" style={{ gap: 6, minHeight: 64 }}>
        {result.map((item) =>
          typeof item === 'number' ? (
            <span key={item} className={item === safeCurrent ? 'chip active' : 'chip'} style={{ minWidth: 34, justifyContent: 'center' }}>
              {item}
            </span>
          ) : (
            <span key={item} className="subtle">
              …
            </span>
          ),
        )}
      </div>
      <pre className="json-view">{JSON.stringify(result)}</pre>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Client-side pagination                                                   */
/* -------------------------------------------------------------------------- */
const PAGE_SIZE = 6
const PRODUCT_CATEGORIES = ['All', ...new Set(products.map((p) => p.category))]

function ClientPagination() {
  const [category, setCategory] = useState('All')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => (category === 'All' ? products : products.filter((p) => p.category === category)), [category])
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <Demo
      step={3}
      title="Client-side pagination"
      description="When the whole dataset is already in memory, pagination is just slice(). Changing the filter resets the page — inside the event handler, not an effect."
    >
      <div className="row" style={{ gap: 6 }}>
        {PRODUCT_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className="chip"
            aria-pressed={c === category}
            onClick={() => {
              setCategory(c)
              setPage(1)
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="grid-2">
        {visible.map((p) => (
          <div key={p.id} className="list-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
            <span className="tiny subtle">{p.category}</span>
            <strong className="small truncate" style={{ maxWidth: '100%' }}>
              {p.name}
            </strong>
            <span className="row-nowrap small" style={{ gap: 6 }}>
              <span className="text-green bold">{formatPrice(p.price)}</span>
              <span className="subtle row-nowrap" style={{ gap: 3 }}>
                <Icon name="star" size={12} /> {p.rating}
              </span>
            </span>
          </div>
        ))}
      </div>
      <div className="row between">
        <span className="tiny subtle">
          {filtered.length} products · page {page}/{totalPages}
        </span>
        <Pagination page={page} totalPages={totalPages} onChange={setPage} siblings={0} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Requirements                                                             */
/* -------------------------------------------------------------------------- */
function Requirements() {
  return (
    <Demo step={4} title="What the interviewer checks" description="Everything below is implemented on this page.">
      <Checklist
        items={[
          'Prev / Next buttons are disabled on the first / last page.',
          'Page numbers collapse into ellipses, always keeping first, last and neighbours of the current page.',
          'The current page is marked with aria-current="page" for assistive tech.',
          'Changing the page size or filter resets to page 1 (in the handler, not an effect).',
          'Stale requests are aborted when the user clicks quickly through pages.',
          'Previous rows stay visible while the next page loads — no layout jump.',
          'Range text: “Showing 11–20 of 120”.',
        ]}
      />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function PaginationExercise() {
  return (
    <DemoGrid>
      <ServerPagination />
      <RangePlayground />
      <ClientPagination />
      <Requirements />
      <Notes
        items={[
          <>
            Keep the page-range logic in a <strong>pure function</strong> (<code>getPageRange</code>) — it is trivial to unit
            test and reuse.
          </>,
          <>
            <strong>Offset</strong> pagination (<code>?page=3&amp;limit=10</code>) allows jumping to any page;{' '}
            <strong>cursor</strong> pagination (<code>?after=abc</code>) is stable when rows are inserted — great for feeds.
          </>,
          <>
            Derive values like <code>totalPages</code>, the “Showing x–y” text and <code>isLoading</code> during render
            instead of syncing them with effects.
          </>,
          <>
            Abort in-flight requests in the effect cleanup so a slow response for page 2 can’t overwrite page 5.
          </>,
          <>
            Reset dependent state (page → 1) in the <strong>event handler</strong> that changes the filter — avoid
            “effect chains”.
          </>,
          <>
            Store the page in the URL (<code>useSearchParams</code>) so it survives refresh and can be shared.
          </>,
          <>
            Libraries like TanStack Query offer <code>placeholderData: keepPreviousData</code> to keep old rows while
            fetching the next page.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
