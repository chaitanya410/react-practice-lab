import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  Badge,
  Button,
  Callout,
  Checklist,
  Demo,
  DemoGrid,
  Icon,
  LogPanel,
  Notes,
  Skeleton,
  Stat,
  Switch,
} from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { api, isAbortError } from '../../lib/fakeApi'

/* -------------------------------------------------------------------------- */
/* useInfiniteList — the reusable data part of the problem                     */
/* -------------------------------------------------------------------------- */
const INITIAL = { items: [], page: 0, hasMore: true, status: 'idle', error: null }

function useInfiniteList(fetchPage) {
  const [state, setState] = useState(INITIAL)
  // The AbortController of the request in flight. It doubles as a "loading" guard,
  // because an observer can fire several times before React re-renders.
  const inFlight = useRef(null)

  const loadMore = useCallback(async () => {
    if (inFlight.current || !state.hasMore) return
    const controller = new AbortController()
    inFlight.current = controller
    setState((s) => ({ ...s, status: 'loading', error: null }))

    try {
      const res = await fetchPage(state.page + 1, controller.signal)
      setState((s) => ({
        // De-duplicate by id — defensive against overlapping pages from a real API.
        items: [...s.items, ...res.items.filter((item) => !s.items.some((x) => x.id === item.id))],
        page: res.page,
        hasMore: res.hasMore,
        status: 'idle',
        error: null,
      }))
    } catch (error) {
      if (!isAbortError(error)) setState((s) => ({ ...s, status: 'error', error: error.message }))
    } finally {
      if (inFlight.current === controller) inFlight.current = null
    }
  }, [fetchPage, state.page, state.hasMore])

  const reset = useCallback(() => {
    inFlight.current?.abort()
    inFlight.current = null
    setState(INITIAL)
  }, [])

  // Abort the pending request when the component unmounts.
  useEffect(() => () => inFlight.current?.abort(), [])

  return { ...state, loadMore, reset }
}

/* -------------------------------------------------------------------------- */
/* useOnVisible — IntersectionObserver wrapper for the "sentinel" element      */
/* -------------------------------------------------------------------------- */
function useOnVisible(onVisible, { rootRef, enabled, rootMargin = '120px', resubscribeKey }) {
  const sentinelRef = useRef(null)

  // useEffectEvent: always calls the latest `onVisible` without re-creating the observer.
  const handleVisible = useEffectEvent(onVisible)

  useEffect(() => {
    if (!enabled || !sentinelRef.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) handleVisible()
      },
      { root: rootRef?.current ?? null, rootMargin },
    )
    observer.observe(sentinelRef.current)
    return () => observer.disconnect()
    // `resubscribeKey` (the item count) re-creates the observer after each page, so if the
    // sentinel is *still* visible (short pages) it fires again instead of getting stuck.
  }, [enabled, rootMargin, rootRef, resubscribeKey])

  return sentinelRef
}

/* -------------------------------------------------------------------------- */
/* Presentational pieces                                                       */
/* -------------------------------------------------------------------------- */
function PostRow({ post }) {
  return (
    <li className="list-item fade-in" style={{ alignItems: 'flex-start' }}>
      <span className="avatar" data-tone={post.tone}>
        {post.author
          .split(' ')
          .map((p) => p[0])
          .join('')}
      </span>
      <div className="grow">
        <div className="row between" style={{ gap: 6 }}>
          <strong className="truncate" style={{ maxWidth: '75%' }}>
            {post.title}
          </strong>
          <span className="tiny subtle mono">#{post.id}</span>
        </div>
        <p className="small muted">{post.body}</p>
        <div className="row tiny subtle" style={{ marginTop: 6, gap: 12 }}>
          <span className="badge" data-tone={post.tone}>
            {post.tag}
          </span>
          <span className="row-nowrap" style={{ gap: 4 }}>
            <Icon name="heart" size={13} /> {post.likes}
          </span>
          <span className="row-nowrap" style={{ gap: 4 }}>
            <Icon name="clock" size={13} /> {post.readMinutes} min
          </span>
        </div>
      </div>
    </li>
  )
}

function RowSkeleton() {
  return (
    <li className="list-item">
      <Skeleton width={36} height={36} radius={12} />
      <div className="grow stack-sm">
        <Skeleton width="60%" height={13} />
        <Skeleton width="90%" height={11} />
      </div>
    </li>
  )
}

/* -------------------------------------------------------------------------- */
/* 1. Infinite feed                                                            */
/* -------------------------------------------------------------------------- */
function InfiniteFeed() {
  const [simulateErrors, setSimulateErrors] = useState(false)
  const [requests, setRequests] = useState(0)
  const { logs, log, clear } = useLogs()
  const scrollRef = useRef(null)

  const fetchPage = useCallback(
    async (page, signal) => {
      setRequests((n) => n + 1)
      log(`GET /posts?page=${page}&limit=10`, 'cyan')
      const res = await api.getPosts({ page, limit: 10, signal })
      if (simulateErrors && Math.random() < 0.5) {
        log(`✗ page ${page} failed (simulated 503)`, 'rose')
        throw new Error('Service unavailable (503). Please retry.')
      }
      log(`✓ page ${page}/${res.totalPages} → ${res.items.length} posts`, 'green')
      return res
    },
    [simulateErrors, log],
  )

  const { items, page, hasMore, status, error, loadMore, reset } = useInfiniteList(fetchPage)

  const sentinelRef = useOnVisible(
    () => {
      log('👀 sentinel is visible → loadMore()', 'violet')
      loadMore()
    },
    { rootRef: scrollRef, enabled: hasMore && status !== 'error', resubscribeKey: items.length },
  )

  return (
    <Demo
      step={1}
      wide
      title="Infinite feed with IntersectionObserver"
      description="An invisible sentinel sits after the last item. When it scrolls into view (plus a 120px head start via rootMargin), the next page is requested."
      badge={<Badge tone={hasMore ? 'cyan' : 'green'}>{hasMore ? `page ${page}` : 'all loaded'}</Badge>}
    >
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div ref={scrollRef} className="panel" style={{ height: 460, overflowY: 'auto', padding: 10 }}>
          <ul className="list">
            {items.map((post) => (
              <PostRow key={post.id} post={post} />
            ))}
            {status === 'loading' && (
              <>
                <RowSkeleton />
                <RowSkeleton />
                <RowSkeleton />
              </>
            )}
          </ul>

          {status === 'error' && (
            <div className="stack" style={{ marginTop: 10 }}>
              <Callout tone="danger" title="Could not load more posts">
                {error}
              </Callout>
              <Button variant="secondary" icon="refresh" onClick={loadMore}>
                Retry
              </Button>
            </div>
          )}

          {!hasMore && (
            <p className="tiny subtle" style={{ textAlign: 'center', padding: 14 }}>
              🎉 You’ve reached the end — {items.length} posts loaded.
            </p>
          )}

          {/* The sentinel: 1px tall, watched by the IntersectionObserver. */}
          <div ref={sentinelRef} style={{ height: 1 }} aria-hidden />
        </div>

        <div className="stack">
          <div className="grid-3">
            <Stat label="loaded" value={items.length} tone="violet" />
            <Stat label="pages" value={page} tone="cyan" />
            <Stat label="requests" value={requests} tone="amber" />
          </div>
          <div className="row between">
            <Switch checked={simulateErrors} onChange={setSimulateErrors} label="Simulate flaky network" />
            <Button
              variant="ghost"
              size="sm"
              icon="refresh"
              onClick={() => {
                reset()
                clear()
                setRequests(0)
                scrollRef.current?.scrollTo({ top: 0 })
              }}
            >
              Reset feed
            </Button>
          </div>
          <LogPanel logs={logs} onClear={clear} height={300} title="network" />
        </div>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Load-more button — same hook, no observer                                */
/* -------------------------------------------------------------------------- */
function LoadMoreList() {
  const fetchPage = useCallback((page, signal) => api.getPosts({ page, limit: 4, signal }), [])
  const { items, hasMore, status, error, loadMore } = useInfiniteList(fetchPage)

  // Load the first page on mount. Wrapping loadMore in an effect event means the effect
  // has no reactive dependencies, so it runs exactly once.
  const loadFirstPage = useEffectEvent(() => loadMore())
  useEffect(() => {
    loadFirstPage()
  }, [])

  return (
    <Demo
      step={2}
      title="“Load more” button variant"
      description="The same useInfiniteList hook powers a manual button — the accessible fallback that keyboard and screen-reader users (and footers!) appreciate."
    >
      <ul className="list">
        {items.map((post) => (
          <li key={post.id} className="list-item small">
            <span className="avatar" data-tone={post.tone} style={{ width: 28, height: 28, fontSize: 11 }}>
              {post.id}
            </span>
            <span className="truncate grow">{post.title}</span>
          </li>
        ))}
        {status === 'loading' && <RowSkeleton />}
      </ul>
      {error && <Callout tone="danger">{error}</Callout>}
      <Button variant="secondary" loading={status === 'loading'} disabled={!hasMore} onClick={loadMore} icon="chevronDown">
        {hasMore ? `Load more (${items.length} shown)` : 'No more posts'}
      </Button>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Interview requirements                                                   */
/* -------------------------------------------------------------------------- */
function Requirements() {
  return (
    <Demo
      step={3}
      title="What the interviewer checks"
      description="A solid answer covers more than “fetch on scroll”. Every item below is implemented above."
    >
      <Checklist
        items={[
          'Next page loads automatically when the sentinel enters the viewport (IntersectionObserver, not scroll events).',
          'No duplicate requests: an in-flight guard (ref) blocks concurrent loads.',
          'Loading skeletons while fetching, and an explicit end-of-list message.',
          'Errors are shown with a Retry button and the observer pauses while in error.',
          'The observer is re-created after each page, so short pages never get stuck.',
          'Pending requests are aborted on unmount / reset with AbortController.',
          'Items are de-duplicated by id when pages overlap.',
          'A “Load more” button fallback for accessibility.',
        ]}
      />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function InfiniteScrollExercise() {
  return (
    <DemoGrid>
      <InfiniteFeed />
      <LoadMoreList />
      <Requirements />
      <Notes
        items={[
          <>
            <code>IntersectionObserver</code> is asynchronous and off the main thread — far cheaper than a{' '}
            <code>scroll</code> listener that calls <code>getBoundingClientRect</code> on every frame.
          </>,
          <>
            Observe a <strong>sentinel</strong> element after the list; use <code>rootMargin</code> to start loading
            before the user actually hits the bottom.
          </>,
          <>
            Pass the scroll container as <code>root</code> when the list scrolls inside a box rather than the window.
          </>,
          <>
            Guard against duplicate loads with a <strong>ref</strong> — state updates are async, so a state flag alone
            can let two requests slip through.
          </>,
          <>
            <code>useEffectEvent</code> lets the observer callback read the latest <code>loadMore</code> without
            re-subscribing on every render.
          </>,
          <>
            Always <strong>disconnect</strong> the observer and <strong>abort</strong> pending requests in cleanup.
          </>,
          <>
            For thousands of rows, combine infinite loading with <strong>virtualisation</strong> (TanStack Virtual,
            react-window) so the DOM stays small.
          </>,
          <>
            In production, <code>useInfiniteQuery</code> from TanStack Query handles caching, retries and page params for
            you.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
