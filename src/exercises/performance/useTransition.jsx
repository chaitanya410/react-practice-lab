import { memo, startTransition, useMemo, useState, useTransition } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Notes, Spinner, Stat, Switch } from '../../components/ui'
import { slowDown } from '../../lib/utils'

/* ---------------------------------- data ---------------------------------- */
const ADJECTIVES = ['Swift', 'Lazy', 'Brave', 'Calm', 'Eager', 'Fancy', 'Gentle', 'Happy', 'Jolly', 'Kind', 'Lively', 'Mighty', 'Nimble', 'Proud', 'Quiet', 'Rapid']
const ANIMALS = ['Falcon', 'Otter', 'Panda', 'Tiger', 'Koala', 'Lynx', 'Heron', 'Bison', 'Gecko', 'Raven', 'Moose', 'Viper', 'Whale', 'Yak', 'Zebra', 'Cobra']
const NAMES = Array.from(
  { length: 5000 },
  (_, i) => `${ADJECTIVES[i % ADJECTIVES.length]} ${ANIMALS[(i * 7 + 3) % ANIMALS.length]} ${i + 1}`,
)

/*
 * Each row burns a little CPU on purpose. Because the work is split across MANY small
 * components, React can pause between them during a transition and handle a click or a
 * keystroke first. One giant component doing all the work could not be interrupted.
 */
const SlowRow = memo(function SlowRow({ text, cost = 0.6 }) {
  slowDown(cost)
  return (
    <li className="list-item small" style={{ padding: '6px 12px' }}>
      {text}
    </li>
  )
})

const SlowRows = memo(function SlowRows({ items, cost }) {
  return (
    <ul className="list" style={{ maxHeight: 240, overflowY: 'auto', gap: 4 }}>
      {items.map((text) => (
        <SlowRow key={text} text={text} cost={cost} />
      ))}
    </ul>
  )
})

/* -------------------------------------------------------------------------- */
/* 1. Slow tab — with and without a transition                                */
/* -------------------------------------------------------------------------- */
const TABS = [
  { id: 'about', label: 'About' },
  { id: 'posts', label: 'Posts (slow)' },
  { id: 'contact', label: 'Contact' },
]

function AboutTab() {
  return (
    <p className="muted small">
      Welcome! Click <strong>Posts</strong> — it renders 300 deliberately slow rows (~1ms each). Then immediately click{' '}
      <strong>Contact</strong>.
    </p>
  )
}

function PostsTab() {
  const posts = NAMES.slice(0, 300).map((name, i) => `Post #${i + 1} · ${name}`)
  return <SlowRows items={posts} cost={1} />
}

function ContactTab() {
  return (
    <div className="stack-sm small muted">
      <span>📮 hello@react-exercise.dev</span>
      <span>📍 Pune, India</span>
    </div>
  )
}

function SlowTabs() {
  const [withTransition, setWithTransition] = useState(true)
  const [tab, setTab] = useState('about')
  const [isPending, startTabTransition] = useTransition()

  function selectTab(next) {
    if (withTransition) {
      // Non-urgent: React renders the new tab in the background and can abandon it
      // if you click another tab before it finishes.
      startTabTransition(() => setTab(next))
    } else {
      // Urgent: React must finish the whole slow render before it can react to anything else.
      setTab(next)
    }
  }

  return (
    <Demo
      step={1}
      title="Interruptible tab switch"
      description={
        <>
          Wrapping <code>setTab</code> in <code>startTransition</code> marks the update as non-urgent. Without it, the page
          freezes until the slow tab has fully rendered.
        </>
      }
      badge={<Badge tone={withTransition ? 'green' : 'rose'}>{withTransition ? 'transition' : 'blocking'}</Badge>}
    >
      <Switch checked={withTransition} onChange={setWithTransition} label="Use startTransition" />
      <div className="row">
        {TABS.map((t) => (
          <button key={t.id} type="button" className="chip" aria-pressed={tab === t.id} onClick={() => selectTab(t.id)}>
            {t.label}
          </button>
        ))}
        {isPending && (
          <span className="row-nowrap tiny subtle" style={{ gap: 8 }}>
            <Spinner size={14} /> rendering in background…
          </span>
        )}
      </div>
      {/* isPending keeps the OLD tab on screen — we just dim it as feedback. */}
      <div className="panel" style={{ opacity: isPending ? 0.5 : 1, transition: 'opacity 0.2s' }}>
        {tab === 'about' && <AboutTab />}
        {tab === 'posts' && <PostsTab />}
        {tab === 'contact' && <ContactTab />}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Big filtered list — urgent input, non-urgent list                       */
/* -------------------------------------------------------------------------- */
function FilterList() {
  const [text, setText] = useState('') // urgent: what the input shows
  const [filter, setFilter] = useState('') // non-urgent: what the heavy list uses
  const [withTransition, setWithTransition] = useState(true)
  const [isPending, startFilterTransition] = useTransition()

  function onChange(event) {
    const value = event.target.value
    setText(value) // always urgent, so typing is never delayed
    if (withTransition) startFilterTransition(() => setFilter(value))
    else setFilter(value)
  }

  // useMemo keeps the same array reference during the urgent render, so the
  // memoised <SlowRows> skips re-rendering until the transition delivers a new filter.
  const matches = useMemo(() => {
    const q = filter.trim().toLowerCase()
    return q ? NAMES.filter((name) => name.toLowerCase().includes(q)) : NAMES
  }, [filter])

  return (
    <Demo
      step={2}
      title="Responsive filtering of 5,000 items"
      description={
        <>
          Split state in two: the input value updates <strong>urgently</strong>, the filter used by the slow list updates
          inside a <strong>transition</strong>. Type fast — e.g. “swift tiger”.
        </>
      }
      badge={isPending ? <Badge tone="amber" icon="clock">isPending</Badge> : <Badge tone="green">idle</Badge>}
    >
      <div className="row between">
        <Switch checked={withTransition} onChange={setWithTransition} label="Use startTransition" />
        {isPending && <Spinner size={16} />}
      </div>
      <input className="input" placeholder="Filter animals…" value={text} onChange={onChange} aria-label="Filter" />
      <div className="grid-2">
        <Stat label="input value" value={text || '—'} tone="cyan" />
        <Stat label="matches" value={matches.length.toLocaleString()} tone="violet" />
      </div>
      <div style={{ opacity: isPending ? 0.5 : 1, transition: 'opacity 0.2s' }}>
        <SlowRows items={matches.slice(0, 250)} cost={0.6} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Standalone startTransition                                              */
/* -------------------------------------------------------------------------- */
const Swatch = memo(function Swatch({ hue }) {
  slowDown(0.5)
  return <span style={{ aspectRatio: '1', borderRadius: 6, background: `hsl(${hue} 75% 60%)` }} />
})

// A plain function — no hooks are allowed here, but the standalone startTransition works anywhere
// (stores, routers, utilities). The trade-off: there is no isPending flag.
function shuffleInBackground(setSeed) {
  startTransition(() => setSeed((seed) => seed + 1))
}

function StandaloneTransition() {
  const [seed, setSeed] = useState(1)
  const [clicks, setClicks] = useState(0)
  const hues = useMemo(() => Array.from({ length: 400 }, (_, i) => (i * 13 + seed * 47) % 360), [seed])

  return (
    <Demo
      step={3}
      title="Standalone startTransition"
      description={
        <>
          <code>import {'{ startTransition }'} from &apos;react&apos;</code> works outside components and hooks. Use it when
          you cannot call <code>useTransition</code> and don’t need <code>isPending</code>.
        </>
      }
      badge={<Badge tone="slate">no isPending</Badge>}
    >
      <div className="row">
        <Button icon="refresh" onClick={() => shuffleInBackground(setSeed)}>
          Shuffle 400 slow swatches
        </Button>
        <Button variant="secondary" onClick={() => setClicks((c) => c + 1)}>
          Urgent clicks: {clicks}
        </Button>
      </div>
      <p className="tiny subtle">Hit “Shuffle” and spam the urgent button — the counter keeps up while the grid renders.</p>
      <div className="panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(25, 1fr)', gap: 3 }}>
        {hues.map((hue, i) => (
          <Swatch key={i} hue={hue} />
        ))}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Pitfall — transitions cannot control a text input                       */
/* -------------------------------------------------------------------------- */
function BrokenInput() {
  const [value, setValue] = useState('')
  const [, startBrokenTransition] = useTransition()
  const rows = useMemo(() => Array.from({ length: 120 }, (_, i) => `${value || '…'} · row ${i + 1}`), [value])

  return (
    <div className="stack-sm">
      <span className="label text-rose">❌ input value set inside a transition</span>
      <input
        className="input"
        placeholder="Type quickly here…"
        value={value}
        onChange={(e) => {
          const next = e.target.value
          // ❌ React restores the input to its current (old) value synchronously, then applies
          // the transition later. Keys typed before it commits overwrite each other → lost characters.
          startBrokenTransition(() => setValue(next))
        }}
        aria-label="Broken input"
      />
      <SlowRows items={rows} cost={1} />
    </div>
  )
}

function FixedInput() {
  const [value, setValue] = useState('')
  const [echo, setEcho] = useState('')
  const [, startEchoTransition] = useTransition()
  const rows = useMemo(() => Array.from({ length: 120 }, (_, i) => `${echo || '…'} · row ${i + 1}`), [echo])

  return (
    <div className="stack-sm">
      <span className="label text-green">✅ urgent input + transition for the list</span>
      <input
        className="input"
        placeholder="Type quickly here…"
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          startEchoTransition(() => setEcho(e.target.value))
        }}
        aria-label="Fixed input"
      />
      <SlowRows items={rows} cost={1} />
    </div>
  )
}

function InputPitfall() {
  return (
    <Demo
      wide
      step={4}
      title="Pitfall: don’t put a text input’s value in a transition"
      description="A controlled input must be updated synchronously. Keep its value in urgent state and only transition the expensive consumer."
    >
      <div className="grid-2">
        <BrokenInput />
        <FixedInput />
      </div>
      <Callout tone="warning" title="Why characters disappear">
        Each row costs ~1ms, so the transition takes ~120ms. Type a word quickly on the left: letters typed before the
        transition commits overwrite each other. On the right nothing is ever lost.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseTransitionExercise() {
  return (
    <DemoGrid>
      <SlowTabs />
      <FilterList />
      <StandaloneTransition />
      <InputPitfall />
      <Notes
        items={[
          <>
            <code>const [isPending, startTransition] = useTransition()</code> — state updates inside the callback are
            <strong> non-urgent</strong> and can be interrupted by urgent ones (typing, clicking).
          </>,
          <>
            While a transition renders in the background, React keeps the <strong>old UI</strong> on screen;{' '}
            <code>isPending</code> lets you show feedback (dim, spinner).
          </>,
          <>
            Classic pattern: <strong>split state</strong> — the input value stays urgent, the expensive consumer (list,
            chart, tab) reads a value updated inside a transition.
          </>,
          <>
            <strong>Never</strong> control a text input with transition state — React restores the old value and fast
            typing drops characters.
          </>,
          <>
            The standalone <code>startTransition</code> works outside components (stores, routers) but provides no{' '}
            <code>isPending</code>.
          </>,
          <>
            Transitions don’t make rendering faster — they make it <strong>interruptible</strong>. React yields between
            components, so one huge synchronous component still blocks.
          </>,
          <>
            In React 19 the callback can be <code>async</code> (an <strong>Action</strong>); state set after an{' '}
            <code>await</code> needs another <code>startTransition</code>.
          </>,
          <>
            Transitions also stop already-visible content from being replaced by a <code>Suspense</code> fallback during
            navigation.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
