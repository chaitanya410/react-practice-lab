import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Icon, LogPanel, Notes } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'

/* -------------------------------------------------------------------------- */
/* 1. Modal — portal + Escape + focus trap + scroll lock + focus restore       */
/* -------------------------------------------------------------------------- */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function Modal({ open, onClose, title, children }) {
  const titleId = useId()
  const dialogRef = useRef(null)
  // The keydown listener always calls the latest onClose without re-running the effect.
  const requestClose = useEffectEvent(() => onClose())

  useEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden' // scroll lock

    // Move focus into the dialog (first field, else first focusable, else the dialog itself).
    ;(dialog.querySelector('input, textarea, select') ?? dialog.querySelector(FOCUSABLE) ?? dialog).focus()

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        requestClose()
        return
      }
      if (event.key !== 'Tab') return
      // Focus trap: keep Tab / Shift+Tab cycling inside the dialog.
      const nodes = [...dialog.querySelectorAll(FOCUSABLE)]
      if (nodes.length === 0) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.() // give focus back to the button that opened the modal
    }
  }, [open])

  if (!open) return null

  // The JSX is still a child of <Modal> in the React tree, but the DOM nodes go to <body>.
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} className="modal glass glass-edge" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="row between" style={{ marginBottom: 14 }}>
          <h2 id={titleId} className="modal-title">
            {title}
          </h2>
          <Button variant="ghost" iconOnly icon="x" aria-label="Close dialog" onClick={onClose} />
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

function ModalDemo() {
  const [open, setOpen] = useState(false)
  const [invited, setInvited] = useState([])

  function invite(event) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim()
    if (email) setInvited((prev) => [email, ...prev].slice(0, 4))
    setOpen(false)
  }

  return (
    <Demo
      step={1}
      title="Modal dialog"
      description={
        <>
          The trigger lives in a card with <code>overflow: hidden</code> and a <code>transform</code> — which would clip a
          normal child and break <code>position: fixed</code>. The portal renders the dialog into <code>{'<body>'}</code>{' '}
          instead.
        </>
      }
      badge={<Badge tone="cyan">Esc · Tab trap</Badge>}
    >
      <div className="panel stack-sm" style={{ overflow: 'hidden', transform: 'translateZ(0)', alignItems: 'flex-start' }}>
        <span className="tiny subtle mono">overflow: hidden · transform: translateZ(0)</span>
        <Button icon="plus" onClick={() => setOpen(true)}>
          Invite teammate
        </Button>
      </div>

      {invited.length > 0 && (
        <ul className="list">
          {invited.map((email) => (
            <li key={email} className="list-item small fade-in">
              <Icon name="mail" size={15} className="text-violet" />
              <span className="grow truncate">{email}</span>
              <Badge tone="green">invited</Badge>
            </li>
          ))}
        </ul>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Invite a teammate">
        <form className="stack" onSubmit={invite}>
          <p className="small muted">Press Tab to cycle focus, Esc or the backdrop to close.</p>
          <Field label="Work email">
            {(id) => <input id={id} name="email" type="email" className="input" placeholder="diya@example.dev" required />}
          </Field>
          <div className="row between">
            <Badge tone="cyan">DOM parent: {'<body>'}</Badge>
            <div className="row">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" icon="send">
                Send invite
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Toasts — a fixed stack rendered into <body>                              */
/* -------------------------------------------------------------------------- */
const TOAST_TYPES = {
  success: { tone: 'green', icon: 'checkCircle', message: 'Profile saved successfully.' },
  info: { tone: 'cyan', icon: 'info', message: 'A new version of the app is available.' },
  error: { tone: 'rose', icon: 'alert', message: 'Could not reach the server.' },
}

function Toast({ toast, onDismiss }) {
  const dismiss = useEffectEvent(() => onDismiss(toast.id))

  // Each toast owns its own auto-dismiss timer (cleared if it is closed early).
  useEffect(() => {
    const id = setTimeout(() => dismiss(), 3500)
    return () => clearTimeout(id)
  }, [])

  const meta = TOAST_TYPES[toast.type]
  return (
    <div className="toast glass glass-edge" data-tone={meta.tone} role="status" style={{ borderLeft: '3px solid var(--tone)' }}>
      <Icon name={meta.icon} size={18} style={{ color: 'var(--tone)', flex: 'none' }} />
      <span className="grow small">{meta.message}</span>
      <Button variant="ghost" size="sm" iconOnly icon="x" aria-label="Dismiss notification" onClick={() => onDismiss(toast.id)} />
    </div>
  )
}

function ToastDemo() {
  const [toasts, setToasts] = useState([])

  const push = (type) => setToasts((prev) => [...prev, { id: crypto.randomUUID(), type }].slice(-4))
  const dismiss = (id) => setToasts((prev) => prev.filter((t) => t.id !== id))

  return (
    <Demo
      step={2}
      title="Toast notifications"
      description="Toast state lives in this component, but the stack is portalled to <body> so it floats above every layout — bottom-right of the screen."
      badge={<Badge tone="violet">{toasts.length} visible</Badge>}
    >
      <div className="row">
        <Button variant="success" icon="checkCircle" onClick={() => push('success')}>
          Success
        </Button>
        <Button variant="secondary" icon="info" onClick={() => push('info')}>
          Info
        </Button>
        <Button variant="danger" icon="alert" onClick={() => push('error')}>
          Error
        </Button>
      </div>
      <p className="tiny subtle">Each toast dismisses itself after 3.5 s. At most four are kept.</p>
      {createPortal(
        <div className="toast-stack" aria-live="polite">
          {toasts.map((toast) => (
            <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </div>,
        document.body,
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Tooltip escaping overflow: hidden                                        */
/* -------------------------------------------------------------------------- */
const tooltipStyle = {
  padding: '8px 12px',
  borderRadius: 10,
  fontSize: 13,
  whiteSpace: 'nowrap',
  pointerEvents: 'none',
}

function InlineTooltip({ label, children }) {
  const [visible, setVisible] = useState(false)
  return (
    <span
      style={{ position: 'relative', display: 'inline-flex' }}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className="glass"
          style={{ ...tooltipStyle, position: 'absolute', bottom: 'calc(100% + 10px)', left: '50%', transform: 'translateX(-50%)', zIndex: 5 }}
        >
          {label}
        </span>
      )}
    </span>
  )
}

function PortalTooltip({ label, children }) {
  const anchorRef = useRef(null)
  const [rect, setRect] = useState(null)

  // Measure the anchor in the viewport, then position the tooltip with `position: fixed`.
  const show = () => setRect(anchorRef.current.getBoundingClientRect())
  const hide = () => setRect(null)

  return (
    <span ref={anchorRef} style={{ display: 'inline-flex' }} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {rect &&
        createPortal(
          <span
            role="tooltip"
            className="glass fade-in"
            style={{
              ...tooltipStyle,
              position: 'fixed',
              left: rect.left + rect.width / 2,
              top: rect.top - 10,
              transform: 'translate(-50%, -100%)',
              zIndex: 130,
            }}
          >
            {label}
          </span>,
          document.body,
        )}
    </span>
  )
}

function TooltipDemo() {
  return (
    <Demo
      step={3}
      title="Tooltips that escape clipping"
      description={
        <>
          Both tooltips render above their button. The container has <code>overflow: hidden</code>, so the inline one is
          cut off — the portalled one is positioned with <code>getBoundingClientRect()</code> and floats free.
        </>
      }
    >
      <div
        className="panel row"
        style={{ overflow: 'hidden', height: 92, alignItems: 'flex-start', paddingTop: 22, gap: 14 }}
      >
        <InlineTooltip label="I am clipped by overflow: hidden 😢">
          <Button variant="secondary" icon="eyeOff">
            Inline tooltip
          </Button>
        </InlineTooltip>
        <PortalTooltip label="I escape through a portal 🎉">
          <Button variant="secondary" icon="eye">
            Portal tooltip
          </Button>
        </PortalTooltip>
      </div>
      <p className="tiny subtle">Hover or focus each button.</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Events bubble through the React tree, not the DOM tree                   */
/* -------------------------------------------------------------------------- */
function BubblingDemo() {
  const [open, setOpen] = useState(false)
  const { logs, log, clear } = useLogs()
  const container = document.getElementById('portal-root') ?? document.body

  function onParentClick(event) {
    const insideDom = event.currentTarget.contains(event.target)
    const label = event.target.closest('button')?.textContent.trim() || event.target.tagName.toLowerCase()
    log(`parent onClick ← “${label}” · DOM contains target: ${insideDom}`, insideDom ? 'cyan' : 'pink')
  }

  return (
    <Demo
      step={4}
      title="Event bubbling through portals"
      description="The floating card is DOM-wise inside #portal-root, yet its clicks still bubble to the dashed React parent below — React events follow the component tree."
    >
      <div className="panel stack" onClick={onParentClick} style={{ borderStyle: 'dashed', borderColor: 'var(--glass-border-strong)' }}>
        <span className="tiny subtle mono">{'<div onClick={log}>'} — the React parent</span>
        <div className="row">
          <Button variant="secondary" size="sm">
            Normal child
          </Button>
          <Button size="sm" icon={open ? 'x' : 'layers'} onClick={() => setOpen((o) => !o)}>
            {open ? 'Close portal card' : 'Open portal card'}
          </Button>
        </div>

        {open &&
          createPortal(
            <div className="glass glass-edge fade-in stack-sm" style={{ position: 'fixed', top: 96, right: 24, zIndex: 110, padding: 18, width: 280 }}>
              <div className="row between">
                <strong className="small">Portal card</strong>
                <Badge tone="pink">#portal-root</Badge>
              </div>
              <p className="tiny subtle">My DOM parent is #portal-root, but my React parent is the dashed box.</p>
              <Button size="sm" variant="secondary" icon="target">
                Click me inside the portal
              </Button>
            </div>,
            container,
          )}
      </div>
      <LogPanel logs={logs} onClear={clear} height={130} />
      <Callout tone="warning">
        Need to stop that? Call <code>e.stopPropagation()</code> inside the portal — otherwise a “click outside to close”
        handler on a parent may fire unexpectedly.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function PortalsExercise() {
  return (
    <DemoGrid>
      <ModalDemo />
      <ToastDemo />
      <TooltipDemo />
      <BubblingDemo />
      <Notes
        items={[
          <>
            <code>createPortal(children, domNode)</code> renders children into a <strong>different DOM node</strong> while
            keeping them in the same place in the <strong>React tree</strong>.
          </>,
          <>
            Use portals to escape <code>overflow: hidden</code>, <code>z-index</code> stacking contexts and transformed
            ancestors (which break <code>position: fixed</code>).
          </>,
          <>
            Portalled components still receive <strong>context, props and state</strong> from their React parents — Redux,
            theme and router context all keep working.
          </>,
          <>
            <strong>Events bubble through the React tree</strong>, not the DOM tree: a click inside a portal reaches the
            React parent’s <code>onClick</code>.
          </>,
          <>
            Accessible modals need <code>role="dialog"</code>, <code>aria-modal</code>, a labelled title, Escape to close,
            a focus trap, scroll lock and <strong>focus restoration</strong>.
          </>,
          <>
            Clean up side effects (scroll lock, listeners) in the effect cleanup so closing or unmounting always restores
            the page.
          </>,
          <>
            Common uses: modals, drawers, toasts, tooltips, popovers and dropdown menus.
          </>,
          <>
            The native <code>{'<dialog>'}</code> element with <code>showModal()</code> is a good alternative — it handles
            top-layer rendering and Escape for free.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
