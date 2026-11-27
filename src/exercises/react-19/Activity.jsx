import { Activity, Suspense, use, useEffect, useEffectEvent, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, LogPanel, Notes, Segmented, Skeleton } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { api } from '../../lib/fakeApi'

const TABS = [
  { value: 'timer', label: 'Timer', icon: 'clock' },
  { value: 'draft', label: 'Draft', icon: 'file' },
]

/* -------------------------------------------------------------------------- */
/* Shared tab contents                                                         */
/* -------------------------------------------------------------------------- */

/** A component with BOTH state (seconds) and an effect (the interval). */
function TimerPanel({ log, onTick }) {
  const [seconds, setSeconds] = useState(0)
  const handleTick = useEffectEvent(() => onTick?.()) // always calls the latest onTick

  useEffect(() => {
    log('▶ effect setup — interval started', 'green')
    const id = setInterval(() => {
      setSeconds((s) => s + 1)
      handleTick()
    }, 1000)
    return () => {
      clearInterval(id)
      log('■ cleanup — interval cleared', 'amber')
    }
  }, [log])

  return (
    <div className="panel" style={{ textAlign: 'center' }}>
      <div className="big-number mono" style={{ fontSize: 44 }}>
        {seconds}s
      </div>
      <p className="tiny subtle">time this timer has been ticking</p>
    </div>
  )
}

/** A component with only local state (a draft). */
function DraftPanel() {
  const [draft, setDraft] = useState('')
  return (
    <textarea
      className="textarea"
      placeholder="Type a draft, switch to the Timer tab, then come back…"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      aria-label="Draft"
    />
  )
}

/* -------------------------------------------------------------------------- */
/* 1. Conditional rendering — unmounts, state is lost                          */
/* -------------------------------------------------------------------------- */
function ConditionalTabs() {
  const [tab, setTab] = useState('timer')
  const { logs, log, clear } = useLogs()

  return (
    <Demo
      step={1}
      title="Conditional rendering"
      description={
        <>
          <code>{"{tab === 'timer' ? <Timer/> : <Draft/>}"}</code> unmounts the hidden tab. Effects are cleaned up — but
          the timer value and your draft are <strong>destroyed</strong>.
        </>
      }
      badge={<Badge tone="rose">state lost</Badge>}
    >
      <Segmented options={TABS} value={tab} onChange={setTab} ariaLabel="Conditional tabs" />
      {tab === 'timer' ? <TimerPanel log={log} /> : <DraftPanel />}
      <LogPanel logs={logs} onClear={clear} height={110} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. CSS hiding — state kept, but effects keep running                        */
/* -------------------------------------------------------------------------- */
function CssHiddenTabs() {
  const [tab, setTab] = useState('timer')
  const { logs, log, clear } = useLogs()

  return (
    <Demo
      step={2}
      title="Hiding with CSS"
      description={
        <>
          Rendering both tabs and toggling the <code>hidden</code> attribute keeps state, but the hidden timer’s interval
          <strong> keeps running</strong> in the background.
        </>
      }
      badge={<Badge tone="amber">effects keep running</Badge>}
    >
      <Segmented options={TABS} value={tab} onChange={setTab} ariaLabel="CSS hidden tabs" />
      <div hidden={tab !== 'timer'}>
        <TimerPanel
          log={log}
          onTick={() => {
            if (tab !== 'timer') log('⏱ tick… still running while hidden', 'rose')
          }}
        />
      </div>
      <div hidden={tab !== 'draft'}>
        <DraftPanel />
      </div>
      <LogPanel logs={logs} onClear={clear} height={110} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. <Activity> — state kept AND effects paused                               */
/* -------------------------------------------------------------------------- */
function ActivityTabs() {
  const [tab, setTab] = useState('timer')
  const { logs, log, clear } = useLogs()

  return (
    <Demo
      step={3}
      title="<Activity mode>"
      description={
        <>
          A hidden <code>{'<Activity>'}</code> keeps state and DOM, but <strong>cleans up its effects</strong> — the timer
          pauses and resumes exactly where it stopped. Your draft survives too.
        </>
      }
      badge={<Badge tone="green">best of both</Badge>}
    >
      <Segmented options={TABS} value={tab} onChange={setTab} ariaLabel="Activity tabs" />
      <Activity mode={tab === 'timer' ? 'visible' : 'hidden'}>
        <TimerPanel log={log} />
      </Activity>
      <Activity mode={tab === 'draft' ? 'visible' : 'hidden'}>
        <DraftPanel />
      </Activity>
      <LogPanel logs={logs} onClear={clear} height={110} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Pre-rendering a hidden tab                                               */
/* -------------------------------------------------------------------------- */
const postsCache = new Map()

// Suspense-friendly data source: the same key always returns the same promise.
function fetchPostsOnce(key) {
  if (!postsCache.has(key)) postsCache.set(key, api.getPosts({ page: 1, limit: 4, delay: 1800 }))
  return postsCache.get(key)
}

function PostsList({ cacheKey }) {
  const { items } = use(fetchPostsOnce(cacheKey))
  return (
    <ul className="list fade-in">
      {items.map((post) => (
        <li key={post.id} className="list-item">
          <span className="avatar" data-tone={post.tone} style={{ width: 30, height: 30, fontSize: 11 }}>
            #{post.id}
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="small bold truncate">{post.title}</div>
            <div className="tiny subtle">
              {post.author} · {post.readMinutes} min read
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function PostsSkeleton() {
  return (
    <div className="stack-sm">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} height={46} radius={12} />
      ))}
    </div>
  )
}

function Overview() {
  return (
    <div className="panel small muted" style={{ minHeight: 120 }}>
      You are on the overview. Wait ~2 seconds, then open <strong>Posts</strong>.
    </div>
  )
}

const PRERENDER_TABS = [
  { value: 'overview', label: 'Overview', icon: 'home' },
  { value: 'posts', label: 'Posts', icon: 'book' },
]

function PrerenderDemo() {
  const [tab, setTab] = useState('overview')
  const [round, setRound] = useState(0)

  function reset() {
    setTab('overview')
    setRound((r) => r + 1) // new cache keys → both columns start from scratch
  }

  return (
    <Demo
      wide
      step={4}
      title="Pre-render the next tab"
      description={
        <>
          Content inside a hidden <code>{'<Activity>'}</code> still renders in the background at low priority, so
          Suspense-based data (<code>use(promise)</code>) starts loading <strong>before</strong> the user opens the tab.
        </>
      }
    >
      <div className="row between">
        <Segmented options={PRERENDER_TABS} value={tab} onChange={setTab} ariaLabel="Pre-render tabs" />
        <Button variant="ghost" size="sm" icon="refresh" onClick={reset}>
          Reset demo
        </Button>
      </div>
      <div className="grid-2">
        <div className="stack-sm">
          <div className="row between">
            <strong className="small">Conditional</strong>
            <Badge tone="slate">fetches on reveal</Badge>
          </div>
          {tab === 'overview' ? (
            <Overview />
          ) : (
            <Suspense fallback={<PostsSkeleton />}>
              <PostsList cacheKey={`conditional-${round}`} />
            </Suspense>
          )}
        </div>
        <div className="stack-sm">
          <div className="row between">
            <strong className="small mono">{'<Activity>'}</strong>
            <Badge tone="green">pre-rendered</Badge>
          </div>
          <Activity mode={tab === 'overview' ? 'visible' : 'hidden'}>
            <Overview />
          </Activity>
          <Activity mode={tab === 'posts' ? 'visible' : 'hidden'}>
            <Suspense fallback={<PostsSkeleton />}>
              <PostsList cacheKey={`activity-${round}`} />
            </Suspense>
          </Activity>
        </div>
      </div>
      <Callout tone="info" title="This page uses it too">
        The Playground / Source code switch at the top of every exercise wraps the playground in{' '}
        <code>{'<Activity>'}</code> (see <code>src/pages/ExercisePage.jsx</code>). Open the source and come back: every
        demo keeps its state.
      </Callout>
      <Callout tone="warning">
        Effects do not run while hidden, so data fetched in <code>useEffect</code> is <strong>not</strong> pre-loaded —
        only Suspense-enabled sources are.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function ActivityExercise() {
  return (
    <DemoGrid>
      <ConditionalTabs />
      <CssHiddenTabs />
      <ActivityTabs />
      <PrerenderDemo />
      <Notes
        items={[
          <>
            <code>{'<Activity mode="visible | hidden">'}</code> hides its children with <code>display: none</code> while{' '}
            <strong>preserving their state and DOM</strong>.
          </>,
          <>
            When hidden, React <strong>cleans up effects</strong> (like an unmount) and re-runs them when visible again —
            timers and subscriptions pause automatically.
          </>,
          <>
            Compare: conditional rendering destroys state; CSS hiding keeps state but leaves effects running and
            re-renders at full priority.
          </>,
          <>
            Hidden trees still re-render when their props change, but at <strong>low priority</strong>, so they never block
            the visible UI.
          </>,
          <>
            <strong>Pre-rendering:</strong> content that starts hidden is rendered in the background, so Suspense data and
            code (<code>use</code>, <code>lazy</code>) load before the user gets there.
          </>,
          <>
            Effect-based fetching is <strong>not</strong> pre-rendered — effects only run once the Activity becomes
            visible.
          </>,
          <>
            Typical uses: tabs, sidebars, back/forward navigation, “likely next” screens and keep-alive panels.
          </>,
          <>
            Correct effect <strong>cleanup</strong> matters even more with Activity. Stable since React 19.2 (formerly{' '}
            <code>unstable_Activity</code> / Offscreen).
          </>,
        ]}
      />
    </DemoGrid>
  )
}
