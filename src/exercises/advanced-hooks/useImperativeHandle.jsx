import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Icon, LogPanel, Notes, Stat, Switch } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { formatDuration } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. A custom input exposing focus / clear / shake                           */
/* -------------------------------------------------------------------------- */
// React 19: `ref` arrives as a regular prop — no forwardRef wrapper needed.
function FancyInput({ ref, label, placeholder }) {
  const inputRef = useRef(null) // the real DOM node stays private to this component
  const [invalid, setInvalid] = useState(false)

  useImperativeHandle(
    ref,
    () => ({
      focus() {
        inputRef.current.focus()
      },
      clear() {
        inputRef.current.value = ''
        setInvalid(false)
        inputRef.current.focus()
      },
      shake() {
        setInvalid(true)
        // The Web Animations API is imperative by nature — a great fit for a handle method.
        inputRef.current.animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(-10px)' },
            { transform: 'translateX(10px)' },
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(6px)' },
            { transform: 'translateX(0)' },
          ],
          { duration: 420, easing: 'ease-in-out' },
        )
        inputRef.current.focus()
      },
      getValue() {
        return inputRef.current.value
      },
    }),
    [],
  )

  return (
    <Field label={label} error={invalid ? 'Please enter at least 3 characters.' : undefined}>
      {(id, describedBy) => (
        <input
          id={id}
          ref={inputRef}
          className="input"
          placeholder={placeholder}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          onChange={() => invalid && setInvalid(false)}
        />
      )}
    </Field>
  )
}

function FancyInputDemo() {
  const usernameRef = useRef(null)
  const { logs, log, clear } = useLogs()

  function validate() {
    const value = usernameRef.current.getValue()
    if (value.trim().length < 3) {
      usernameRef.current.shake()
      log(`shake() — “${value}” is too short`, 'rose')
    } else {
      log(`getValue() → “${value}” ✔`, 'green')
    }
  }

  function inspect() {
    const handle = usernameRef.current
    log(`Object.keys(ref.current) → [${Object.keys(handle).join(', ')}]`, 'cyan')
    log(`ref.current.style → ${String(handle.style)} (the DOM node is hidden)`, 'amber')
  }

  return (
    <Demo
      step={1}
      title="Expose a tiny API, not the DOM node"
      description={
        <>
          The parent’s ref receives <code>{'{ focus, clear, shake, getValue }'}</code> — nothing else. The real{' '}
          <code>{'<input>'}</code> stays encapsulated.
        </>
      }
    >
      <FancyInput ref={usernameRef} label="Username" placeholder="At least 3 characters" />
      <div className="row">
        <Button
          variant="secondary"
          size="sm"
          icon="target"
          onClick={() => {
            usernameRef.current.focus()
            log('focus()', 'violet')
          }}
        >
          focus()
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon="x"
          onClick={() => {
            usernameRef.current.clear()
            log('clear()', 'violet')
          }}
        >
          clear()
        </Button>
        <Button size="sm" icon="check" onClick={validate}>
          Validate
        </Button>
        <Button variant="ghost" size="sm" icon="search" onClick={inspect}>
          Inspect handle
        </Button>
      </div>
      <LogPanel logs={logs} onClear={clear} height={110} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. A "video" player exposing play / pause / seek                           */
/* -------------------------------------------------------------------------- */
const DURATION = 30_000
const CHAPTERS = [
  { label: 'Intro', at: 0 },
  { label: 'Live demo', at: 8_000 },
  { label: 'Q&A', at: 21_000 },
]
const clamp = (value, min, max) => Math.min(Math.max(value, min), max)
const mmss = (ms) => formatDuration(ms).slice(0, 5)

function MediaPlayer({ ref, title }) {
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const ended = time >= DURATION
  const isPlaying = playing && !ended

  useEffect(() => {
    if (!isPlaying) return
    const id = setInterval(() => setTime((t) => clamp(t + 100, 0, DURATION)), 100)
    return () => clearInterval(id)
  }, [isPlaying])

  function play() {
    setTime((t) => (t >= DURATION ? 0 : t)) // replay from the start when finished
    setPlaying(true)
  }
  const pause = () => setPlaying(false)

  // Recreated only when isPlaying changes, so toggle() always sees the current value.
  useImperativeHandle(
    ref,
    () => ({
      play,
      pause,
      toggle: () => (isPlaying ? pause() : play()),
      seek: (ms) => setTime(clamp(ms, 0, DURATION)),
      seekBy: (delta) => setTime((t) => clamp(t + delta, 0, DURATION)),
    }),
    [isPlaying],
  )

  const progress = time / DURATION
  const hue = Math.round(250 + progress * 140)

  return (
    <div className="stack-sm">
      <div
        style={{
          position: 'relative',
          aspectRatio: '16 / 8',
          borderRadius: 16,
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
          background: `radial-gradient(circle at ${20 + progress * 60}% 30%, hsl(${hue} 90% 65% / 0.9), transparent 45%), linear-gradient(135deg, hsl(${hue} 60% 22%), hsl(${hue + 60} 70% 12%))`,
        }}
      >
        <button
          type="button"
          onClick={() => (isPlaying ? pause() : play())}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.35)',
            background: 'rgba(255,255,255,0.16)',
            backdropFilter: 'blur(10px)',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            color: '#fff',
          }}
        >
          <Icon name={isPlaying ? 'pause' : 'play'} size={26} />
        </button>
        <span style={{ position: 'absolute', left: 14, top: 10, fontSize: 13, fontWeight: 600, textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>{title}</span>
        <span className="mono" style={{ position: 'absolute', right: 14, bottom: 10, fontSize: 12, opacity: 0.85 }}>
          {mmss(time)} / {mmss(DURATION)}
        </span>
      </div>
      {/* Clicking the track seeks — the component uses its own API internally too. */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={DURATION / 1000}
        aria-valuenow={Math.round(time / 1000)}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          setTime(clamp(((e.clientX - rect.left) / rect.width) * DURATION, 0, DURATION))
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setTime((t) => clamp(t + 5000, 0, DURATION))
          if (e.key === 'ArrowLeft') setTime((t) => clamp(t - 5000, 0, DURATION))
        }}
        style={{ height: 8, borderRadius: 99, background: 'rgba(127,127,170,0.25)', cursor: 'pointer', position: 'relative' }}
      >
        <div style={{ width: `${progress * 100}%`, height: '100%', borderRadius: 99, background: 'var(--accent-gradient)' }} />
      </div>
    </div>
  )
}

function PlayerDemo() {
  const playerRef = useRef(null)

  return (
    <Demo
      step={2}
      title="Control a media player from outside"
      description={
        <>
          The player owns its state (time, playing). The parent drives it through <code>playerRef.current.play()</code>,{' '}
          <code>pause()</code> and <code>seek(ms)</code> — like a real <code>{'<video>'}</code> element.
        </>
      }
    >
      <MediaPlayer ref={playerRef} title="React Conf · Hooks deep dive" />
      <div className="row">
        <Button size="sm" icon="play" onClick={() => playerRef.current.play()}>
          play()
        </Button>
        <Button variant="secondary" size="sm" icon="pause" onClick={() => playerRef.current.pause()}>
          pause()
        </Button>
        <Button variant="secondary" size="sm" onClick={() => playerRef.current.seekBy(-5000)}>
          −5s
        </Button>
        <Button variant="secondary" size="sm" onClick={() => playerRef.current.seekBy(5000)}>
          +5s
        </Button>
      </div>
      <div className="row">
        <span className="tiny subtle">Chapters:</span>
        {CHAPTERS.map((chapter) => (
          <button key={chapter.label} type="button" className="chip" onClick={() => playerRef.current.seek(chapter.at)}>
            {mmss(chapter.at)} · {chapter.label}
          </button>
        ))}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. A drawer exposing open / close                                          */
/* -------------------------------------------------------------------------- */
function Drawer({ ref, title, children }) {
  const [open, setOpen] = useState(false)

  useImperativeHandle(
    ref,
    () => ({
      open: () => setOpen(true),
      close: () => setOpen(false),
      toggle: () => setOpen((o) => !o),
    }),
    [],
  )

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="overlay" style={{ placeItems: 'stretch end', padding: 12 }} onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <aside
        className="modal glass glass-edge"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ width: 'min(380px, 100%)', height: '100%', maxHeight: 'none', display: 'flex', flexDirection: 'column', gap: 16, animation: 'slide-in 0.35s var(--ease-out)' }}
      >
        <div className="row between">
          <h3 className="modal-title">{title}</h3>
          <Button variant="ghost" iconOnly icon="x" aria-label="Close drawer" onClick={() => setOpen(false)} />
        </div>
        {children}
      </aside>
    </div>,
    document.body,
  )
}

function DrawerDemo() {
  const drawerRef = useRef(null)
  const timerRef = useRef(null)
  const [countdown, setCountdown] = useState(false)
  const [notifications, setNotifications] = useState(true)
  const [compact, setCompact] = useState(false)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  function openLater() {
    setCountdown(true)
    // Imperative calls are handy from non-React code: timers, shortcuts, third-party callbacks.
    timerRef.current = setTimeout(() => {
      setCountdown(false)
      drawerRef.current?.open()
    }, 2000)
  }

  return (
    <Demo
      step={3}
      title="A drawer with open() / close()"
      description="The drawer keeps its own open state. Callers just say “open” — from a button, a timer or a keyboard shortcut."
      badge={countdown ? <Badge tone="amber" icon="clock">opening in 2s…</Badge> : null}
    >
      <div className="row">
        <Button icon="settings" onClick={() => drawerRef.current.open()}>
          Open settings
        </Button>
        <Button variant="secondary" icon="clock" onClick={openLater} disabled={countdown}>
          Open in 2 seconds
        </Button>
      </div>
      <Callout tone="warning" title="Declarative first">
        If the parent already owns the state, prefer a plain <code>isOpen</code> prop. Reach for an imperative handle when
        the component should own it and callers only need to trigger an action.
      </Callout>

      <Drawer ref={drawerRef} title="Settings">
        <div className="stack">
          <Switch checked={notifications} onChange={setNotifications} label="Email notifications" />
          <Switch checked={compact} onChange={setCompact} label="Compact layout" />
          <div className="grid-2">
            <Stat label="notifications" value={notifications ? 'on' : 'off'} tone="cyan" />
            <Stat label="layout" value={compact ? 'compact' : 'cozy'} tone="violet" />
          </div>
        </div>
        <div style={{ marginTop: 'auto' }} className="row">
          <Button icon="check" onClick={() => drawerRef.current.close()}>
            Save &amp; close
          </Button>
          <span className="tiny subtle">or press Esc</span>
        </div>
      </Drawer>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. forwardRef (legacy) vs ref-as-prop (React 19)                           */
/* -------------------------------------------------------------------------- */
function CounterFace({ label, count, tone }) {
  return (
    <div className="panel stack-sm" style={{ textAlign: 'center' }}>
      <Badge tone={tone}>{label}</Badge>
      <div className="big-number">{count}</div>
    </div>
  )
}

// Legacy (React ≤ 18): forwardRef passes the ref as a SECOND argument.
const LegacyCounter = forwardRef(function LegacyCounter({ step }, ref) {
  const [count, setCount] = useState(0)
  useImperativeHandle(ref, () => ({ increment: () => setCount((c) => c + step), reset: () => setCount(0) }), [step])
  return <CounterFace label="forwardRef" count={count} tone="amber" />
})

// React 19: ref is just another prop.
function ModernCounter({ ref, step }) {
  const [count, setCount] = useState(0)
  // [step] → a new handle is created whenever step changes, so increment() never uses a stale step.
  useImperativeHandle(ref, () => ({ increment: () => setCount((c) => c + step), reset: () => setCount(0) }), [step])
  return <CounterFace label="ref as prop" count={count} tone="green" />
}

function LegacyVsModern() {
  const legacyRef = useRef(null)
  const modernRef = useRef(null)
  const [step, setStep] = useState(1)

  return (
    <Demo
      step={4}
      title="forwardRef vs ref as a prop"
      description={
        <>
          Both expose the same handle. React 19 lets function components read <code>ref</code> from props, so{' '}
          <code>forwardRef</code> is only needed in older codebases.
        </>
      }
    >
      <div className="grid-2">
        <LegacyCounter ref={legacyRef} step={step} />
        <ModernCounter ref={modernRef} step={step} />
      </div>
      <Field label={`Step · ${step}`}>
        {(id) => <input id={id} type="range" className="range" min={1} max={10} value={step} onChange={(e) => setStep(Number(e.target.value))} />}
      </Field>
      <div className="row">
        <Button
          icon="plus"
          onClick={() => {
            legacyRef.current.increment()
            modernRef.current.increment()
          }}
        >
          increment() both
        </Button>
        <Button
          variant="ghost"
          icon="refresh"
          onClick={() => {
            legacyRef.current.reset()
            modernRef.current.reset()
          }}
        >
          reset()
        </Button>
      </div>
      <pre className="json-view">{`// React ≤ 18
const Counter = forwardRef(function Counter(props, ref) { … })

// React 19
function Counter({ ref, ...props }) { … }`}</pre>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseImperativeHandleExercise() {
  return (
    <DemoGrid>
      <FancyInputDemo />
      <PlayerDemo />
      <DrawerDemo />
      <LegacyVsModern />
      <Notes
        items={[
          <>
            <code>useImperativeHandle(ref, () =&gt; handle, deps)</code> customises what the parent’s ref receives — a
            small object of methods instead of a DOM node.
          </>,
          <>
            React 19: <code>ref</code> is a regular prop for function components. <code>forwardRef</code> is only needed
            for React 18 and older (and will be deprecated).
          </>,
          <>
            Expose <strong>intent-revealing methods</strong> (<code>focus</code>, <code>scrollToTop</code>,{' '}
            <code>play</code>) — not the whole DOM node. That keeps the component encapsulated.
          </>,
          <>
            Good fits: focus management, scrolling, media playback, triggering animations, measuring — things that are not
            naturally expressed as props.
          </>,
          <>
            <strong>Don’t overuse it.</strong> If the parent can pass a prop (<code>isOpen</code>), prefer that — imperative
            calls hide the data flow.
          </>,
          <>
            The <strong>deps</strong> array controls when the handle is recreated; methods that read props/state must list
            them (or use updater functions).
          </>,
          <>
            <code>ref.current</code> is <code>null</code> until the child mounts — call handle methods from event handlers
            or effects, never during render.
          </>,
          <>
            Interview classic: “How does a parent call a child’s function?” → a ref + <code>useImperativeHandle</code> (or
            lift the state up).
          </>,
        ]}
      />
    </DemoGrid>
  )
}
