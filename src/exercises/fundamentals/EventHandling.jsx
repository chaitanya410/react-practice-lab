import { useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Icon, LogPanel, Notes, Stat, Switch } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'

/* -------------------------------------------------------------------------- */
/* 1. The SyntheticEvent object                                                */
/* -------------------------------------------------------------------------- */
function describe(el) {
  if (!el?.tagName) return String(el)
  const cls = el.getAttribute('class')
  return `<${el.tagName.toLowerCase()}${cls ? ` class="${cls.split(' ')[0]}…"` : ''}>`
}

function EventInspector() {
  const [info, setInfo] = useState(null)

  // React passes a SyntheticEvent: a cross-browser wrapper with the same API as the native event.
  function handle(event) {
    setInfo({
      type: event.type,
      target: describe(event.target), // the element that was actually clicked
      currentTarget: describe(event.currentTarget), // the element this handler is attached to
      clientX: event.clientX,
      clientY: event.clientY,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      isTrusted: event.isTrusted,
      nativeEvent: event.nativeEvent.constructor.name,
    })
  }

  return (
    <Demo
      step={1}
      title="The SyntheticEvent"
      description={
        <>
          Handlers receive a <code>SyntheticEvent</code> that wraps the browser event. Click different parts of the box
          (try holding <span className="kbd">Shift</span>) and compare <code>target</code> with{' '}
          <code>currentTarget</code>.
        </>
      }
    >
      <div
        className="panel stack-sm"
        onClick={handle}
        onDoubleClick={handle}
        style={{ cursor: 'pointer', alignItems: 'center', textAlign: 'center' }}
      >
        <span className="small muted">Click or double-click anywhere in this panel</span>
        <div className="row center">
          <span className="chip">a span</span>
          <button type="button" className="btn btn-secondary btn-sm">
            <Icon name="star" size={15} /> a button
          </button>
        </div>
      </div>
      <pre className="json-view">{info ? JSON.stringify(info, null, 2) : '// event details appear here'}</pre>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Passing arguments to handlers                                            */
/* -------------------------------------------------------------------------- */
const COLORS = [
  { name: 'violet', value: 'var(--violet)' },
  { name: 'cyan', value: 'var(--cyan)' },
  { name: 'pink', value: 'var(--pink)' },
  { name: 'green', value: 'var(--green)' },
  { name: 'amber', value: 'var(--amber)' },
]
const SIZES = ['S', 'M', 'L', 'XL']

function ArgumentsDemo() {
  const [color, setColor] = useState(COLORS[0])
  const [size, setSize] = useState('M')
  const { logs, log, clear } = useLogs()

  // Needs extra data → wrap the call in an arrow function at the call site.
  function pickColor(nextColor, event) {
    setColor(nextColor)
    log(`pickColor("${nextColor.name}") · shiftKey=${event.shiftKey}`, 'cyan')
  }

  // Alternative: a "curried" factory that returns the actual handler.
  const selectSize = (nextSize) => () => {
    setSize(nextSize)
    log(`selectSize("${nextSize}")()`, 'violet')
  }

  return (
    <Demo
      step={2}
      title="Passing arguments"
      description={
        <>
          Pass a <strong>function</strong>, don’t call one: <code>{'onClick={() => pick(color)}'}</code> ✅ vs{' '}
          <code>{'onClick={pick(color)}'}</code> ❌ which runs during render.
        </>
      }
      badge={
        <Badge tone={color.name}>
          {color.name} · {size}
        </Badge>
      }
    >
      <div className="row">
        {COLORS.map((c) => (
          <button
            key={c.name}
            type="button"
            aria-label={c.name}
            aria-pressed={color.name === c.name}
            onClick={(event) => pickColor(c, event)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              cursor: 'pointer',
              background: c.value,
              border: color.name === c.name ? '2px solid var(--text)' : '2px solid transparent',
              boxShadow: `0 6px 18px -6px ${c.value}`,
            }}
          />
        ))}
      </div>
      <div className="row">
        {SIZES.map((s) => (
          <button key={s} type="button" className="chip mono" aria-pressed={size === s} onClick={selectSize(s)}>
            {s}
          </button>
        ))}
      </div>
      <LogPanel logs={logs} onClear={clear} height={110} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. preventDefault                                                           */
/* -------------------------------------------------------------------------- */
function PreventDefaultDemo() {
  const [submitted, setSubmitted] = useState(null)
  const [menu, setMenu] = useState(null)
  const [action, setAction] = useState(null)

  function handleSubmit(event) {
    event.preventDefault() // stop the browser from reloading the page
    setSubmitted(Object.fromEntries(new FormData(event.currentTarget)))
  }

  function handleContextMenu(event) {
    event.preventDefault() // suppress the native right-click menu
    const rect = event.currentTarget.getBoundingClientRect()
    setMenu({
      x: Math.min(event.clientX - rect.left, rect.width - 170),
      y: Math.min(event.clientY - rect.top, rect.height - 130),
    })
  }

  return (
    <Demo
      step={3}
      title="preventDefault()"
      description={
        <>
          <code>event.preventDefault()</code> cancels the browser’s default behaviour — reloading on form submit, following
          a link, or opening the native context menu. (Returning <code>false</code> does nothing in React.)
        </>
      }
    >
      <form className="row-nowrap" onSubmit={handleSubmit}>
        <input name="query" className="input" defaultValue="react hooks" aria-label="Search query" />
        <Button type="submit" icon="search">
          Search
        </Button>
      </form>
      {submitted && (
        <Callout tone="success">
          Submitted without a page reload: <code>{JSON.stringify(submitted)}</code>
        </Callout>
      )}

      <div
        className="panel"
        onContextMenu={handleContextMenu}
        onClick={() => setMenu(null)}
        style={{ position: 'relative', height: 160, display: 'grid', placeItems: 'center', cursor: 'context-menu', overflow: 'hidden' }}
      >
        <span className="small subtle">{action ? `You chose “${action}”` : 'Right-click anywhere in this box'}</span>
        {menu && (
          <ul className="glass list pop" style={{ position: 'absolute', left: menu.x, top: menu.y, width: 160, padding: 6, gap: 2, borderRadius: 12 }}>
            {['Copy', 'Rename', 'Delete'].map((item) => (
              <li key={item}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ width: '100%', justifyContent: 'flex-start' }}
                  onClick={(event) => {
                    event.stopPropagation()
                    setAction(item)
                    setMenu(null)
                  }}
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Bubbling vs capturing + stopPropagation                                  */
/* -------------------------------------------------------------------------- */
function PropagationDemo() {
  const { logs, log, clear } = useLogs()
  const [stopAtMiddle, setStopAtMiddle] = useState(false)

  // Returns both handlers for a box: capture phase (top → down) and bubble phase (bottom → up).
  function handlers(name, tone) {
    return {
      onClickCapture: () => log(`↓ capture  ${name}`, 'cyan'),
      onClick: (event) => {
        log(`↑ bubble   ${name}`, tone)
        if (name === 'middle' && stopAtMiddle) {
          event.stopPropagation()
          log('✋ stopPropagation() — outer never hears about it', 'rose')
        }
      },
    }
  }

  const box = (tone) => ({
    padding: 16,
    borderRadius: 16,
    border: `1px dashed color-mix(in srgb, var(--${tone}) 55%, transparent)`,
    background: `color-mix(in srgb, var(--${tone}) 7%, transparent)`,
    cursor: 'pointer',
  })

  return (
    <Demo
      wide
      step={4}
      title="Bubbling, capturing & stopPropagation"
      description={
        <>
          A click travels <strong>down</strong> through ancestors (capture phase, <code>onClickCapture</code>) and then{' '}
          <strong>up</strong> from the target (bubble phase, <code>onClick</code>). Click the inner button.
        </>
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 16 }}>
        <div className="stack">
          <Switch checked={stopAtMiddle} onChange={setStopAtMiddle} label="Call stopPropagation() in middle" />
          <div {...handlers('outer', 'violet')} style={box('violet')}>
            <span className="tiny mono text-violet">outer</span>
            <div {...handlers('middle', 'amber')} style={{ ...box('amber'), marginTop: 8 }}>
              <span className="tiny mono text-amber">middle</span>
              <div style={{ marginTop: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" {...handlers('inner', 'green')}>
                  inner button
                </button>
              </div>
            </div>
          </div>
        </div>
        <LogPanel logs={logs} onClear={clear} title="event order" height={210} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Keyboard events                                                          */
/* -------------------------------------------------------------------------- */
const MODIFIERS = ['Control', 'Meta', 'Alt', 'Shift']

function KeyboardDemo() {
  const [combo, setCombo] = useState(null)
  const [saves, setSaves] = useState(0)
  const [text, setText] = useState('')
  const [notes, setNotes] = useState([])

  function handleKeyDown(event) {
    const keys = []
    if (event.ctrlKey) keys.push('Ctrl')
    if (event.metaKey) keys.push('⌘')
    if (event.altKey) keys.push('Alt')
    if (event.shiftKey) keys.push('Shift')
    if (!MODIFIERS.includes(event.key)) keys.push(event.key === ' ' ? 'Space' : event.key.length === 1 ? event.key.toUpperCase() : event.key)
    setCombo({ keys, key: event.key, code: event.code, repeat: event.repeat })

    // Custom shortcut: Ctrl/⌘ + S — preventDefault stops the browser's "Save page" dialog.
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      setSaves((n) => n + 1)
    }
    if (event.key === 'Enter' && text.trim()) {
      setNotes((prev) => [text.trim(), ...prev].slice(0, 3))
      setText('')
    }
    if (event.key === 'Escape') setText('')
  }

  return (
    <Demo
      step={5}
      title="Keyboard events & shortcuts"
      description={
        <>
          <code>onKeyDown</code> exposes <code>key</code> (the character), <code>code</code> (the physical key) and
          modifier flags. Try <span className="kbd">Ctrl</span> + <span className="kbd">S</span>,{' '}
          <span className="kbd">Enter</span> and <span className="kbd">Esc</span>.
        </>
      }
      badge={<Badge tone="green">saved ×{saves}</Badge>}
    >
      <input
        className="input"
        placeholder="Focus me and press keys…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        aria-label="Keyboard playground"
      />
      <div className="panel row" style={{ minHeight: 56 }}>
        {combo ? (
          combo.keys.map((k, i) => (
            <span key={`${k}-${i}`} className="row-nowrap" style={{ gap: 6 }}>
              {i > 0 && <span className="subtle">+</span>}
              <span className="kbd" style={{ height: 28, fontSize: 13, padding: '0 10px' }}>
                {k}
              </span>
            </span>
          ))
        ) : (
          <span className="small subtle">Waiting for a key…</span>
        )}
      </div>
      <div className="grid-3">
        <Stat label="event.key" value={combo ? JSON.stringify(combo.key) : '—'} />
        <Stat label="event.code" value={combo?.code ?? '—'} />
        <Stat label="repeat" value={combo ? String(combo.repeat) : '—'} />
      </div>
      {notes.length > 0 && (
        <ul className="list">
          {notes.map((note, i) => (
            <li key={`${note}-${i}`} className="list-item small">
              <Icon name="check" size={14} className="text-green" />
              {note}
            </li>
          ))}
        </ul>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 6. Pointer coordinates                                                      */
/* -------------------------------------------------------------------------- */
function PointerPad() {
  const [pos, setPos] = useState(null)
  const [clicks, setClicks] = useState([])

  function relative(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: Math.round(event.clientX - rect.left), y: Math.round(event.clientY - rect.top) }
  }

  return (
    <Demo
      step={6}
      title="Pointer events"
      description={
        <>
          <code>onPointerMove</code> fires for mouse, pen and touch. Subtract the element’s{' '}
          <code>getBoundingClientRect()</code> from <code>clientX/Y</code> to get local coordinates. Click to drop a pin.
        </>
      }
    >
      <div
        className="panel"
        onPointerMove={(e) => setPos(relative(e))}
        onPointerLeave={() => setPos(null)}
        onClick={(e) => {
          const point = relative(e)
          setClicks((prev) => [...prev.slice(-7), { ...point, id: `${point.x}-${point.y}-${prev.length}` }])
        }}
        style={{ position: 'relative', height: 200, padding: 0, overflow: 'hidden', cursor: 'crosshair', touchAction: 'none' }}
      >
        {pos && (
          <>
            <span style={{ position: 'absolute', left: pos.x, top: 0, bottom: 0, width: 1, background: 'color-mix(in srgb, var(--violet) 40%, transparent)' }} />
            <span style={{ position: 'absolute', top: pos.y, left: 0, right: 0, height: 1, background: 'color-mix(in srgb, var(--violet) 40%, transparent)' }} />
            <span
              style={{
                position: 'absolute',
                left: pos.x,
                top: pos.y,
                width: 140,
                height: 140,
                transform: 'translate(-50%, -50%)',
                borderRadius: '50%',
                background: 'radial-gradient(circle, color-mix(in srgb, var(--cyan) 40%, transparent), transparent 70%)',
                pointerEvents: 'none',
              }}
            />
          </>
        )}
        {clicks.map((c) => (
          <span
            key={c.id}
            className="pop"
            style={{ position: 'absolute', left: c.x - 6, top: c.y - 6, width: 12, height: 12, borderRadius: '50%', background: 'var(--pink)', boxShadow: '0 0 12px var(--pink)' }}
          />
        ))}
        <span className="mono small" style={{ position: 'absolute', left: 12, bottom: 10, pointerEvents: 'none' }}>
          x: {pos?.x ?? '—'} · y: {pos?.y ?? '—'}
        </span>
      </div>
      <Button variant="ghost" size="sm" icon="trash" onClick={() => setClicks([])} disabled={clicks.length === 0}>
        Clear pins
      </Button>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function EventHandlingExercise() {
  return (
    <DemoGrid>
      <EventInspector />
      <ArgumentsDemo />
      <PropagationDemo />
      <PreventDefaultDemo />
      <KeyboardDemo />
      <PointerPad />
      <Notes
        items={[
          <>
            React event props are <strong>camelCase</strong> (<code>onClick</code>, <code>onKeyDown</code>) and take a{' '}
            <strong>function reference</strong>, not a string or a call.
          </>,
          <>
            Handlers receive a <code>SyntheticEvent</code> with the same interface across browsers; the original is on{' '}
            <code>event.nativeEvent</code>. Event pooling was removed in React 17.
          </>,
          <>
            <code>event.target</code> is what was clicked; <code>event.currentTarget</code> is the element whose handler is
            running.
          </>,
          <>
            To pass arguments, wrap in an arrow function: <code>{'onClick={() => remove(id)}'}</code>. Writing{' '}
            <code>{'onClick={remove(id)}'}</code> calls it during render.
          </>,
          <>
            Use <code>preventDefault()</code> to cancel browser defaults; <code>return false</code> has no effect in React.
          </>,
          <>
            Events bubble up by default; append <code>Capture</code> (<code>onClickCapture</code>) to handle them on the way
            down. <code>stopPropagation()</code> stops further propagation.
          </>,
          <>
            Since React 17, React attaches listeners to the <strong>root container</strong> (not <code>document</code>),
            which makes multiple React roots and micro-frontends play nicely.
          </>,
          <>
            For keyboard shortcuts, check <code>event.key</code> plus <code>ctrlKey</code>/<code>metaKey</code>; use{' '}
            <code>event.code</code> when you care about the physical key regardless of layout.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
