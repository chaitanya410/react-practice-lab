import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Notes, Segmented, Stat, Switch } from '../../components/ui'
import { slowDown } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. Tooltip that measures itself and flips — layout effect vs effect        */
/* -------------------------------------------------------------------------- */
const MODES = [
  { value: 'layout', label: 'useLayoutEffect' },
  { value: 'effect', label: 'useEffect' },
]

const ANCHORS = [
  { id: 'top', label: 'Near the top', style: { top: 12, left: 16 }, text: 'There is no room above me, so I must flip below the button.' },
  { id: 'middle', label: 'In the middle', style: { top: 104, left: '50%', transform: 'translateX(-50%)' }, text: 'Plenty of room above — I stay on top.' },
  { id: 'bottom', label: 'Near the bottom', style: { bottom: 12, right: 16 }, text: 'I sit above the button, like a normal tooltip.' },
]

const TOOLTIP_WIDTH = 220
const GAP = 8

function Tooltip({ anchor, mode, slow }) {
  const ref = useRef(null)
  const [height, setHeight] = useState(0)

  // Exactly one of these two effects does the measuring, depending on the selected mode.
  // (Both hooks are always called, so the Rules of Hooks are respected.)
  useLayoutEffect(() => {
    if (mode === 'layout') setHeight(ref.current.getBoundingClientRect().height)
  }, [mode])
  useEffect(() => {
    if (mode === 'effect') setHeight(ref.current.getBoundingClientRect().height)
  }, [mode])

  // Make the SECOND render (the one with the real height) slow, so the first, un-measured
  // frame stays on screen long enough to notice when useEffect is used.
  if (slow && height > 0) slowDown(150)

  const measured = height > 0
  const fitsAbove = anchor.top - GAP - height >= 0
  const placement = !measured ? 'unmeasured' : fitsAbove ? 'above' : 'below'
  const top = !measured || fitsAbove ? anchor.top - GAP - height : anchor.bottom + GAP
  const left = Math.min(Math.max(anchor.center, TOOLTIP_WIDTH / 2 + 8), anchor.containerWidth - TOOLTIP_WIDTH / 2 - 8)

  return (
    <div
      ref={ref}
      role="tooltip"
      style={{
        position: 'absolute',
        top,
        left,
        width: TOOLTIP_WIDTH,
        transform: 'translateX(-50%)',
        padding: '10px 12px',
        borderRadius: 12,
        fontSize: 13,
        lineHeight: 1.45,
        color: '#ecebff',
        background: placement === 'unmeasured' ? 'rgba(225, 29, 72, 0.92)' : 'rgba(20, 18, 48, 0.94)',
        border: '1px solid rgba(255,255,255,0.14)',
        boxShadow: '0 12px 30px -10px rgba(0,0,0,0.6)',
        pointerEvents: 'none',
        zIndex: 2,
      }}
    >
      <span className="mono" style={{ fontSize: 11, opacity: 0.65, display: 'block' }}>
        placement: {placement}
      </span>
      {anchor.text}
    </div>
  )
}

function TooltipPlayground() {
  const [mode, setMode] = useState('layout')
  const [slow, setSlow] = useState(true)
  const [anchor, setAnchor] = useState(null)
  const containerRef = useRef(null)

  function show(event, item) {
    const a = event.currentTarget.getBoundingClientRect()
    const box = containerRef.current.getBoundingClientRect()
    setAnchor({
      id: item.id,
      text: item.text,
      top: a.top - box.top,
      bottom: a.bottom - box.top,
      center: a.left - box.left + a.width / 2,
      containerWidth: box.width,
    })
  }

  return (
    <Demo
      wide
      step={1}
      title="A tooltip that never flickers"
      description={
        <>
          The tooltip must know its own height to decide between above and below. With <code>useLayoutEffect</code> the
          measurement and re-render happen <strong>before paint</strong>; with <code>useEffect</code> you briefly see the
          un-measured (red) frame.
        </>
      }
      badge={<Badge tone={mode === 'layout' ? 'green' : 'rose'}>{mode === 'layout' ? 'no flicker' : 'flicker'}</Badge>}
    >
      <div className="row between">
        <Segmented options={MODES} value={mode} onChange={setMode} ariaLabel="Effect type" />
        <Switch checked={slow} onChange={setSlow} label="Slow second render (150ms)" />
      </div>
      <div ref={containerRef} className="panel" style={{ position: 'relative', height: 240, overflow: 'hidden' }}>
        {ANCHORS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ position: 'absolute', ...item.style }}
            // Pointer enter is a "continuous" event: React paints before running passive effects,
            // which is exactly what makes the useEffect flicker visible.
            onPointerEnter={(e) => show(e, item)}
            onPointerLeave={() => setAnchor(null)}
            onFocus={(e) => show(e, item)}
            onBlur={() => setAnchor(null)}
          >
            {item.label}
          </button>
        ))}
        {anchor && <Tooltip key={`${anchor.id}-${mode}`} anchor={anchor} mode={mode} slow={slow} />}
      </div>
      <p className="tiny subtle">Hover each button in both modes. A red tooltip = the frame the user should never see.</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Measuring an element                                                    */
/* -------------------------------------------------------------------------- */
function MeasureDemo() {
  const [text, setText] = useState('Measure me!')
  const [fontSize, setFontSize] = useState(30)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const labelRef = useRef(null)

  // Read layout after the DOM updated, store it, and React re-renders before paint —
  // so the ruler below is always in sync with the text, even on the very first frame.
  useLayoutEffect(() => {
    const { width, height } = labelRef.current.getBoundingClientRect()
    setSize({ width: Math.round(width), height: Math.round(height) })
  }, [text, fontSize])

  return (
    <Demo
      step={2}
      title="Measure DOM size"
      description={
        <>
          <code>getBoundingClientRect()</code> only works after the element is in the DOM. Measure in a layout effect and
          use the result in the same paint.
        </>
      }
    >
      <div className="grid-2">
        <Field label="Text">{(id) => <input id={id} className="input" value={text} onChange={(e) => setText(e.target.value)} />}</Field>
        <Field label={`Font size · ${fontSize}px`}>
          {(id) => (
            <input id={id} type="range" className="range" min={14} max={56} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
          )}
        </Field>
      </div>
      <div className="panel" style={{ overflow: 'hidden' }}>
        <span
          ref={labelRef}
          className="gradient-text"
          style={{ display: 'inline-block', fontSize, fontWeight: 800, lineHeight: 1.15, outline: '1px dashed var(--glass-border-strong)', maxWidth: '100%', overflowWrap: 'anywhere' }}
        >
          {text || ' '}
        </span>
        <div style={{ marginTop: 12, height: 6, width: size.width, maxWidth: '100%', borderRadius: 99, background: 'var(--accent-gradient)', transition: 'width 0.15s' }} />
      </div>
      <div className="grid-2">
        <Stat label="width" value={`${size.width}px`} tone="violet" />
        <Stat label="height" value={`${size.height}px`} tone="cyan" />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Auto-growing textarea                                                   */
/* -------------------------------------------------------------------------- */
const MAX_TEXTAREA_HEIGHT = 240

function AutoGrowTextarea() {
  const [value, setValue] = useState('Type here…\nThis textarea grows with its content — and it is resized before the browser paints, so it never jumps.')
  const ref = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    el.style.height = 'auto' // 1. collapse so it can also shrink
    const border = el.offsetHeight - el.clientHeight
    const next = Math.min(el.scrollHeight + border, MAX_TEXTAREA_HEIGHT) // 2. fit the content
    el.style.height = `${next}px`
    el.style.overflowY = el.scrollHeight + border > MAX_TEXTAREA_HEIGHT ? 'auto' : 'hidden'
  }, [value])

  return (
    <Demo
      step={3}
      title="Auto-growing textarea"
      description="Reset the height, read scrollHeight, set the new height — all inside a layout effect, so the user only ever sees the final size."
      badge={<Badge tone="slate">{value.split('\n').length} lines</Badge>}
    >
      <textarea
        ref={ref}
        className="textarea"
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="Auto-growing textarea"
        style={{ resize: 'none', minHeight: 0 }}
      />
      <Callout tone="info">
        Modern CSS can do this with <code>field-sizing: content</code>, but the measure-then-adjust pattern applies to any
        layout problem.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Scroll position restoration when prepending                             */
/* -------------------------------------------------------------------------- */
const AUTHORS = ['Diya', 'Kabir', 'Ananya']
const TEXTS = [
  'Did you try wrapping it in useCallback?',
  'The effect runs twice only in StrictMode 😄',
  'Ship it! 🚀',
  'Keys should come from your data, not the index.',
  'useLayoutEffect fixed the flicker.',
  'Can we memoise that selector?',
  'PR is up for review.',
  'Lunch?',
]

function makeMessage(id) {
  const i = ((id % 8) + 8) % 8
  return { id, mine: id % 3 === 0, author: AUTHORS[((id % 3) + 3) % 3], text: TEXTS[i] }
}

function ChatHistory() {
  const [messages, setMessages] = useState(() => Array.from({ length: 10 }, (_, i) => makeMessage(i)))
  const [preserve, setPreserve] = useState(true)
  const [draft, setDraft] = useState('')
  const listRef = useRef(null)
  const snapshotRef = useRef(null) // scroll metrics captured just BEFORE prepending
  const stickToBottomRef = useRef(true) // scroll to the newest message after sending / on mount

  function loadOlder() {
    const el = listRef.current
    snapshotRef.current = { scrollHeight: el.scrollHeight, scrollTop: el.scrollTop }
    setMessages((prev) => {
      const first = prev[0].id
      return [...Array.from({ length: 6 }, (_, i) => makeMessage(first - 6 + i)), ...prev]
    })
  }

  function send(event) {
    event.preventDefault()
    if (!draft.trim()) return
    stickToBottomRef.current = true
    setMessages((prev) => [...prev, { id: prev[prev.length - 1].id + 1, mine: true, author: 'You', text: draft.trim() }])
    setDraft('')
  }

  useLayoutEffect(() => {
    const el = listRef.current
    if (stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight
      stickToBottomRef.current = false
    } else if (snapshotRef.current && preserve) {
      // Shift by exactly the height that was added on top → the same messages stay under the user’s eyes.
      const { scrollHeight, scrollTop } = snapshotRef.current
      el.scrollTop = scrollTop + (el.scrollHeight - scrollHeight)
    }
    snapshotRef.current = null
  }, [messages, preserve])

  return (
    <Demo
      step={4}
      title="Keep the scroll position"
      description="Prepending older chat messages pushes content down. A layout effect corrects scrollTop before paint, so nothing visibly jumps."
    >
      <Switch checked={preserve} onChange={setPreserve} label="Preserve scroll position" />
      <div ref={listRef} className="panel stack-sm" style={{ height: 250, overflowY: 'auto' }}>
        <Button variant="ghost" size="sm" icon="chevronUp" onClick={loadOlder} style={{ alignSelf: 'center' }}>
          Load older messages
        </Button>
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              alignSelf: m.mine ? 'flex-end' : 'flex-start',
              maxWidth: '80%',
              padding: '8px 12px',
              borderRadius: 14,
              fontSize: 13.5,
              background: m.mine ? 'color-mix(in srgb, var(--violet) 22%, transparent)' : 'var(--surface-2)',
              border: '1px solid var(--glass-border)',
            }}
          >
            <span className="tiny subtle mono" style={{ display: 'block' }}>
              #{m.id} · {m.mine ? 'You' : m.author}
            </span>
            {m.text}
          </div>
        ))}
      </div>
      <form className="row-nowrap" onSubmit={send}>
        <input className="input" placeholder="Write a message…" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Message" />
        <Button type="submit" icon="send" iconOnly aria-label="Send" />
      </form>
      <p className="tiny subtle">Scroll up a little, then click “Load older messages” with the switch on and off.</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseLayoutEffectExercise() {
  return (
    <DemoGrid>
      <TooltipPlayground />
      <MeasureDemo />
      <AutoGrowTextarea />
      <ChatHistory />
      <Notes
        items={[
          <>
            <code>useLayoutEffect</code> has the same signature as <code>useEffect</code>, but runs synchronously after
            React updates the DOM and <strong>before the browser paints</strong>.
          </>,
          <>
            A state update inside it re-renders <strong>synchronously</strong>, so the user never sees the intermediate
            frame — that is how you avoid layout flicker.
          </>,
          <>
            Use it to <strong>measure</strong> (<code>getBoundingClientRect</code>, <code>scrollHeight</code>) and then
            position: tooltips, popovers, auto-sizing inputs, scroll restoration.
          </>,
          <>
            It <strong>blocks painting</strong>. Default to <code>useEffect</code>; switch only when you can see a flicker.
          </>,
          <>
            Order of a commit: render → DOM mutations → refs attached → layout effects (cleanup, then setup) → paint →{' '}
            <code>useEffect</code>.
          </>,
          <>
            Layout effects don’t run on the server. For SSR, measure on the client only (or accept the first-paint
            mismatch).
          </>,
          <>
            Class equivalents: <code>componentDidMount</code>/<code>componentDidUpdate</code> timing, and{' '}
            <code>getSnapshotBeforeUpdate</code> for capturing scroll metrics before an update.
          </>,
          <>
            <code>useInsertionEffect</code> fires even earlier and exists only for CSS-in-JS libraries to inject styles.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
