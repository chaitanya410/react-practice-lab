import { Component, createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Icon, LogPanel, Notes, Segmented, Switch } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { cx } from '../../lib/utils'

/*
 * Compound components: a parent component plus a set of "parts" that only make
 * sense together (<select> + <option> in HTML). The parent owns the state and shares
 * it with its parts through context, so consumers get a flexible, declarative API:
 *
 *   <Tabs defaultValue="a">
 *     <Tabs.List><Tabs.Tab value="a">A</Tabs.Tab></Tabs.List>
 *     <Tabs.Panel value="a">…</Tabs.Panel>
 *   </Tabs>
 */

/* ================================== Tabs ================================== */
const TabsContext = createContext(null)

/** Each part reads the shared state — and fails loudly when used outside <Tabs>. */
function useTabs(part) {
  const ctx = useContext(TabsContext)
  if (!ctx) throw new Error(`<Tabs.${part}> must be rendered inside <Tabs>.`)
  return ctx
}

/** Supports BOTH uncontrolled (defaultValue) and controlled (value + onValueChange) usage. */
function Tabs({ value, defaultValue, onValueChange, children }) {
  const [internalValue, setInternalValue] = useState(defaultValue)
  const isControlled = value !== undefined
  const active = isControlled ? value : internalValue
  const baseId = useId()

  const select = useCallback(
    (next) => {
      if (!isControlled) setInternalValue(next)
      onValueChange?.(next)
    },
    [isControlled, onValueChange],
  )

  // Memoised so parts only re-render when something they use actually changes.
  const ctx = useMemo(() => ({ active, select, baseId }), [active, select, baseId])

  return (
    <TabsContext value={ctx}>
      <div className="stack">{children}</div>
    </TabsContext>
  )
}

function TabsList({ label, children }) {
  useTabs('List')

  // Roving focus with the arrow keys (WAI-ARIA tabs pattern).
  function onKeyDown(event) {
    const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]:not(:disabled)')]
    const index = tabs.indexOf(document.activeElement)
    if (index === -1) return
    const targets = {
      ArrowRight: tabs[(index + 1) % tabs.length],
      ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length],
      Home: tabs[0],
      End: tabs[tabs.length - 1],
    }
    const next = targets[event.key]
    if (next) {
      event.preventDefault()
      next.focus()
      next.click()
    }
  }

  return (
    <div role="tablist" aria-label={label} className="row" onKeyDown={onKeyDown}>
      {children}
    </div>
  )
}

function Tab({ value, icon, disabled, children }) {
  const { active, select, baseId } = useTabs('Tab')
  const selected = active === value
  return (
    <button
      type="button"
      role="tab"
      id={`${baseId}-tab-${value}`}
      aria-controls={`${baseId}-panel-${value}`}
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      className={cx('chip', selected && 'active')}
      style={disabled ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
      onClick={() => select(value)}
    >
      {icon && <Icon name={icon} size={14} />}
      {children}
    </button>
  )
}

function TabsPanel({ value, children }) {
  const { active, baseId } = useTabs('Panel')
  if (active !== value) return null
  return (
    <div role="tabpanel" id={`${baseId}-panel-${value}`} aria-labelledby={`${baseId}-tab-${value}`} tabIndex={0} className="panel fade-in">
      {children}
    </div>
  )
}

// Attach the parts as static properties → <Tabs.List>, <Tabs.Tab>, <Tabs.Panel>.
Tabs.List = TabsList
Tabs.Tab = Tab
Tabs.Panel = TabsPanel

/* -------------------------------------------------------------------------- */
/* 1. Uncontrolled tabs                                                        */
/* -------------------------------------------------------------------------- */
function DeploySetting() {
  // Note: inactive panels unmount, so this state resets when you switch tabs.
  const [autoDeploy, setAutoDeploy] = useState(true)
  return <Switch checked={autoDeploy} onChange={setAutoDeploy} label="Deploy on every push" />
}

function UncontrolledTabsDemo() {
  return (
    <Demo
      step={1}
      title="<Tabs> — uncontrolled"
      description={
        <>
          The consumer only passes <code>defaultValue</code>; <code>{'<Tabs>'}</code> keeps the state and shares it with its
          parts. Focus a tab and use <span className="kbd">←</span> <span className="kbd">→</span>.
        </>
      }
      badge={<Badge tone="blue">context</Badge>}
    >
      <Tabs defaultValue="overview">
        <Tabs.List label="Project">
          <Tabs.Tab value="overview" icon="home">
            Overview
          </Tabs.Tab>
          <Tabs.Tab value="activity" icon="clock">
            Activity
          </Tabs.Tab>
          <Tabs.Tab value="settings" icon="settings">
            Settings
          </Tabs.Tab>
          <Tabs.Tab value="billing" icon="lock" disabled>
            Billing
          </Tabs.Tab>
        </Tabs.List>

        {/* Parts can be arranged with any markup in between — that is the flexibility. */}
        <Tabs.Panel value="overview">
          <p className="small muted">
            <strong>react-exercise</strong> · 39 exercises · last deployed 2 hours ago.
          </p>
        </Tabs.Panel>
        <Tabs.Panel value="activity">
          <ul className="list">
            <li className="list-item small">Diya merged “Add compound components”</li>
            <li className="list-item small">Kabir opened “Fix race condition”</li>
          </ul>
        </Tabs.Panel>
        <Tabs.Panel value="settings">
          <DeploySetting />
        </Tabs.Panel>
      </Tabs>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Controlled tabs — a signup wizard                                        */
/* -------------------------------------------------------------------------- */
const STEPS = ['account', 'profile', 'review']

function ControlledTabsDemo() {
  const [step, setStep] = useState('account')
  const [form, setForm] = useState({ email: 'aarav@example.dev', name: 'Aarav Sharma' })
  const index = STEPS.indexOf(step)

  return (
    <Demo
      step={2}
      title="<Tabs> — controlled"
      description={
        <>
          Pass <code>value</code> + <code>onValueChange</code> and the parent owns the state, so external buttons can drive
          the same component.
        </>
      }
      badge={<Badge tone="violet">value=“{step}”</Badge>}
    >
      <Tabs value={step} onValueChange={setStep}>
        <Tabs.List label="Signup steps">
          {STEPS.map((s, i) => (
            <Tabs.Tab key={s} value={s}>
              {i + 1}. {s[0].toUpperCase() + s.slice(1)}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panel value="account">
          <Field label="Email">
            {(id) => <input id={id} className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
          </Field>
        </Tabs.Panel>
        <Tabs.Panel value="profile">
          <Field label="Full name">
            {(id) => <input id={id} className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
          </Field>
        </Tabs.Panel>
        <Tabs.Panel value="review">
          <pre className="json-view">{JSON.stringify(form, null, 2)}</pre>
        </Tabs.Panel>
      </Tabs>
      <div className="row between">
        <Button variant="secondary" icon="arrowLeft" disabled={index === 0} onClick={() => setStep(STEPS[index - 1])}>
          Back
        </Button>
        <Button iconRight="arrowRight" disabled={index === STEPS.length - 1} onClick={() => setStep(STEPS[index + 1])}>
          Next
        </Button>
      </div>
    </Demo>
  )
}

/* ================================ Accordion =============================== */
const AccordionContext = createContext(null)
const AccordionItemContext = createContext(null)

function useAccordion(part) {
  const ctx = useContext(AccordionContext)
  if (!ctx) throw new Error(`<Accordion.${part}> must be rendered inside <Accordion>.`)
  return ctx
}

function useAccordionItem(part) {
  const ctx = useContext(AccordionItemContext)
  if (!ctx) throw new Error(`<Accordion.${part}> must be rendered inside <Accordion.Item>.`)
  return ctx
}

/** type="single" → at most one item open; type="multiple" → any number. */
function Accordion({ type = 'single', defaultValue = [], children }) {
  const [openItems, setOpenItems] = useState(defaultValue)
  const baseId = useId()

  const toggle = useCallback(
    (value) =>
      setOpenItems((prev) => {
        const isOpen = prev.includes(value)
        if (type === 'single') return isOpen ? [] : [value]
        return isOpen ? prev.filter((v) => v !== value) : [...prev, value]
      }),
    [type],
  )

  const ctx = useMemo(() => ({ openItems, toggle, baseId }), [openItems, toggle, baseId])
  return (
    <AccordionContext value={ctx}>
      <div className="list">{children}</div>
    </AccordionContext>
  )
}

/** Items get their OWN context, so Trigger/Content know which item they belong to. */
function AccordionItem({ value, children }) {
  const { openItems } = useAccordion('Item')
  const isOpen = openItems.includes(value)
  const ctx = useMemo(() => ({ value, isOpen }), [value, isOpen])
  return (
    <AccordionItemContext value={ctx}>
      <div className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 0, padding: 0 }}>
        {children}
      </div>
    </AccordionItemContext>
  )
}

function AccordionTrigger({ children }) {
  const { toggle, baseId } = useAccordion('Trigger')
  const { value, isOpen } = useAccordionItem('Trigger')
  return (
    <button
      type="button"
      id={`${baseId}-${value}-trigger`}
      aria-expanded={isOpen}
      aria-controls={`${baseId}-${value}-content`}
      onClick={() => toggle(value)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        width: '100%',
        padding: '12px 14px',
        background: 'none',
        border: 0,
        cursor: 'pointer',
        fontWeight: 600,
        textAlign: 'left',
        color: 'var(--text)',
      }}
    >
      <span>{children}</span>
      <Icon
        name="chevronDown"
        size={16}
        style={{ flex: 'none', transition: 'transform .3s', transform: isOpen ? 'rotate(180deg)' : 'none' }}
      />
    </button>
  )
}

function AccordionContent({ children }) {
  const { baseId } = useAccordion('Content')
  const { value, isOpen } = useAccordionItem('Content')
  return (
    // grid-template-rows 0fr → 1fr animates height without measuring the DOM.
    <div
      id={`${baseId}-${value}-content`}
      role="region"
      aria-labelledby={`${baseId}-${value}-trigger`}
      inert={!isOpen}
      style={{
        display: 'grid',
        gridTemplateRows: isOpen ? '1fr' : '0fr',
        transition: 'grid-template-rows .35s cubic-bezier(.22,1,.36,1)',
      }}
    >
      <div style={{ overflow: 'hidden' }}>
        <div className="small muted" style={{ padding: '0 14px 14px' }}>
          {children}
        </div>
      </div>
    </div>
  )
}

Accordion.Item = AccordionItem
Accordion.Trigger = AccordionTrigger
Accordion.Content = AccordionContent

const FAQ = [
  {
    id: 'what',
    q: 'What is a compound component?',
    a: 'A parent plus a set of parts that share implicit state — like <select> and <option>. Consumers compose the parts however they like.',
  },
  {
    id: 'why',
    q: 'Why not one component with many props?',
    a: 'Prop-heavy components (“apropcalypse”) become rigid. Compound parts let consumers reorder, wrap and style each piece.',
  },
  {
    id: 'how',
    q: 'How do the parts talk to each other?',
    a: 'Through React context created by the parent. Each part calls a hook like useAccordion() to read and update the shared state.',
  },
]

/* -------------------------------------------------------------------------- */
/* 3. Accordion — single vs multiple                                           */
/* -------------------------------------------------------------------------- */
function AccordionDemo() {
  const [type, setType] = useState('single')

  return (
    <Demo
      step={3}
      title="<Accordion> — nested contexts"
      description={
        <>
          Two levels of context: <code>Accordion</code> tracks open items, each <code>Accordion.Item</code> tells its
          Trigger and Content which item they belong to.
        </>
      }
    >
      <Segmented
        ariaLabel="Accordion type"
        value={type}
        onChange={setType}
        options={[
          { value: 'single', label: 'type="single"' },
          { value: 'multiple', label: 'type="multiple"' },
        ]}
      />
      {/* key={type} resets the open items when switching behaviour. */}
      <Accordion key={type} type={type} defaultValue={['what']}>
        {FAQ.map((item) => (
          <Accordion.Item key={item.id} value={item.id}>
            <Accordion.Trigger>{item.q}</Accordion.Trigger>
            <Accordion.Content>{item.a}</Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion>
    </Demo>
  )
}

/* =================================== Menu ================================== */
const MenuContext = createContext(null)

function useMenu(part) {
  const ctx = useContext(MenuContext)
  if (!ctx) throw new Error(`<Menu.${part}> must be rendered inside <Menu>.`)
  return ctx
}

function Menu({ children }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const id = useId()

  // Close when clicking anywhere outside the menu.
  useEffect(() => {
    if (!open) return
    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const close = useCallback((restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) buttonRef.current?.focus()
  }, [])

  const ctx = useMemo(() => ({ open, setOpen, close, buttonRef, id }), [open, close, id])

  return (
    <MenuContext value={ctx}>
      <div ref={rootRef} style={{ position: 'relative', display: 'inline-block' }}>
        {children}
      </div>
    </MenuContext>
  )
}

function MenuButton({ children }) {
  const { open, setOpen, buttonRef, id } = useMenu('Button')
  return (
    <Button
      ref={buttonRef}
      variant="secondary"
      iconRight="chevronDown"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={`${id}-menu`}
      onClick={() => setOpen((o) => !o)}
    >
      {children}
    </Button>
  )
}

function MenuList({ children }) {
  const { open, close, id } = useMenu('List')
  const listRef = useRef(null)

  // Move focus into the menu when it opens.
  useEffect(() => {
    if (open) listRef.current?.querySelector('[role="menuitem"]:not(:disabled)')?.focus()
  }, [open])

  function onKeyDown(event) {
    const items = [...listRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)')]
    const index = items.indexOf(document.activeElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      items[(index + 1) % items.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      items[(index - 1 + items.length) % items.length]?.focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'Tab') {
      close(false)
    }
  }

  if (!open) return null
  return (
    <div
      ref={listRef}
      id={`${id}-menu`}
      role="menu"
      className="glass pop"
      onKeyDown={onKeyDown}
      style={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        left: 0,
        zIndex: 20,
        minWidth: 220,
        padding: 6,
        borderRadius: 14,
        display: 'grid',
        gap: 2,
        background: 'color-mix(in srgb, var(--bg) 84%, transparent)',
      }}
    >
      {children}
    </div>
  )
}

function MenuItem({ icon, danger, disabled, onSelect, children }) {
  const { close } = useMenu('Item')
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      className="btn btn-ghost btn-sm"
      style={{ justifyContent: 'flex-start', width: '100%', color: danger ? 'var(--rose)' : undefined }}
      onClick={() => {
        onSelect?.()
        close()
      }}
    >
      {icon && <Icon name={icon} size={15} />}
      {children}
    </button>
  )
}

function MenuDivider() {
  useMenu('Divider')
  return <hr className="divider" />
}

Menu.Button = MenuButton
Menu.List = MenuList
Menu.Item = MenuItem
Menu.Divider = MenuDivider

/* -------------------------------------------------------------------------- */
/* 4. Dropdown menu                                                            */
/* -------------------------------------------------------------------------- */
function MenuDemo() {
  const { logs, log, clear } = useLogs()

  return (
    <Demo
      step={4}
      title="<Menu> — a headless-style dropdown"
      description="Open state, outside-click, Escape, arrow keys and focus return all live in <Menu>; consumers just declare items."
    >
      <div className="row">
        <Menu>
          <Menu.Button>Actions</Menu.Button>
          <Menu.List>
            <Menu.Item icon="file" onSelect={() => log('Edit selected', 'cyan')}>
              Edit
            </Menu.Item>
            <Menu.Item icon="copy" onSelect={() => log('Duplicate selected', 'violet')}>
              Duplicate
            </Menu.Item>
            <Menu.Item icon="link" onSelect={() => log('Share link copied', 'green')}>
              Share
            </Menu.Item>
            <Menu.Item icon="lock" disabled>
              Archive (disabled)
            </Menu.Item>
            <Menu.Divider />
            <Menu.Item icon="trash" danger onSelect={() => log('Delete selected', 'rose')}>
              Delete
            </Menu.Item>
          </Menu.List>
        </Menu>
        <span className="tiny subtle">
          Try <span className="kbd">↓</span> <span className="kbd">↑</span> <span className="kbd">Esc</span>
        </span>
      </div>
      <LogPanel logs={logs} onClear={clear} height={150} emptyText="Pick a menu item…" />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Guard rails — parts used outside their parent                            */
/* -------------------------------------------------------------------------- */
class PartBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    return this.state.error ? this.props.fallback(this.state.error) : this.props.children
  }
}

function GuardRailsDemo() {
  const [broken, setBroken] = useState(false)

  return (
    <Demo
      step={5}
      title="Guard rails"
      description="A part without its parent has no state to read. Throwing a descriptive error from the context hook beats a confusing undefined crash."
      badge={<Badge tone={broken ? 'rose' : 'green'}>{broken ? 'misused' : 'valid'}</Badge>}
    >
      <Switch checked={broken} onChange={setBroken} label="Render <Tabs.Tab> outside <Tabs>" />
      {broken ? (
        <PartBoundary
          fallback={(error) => (
            <Callout tone="danger" title="Caught by an error boundary">
              <code style={{ whiteSpace: 'normal' }}>{error.message}</code>
            </Callout>
          )}
        >
          <Tabs.Tab value="orphan">Orphan tab</Tabs.Tab>
        </PartBoundary>
      ) : (
        <Tabs defaultValue="ok">
          <Tabs.List label="Valid usage">
            <Tabs.Tab value="ok">Inside &lt;Tabs&gt; ✓</Tabs.Tab>
          </Tabs.List>
        </Tabs>
      )}
      <Callout tone="info">React also logs the caught error to the console in development — that is expected.</Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function CompoundComponentsExercise() {
  return (
    <DemoGrid>
      <UncontrolledTabsDemo />
      <ControlledTabsDemo />
      <AccordionDemo />
      <MenuDemo />
      <GuardRailsDemo />
      <Notes
        items={[
          <>
            Compound components = a parent that <strong>owns state</strong> + parts that <strong>share it implicitly</strong>{' '}
            via context. Think <code>{'<select>'}</code> + <code>{'<option>'}</code>.
          </>,
          <>
            Consumers get a <strong>declarative, flexible API</strong>: they choose order, wrapping markup and styling instead
            of passing a dozen config props.
          </>,
          <>
            Expose parts as static properties (<code>Tabs.Tab = Tab</code>) or named exports — both are common.
          </>,
          <>
            Support <strong>controlled and uncontrolled</strong> modes: <code>value</code> + <code>onValueChange</code> vs{' '}
            <code>defaultValue</code> — the same contract as native inputs.
          </>,
          <>
            Each part’s hook should <strong>throw a clear error</strong> when its context is missing.
          </>,
          <>
            <code>useMemo</code> the context value so every part doesn’t re-render on unrelated parent renders.
          </>,
          <>
            Use <code>useId</code> to wire up ARIA (<code>aria-controls</code>, <code>aria-labelledby</code>) and handle the
            keyboard patterns from WAI-ARIA.
          </>,
          <>
            This is how headless libraries work — Radix UI, Headless UI, Reach UI, React Aria.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
