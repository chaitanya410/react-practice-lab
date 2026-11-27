import { useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, Icon, Notes, Segmented, Skeleton, Switch } from '../../components/ui'
import { users } from '../../lib/fakeApi'

/* -------------------------------------------------------------------------- */
/* 1. Ternary — render one thing or another                                    */
/* -------------------------------------------------------------------------- */
function AuthPanel() {
  const [user, setUser] = useState(null)

  return (
    <Demo
      step={1}
      title="Ternary: either / or"
      description={
        <>
          Use <code>{'condition ? <A /> : <B />'}</code> when exactly one of two things should render. It also works inline
          for text, classes and props.
        </>
      }
      badge={<Badge tone={user ? 'green' : 'slate'}>{user ? 'signed in' : 'guest'}</Badge>}
    >
      {user ? (
        <div className="panel row between fade-in" key="in">
          <div className="row-nowrap" style={{ gap: 12 }}>
            <span className="avatar" style={{ '--tone': `var(--${user.tone})` }}>
              {user.initials}
            </span>
            <div>
              <div className="bold">Welcome back, {user.name.split(' ')[0]}!</div>
              <div className="tiny subtle">{user.role}</div>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setUser(null)}>
            Sign out
          </Button>
        </div>
      ) : (
        <div className="panel row between fade-in" key="out">
          <div className="row-nowrap muted small" style={{ gap: 10 }}>
            <Icon name="lock" size={18} />
            You are browsing as a guest.
          </div>
          <Button size="sm" onClick={() => setUser(users[0])}>
            Sign in
          </Button>
        </div>
      )}
      <p className="tiny subtle">
        Inline ternary: this sentence says you are {user ? <strong className="text-green">authenticated</strong> : <strong>anonymous</strong>}.
      </p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Logical && — and the infamous "0" gotcha                                 */
/* -------------------------------------------------------------------------- */
function ZeroGotcha() {
  const [count, setCount] = useState(0)

  return (
    <Demo
      step={2}
      title="Logical && — and the “0” gotcha"
      description={
        <>
          <code>{'cond && <X />'}</code> renders X only when cond is truthy. But <code>{'{count && …}'}</code> renders a
          stray <strong>0</strong>: React renders numbers, while <code>false</code>, <code>null</code> and{' '}
          <code>undefined</code> render nothing.
        </>
      }
    >
      <div className="panel row between">
        <span className="bold">Unread messages</span>
        <div className="row-nowrap">
          <Button variant="secondary" size="sm" iconOnly icon="minus" aria-label="Fewer" onClick={() => setCount((c) => Math.max(0, c - 1))} />
          <span className="big-number" style={{ fontSize: 32, minWidth: 36, textAlign: 'center' }}>
            {count}
          </span>
          <Button variant="secondary" size="sm" iconOnly icon="plus" aria-label="More" onClick={() => setCount((c) => c + 1)} />
        </div>
      </div>

      <div className="grid-2">
        <div className="panel stack-sm">
          <span className="tiny mono text-rose">{'{count && <Badge />}'}</span>
          <div className="row-nowrap" style={{ minHeight: 28 }}>
            <Icon name="mail" />
            {/* ❌ When count is 0 this renders the number 0 into the DOM. */}
            {count && <Badge tone="rose">{count} new</Badge>}
          </div>
        </div>
        <div className="panel stack-sm">
          <span className="tiny mono text-green">{'{count > 0 && <Badge />}'}</span>
          <div className="row-nowrap" style={{ minHeight: 28 }}>
            <Icon name="mail" />
            {/* ✅ A real boolean on the left side never leaks into the UI. */}
            {count > 0 && <Badge tone="green">{count} new</Badge>}
          </div>
        </div>
      </div>
      <Callout tone="warning">
        Set the counter to 0 and look at the left box. Fix it with <code>{'count > 0'}</code>, <code>!!count</code> or a
        ternary returning <code>null</code>.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Early returns (and returning null)                                       */
/* -------------------------------------------------------------------------- */
const STATUSES = [
  { value: 'loading', label: 'loading' },
  { value: 'error', label: 'error' },
  { value: 'empty', label: 'empty' },
  { value: 'success', label: 'success' },
  { value: 'hidden', label: 'null' },
]

// Guard clauses at the top keep the "happy path" un-indented and easy to read.
function TeamList({ status }) {
  if (status === 'hidden') return null // render nothing at all

  if (status === 'loading') {
    return (
      <div className="list">
        {[0, 1, 2].map((i) => (
          <div key={i} className="list-item">
            <Skeleton width={36} height={36} radius={12} />
            <div className="grow stack-sm">
              <Skeleton width="55%" height={12} />
              <Skeleton width="35%" height={10} />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (status === 'error') {
    return (
      <Callout tone="danger" title="Could not load the team">
        The server answered with 500. Please try again in a moment.
      </Callout>
    )
  }

  if (status === 'empty') return <Empty icon="users">No team members yet — invite someone!</Empty>

  return (
    <ul className="list">
      {users.slice(0, 3).map((u) => (
        <li key={u.id} className="list-item">
          <span className="avatar" style={{ '--tone': `var(--${u.tone})` }}>
            {u.initials}
          </span>
          <div className="grow">
            <div className="bold small">{u.name}</div>
            <div className="tiny subtle">{u.role}</div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function EarlyReturnDemo() {
  const [status, setStatus] = useState('loading')

  return (
    <Demo
      step={3}
      title="Early returns & null"
      description={
        <>
          Handle loading / error / empty states with <strong>guard clauses</strong> before the main JSX. Returning{' '}
          <code>null</code> renders nothing (the component still exists and keeps its hooks).
        </>
      }
    >
      <Segmented options={STATUSES} value={status} onChange={setStatus} ariaLabel="Request status" />
      <div style={{ minHeight: 150 }}>
        <TeamList status={status} />
        {status === 'hidden' && <p className="tiny subtle">↑ TeamList returned null, so nothing was rendered.</p>}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Lookup objects instead of if/else chains                                 */
/* -------------------------------------------------------------------------- */
const ORDER_STATUS = {
  placed: { label: 'Order placed', icon: 'checkCircle', tone: 'violet', text: 'We’ve received your order.' },
  packed: { label: 'Packed', icon: 'cube', tone: 'amber', text: 'Your items are packed and ready to ship.' },
  shipped: { label: 'Shipped', icon: 'send', tone: 'cyan', text: 'On the way — expected in 2 days.' },
  delivered: { label: 'Delivered', icon: 'home', tone: 'green', text: 'Delivered to your doorstep. Enjoy!' },
  cancelled: { label: 'Cancelled', icon: 'x', tone: 'rose', text: 'This order was cancelled and refunded.' },
}
const STEPS = ['placed', 'packed', 'shipped', 'delivered']

function StatusMapDemo() {
  const [status, setStatus] = useState('shipped')
  const config = ORDER_STATUS[status] // one lookup replaces a whole switch statement
  const reached = STEPS.indexOf(status)

  return (
    <Demo
      step={4}
      title="Lookup maps (enum pattern)"
      description="When there are many cases, map each value to its UI config (or component) in an object. It scales better than nested ternaries or long if/else chains."
      badge={<Badge tone={config.tone}>{status}</Badge>}
    >
      <div className="row">
        {Object.keys(ORDER_STATUS).map((key) => (
          <button key={key} type="button" className="chip" aria-pressed={status === key} onClick={() => setStatus(key)}>
            {key}
          </button>
        ))}
      </div>

      <div className="row-nowrap panel" style={{ gap: 6 }}>
        {STEPS.map((step, i) => {
          const done = status !== 'cancelled' && i <= reached
          return (
            <div key={step} className="grow stack-sm" style={{ alignItems: 'center' }}>
              <div
                style={{
                  width: '100%',
                  height: 6,
                  borderRadius: 99,
                  background: done ? 'var(--accent-gradient)' : 'rgba(127,127,170,0.2)',
                  transition: 'background .3s',
                }}
              />
              <span className="tiny" style={{ color: done ? 'var(--text)' : 'var(--text-3)' }}>
                {step}
              </span>
            </div>
          )
        })}
      </div>

      <div className="list-item fade-in" key={status} data-tone={config.tone}>
        <span className="nav-group-icon" style={{ width: 40, height: 40, borderRadius: 12 }}>
          <Icon name={config.icon} size={20} />
        </span>
        <div>
          <div className="bold">{config.label}</div>
          <div className="small muted">{config.text}</div>
        </div>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Unmount vs hide                                                          */
/* -------------------------------------------------------------------------- */
function DraftBox() {
  const [text, setText] = useState('')
  return (
    <textarea
      className="textarea"
      style={{ minHeight: 80 }}
      placeholder="Type something, then toggle visibility…"
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  )
}

function MountVsHide() {
  const [visible, setVisible] = useState(true)

  return (
    <Demo
      step={5}
      title="Unmount vs hide"
      description={
        <>
          <code>{'{visible && <DraftBox />}'}</code> <strong>unmounts</strong> the component, destroying its state. Hiding
          it with CSS (or <code>{'<Activity>'}</code>) keeps the state alive.
        </>
      }
    >
      <Switch checked={visible} onChange={setVisible} label={visible ? 'Visible' : 'Hidden'} />
      <div className="grid-2">
        <div className="panel stack-sm">
          <span className="tiny mono text-rose">{'{visible && <DraftBox />}'}</span>
          {visible ? <DraftBox /> : <span className="tiny subtle">unmounted — state destroyed</span>}
        </div>
        <div className="panel stack-sm">
          <span className="tiny mono text-green">{'<div hidden={!visible}>'}</span>
          <div hidden={!visible}>
            <DraftBox />
          </div>
          {!visible && <span className="tiny subtle">hidden — state preserved</span>}
        </div>
      </div>
      <p className="tiny subtle">Type in both boxes, hide, then show again: only the right one remembers your text.</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function ConditionalRenderingExercise() {
  return (
    <DemoGrid>
      <AuthPanel />
      <ZeroGotcha />
      <EarlyReturnDemo />
      <StatusMapDemo />
      <MountVsHide />
      <Notes
        items={[
          <>
            JSX is just JavaScript — use any expression: <strong>ternaries</strong>, <code>&&</code>, variables, or plain{' '}
            <code>if</code> statements before the <code>return</code>.
          </>,
          <>
            <code>{'a && <B />'}</code> returns <code>a</code> when it is falsy. Numbers like <code>0</code> and{' '}
            <code>NaN</code> get rendered — always put a real boolean on the left.
          </>,
          <>
            <code>false</code>, <code>null</code>, <code>undefined</code> and <code>true</code> render nothing. Returning{' '}
            <code>null</code> from a component renders nothing but the component still runs its hooks.
          </>,
          <>
            Prefer <strong>early returns</strong> for loading / error / empty states — the main JSX stays flat and readable.
          </>,
          <>
            Replace long <code>if/else</code> or <code>switch</code> chains with a <strong>lookup object</strong> mapping
            each value to config or a component.
          </>,
          <>
            Avoid deeply nested ternaries; extract a small component or a variable instead.
          </>,
          <>
            Conditionally rendering a component <strong>unmounts</strong> it and resets its state; hiding with CSS or{' '}
            <code>{'<Activity mode="hidden">'}</code> preserves it.
          </>,
          <>
            Hooks must never be called conditionally — put the condition <strong>inside</strong> the hook or render a
            different component instead.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
