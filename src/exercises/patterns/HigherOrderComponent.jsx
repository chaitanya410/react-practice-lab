import { useEffect, useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Icon, LogPanel, Notes, Skeleton, Stat, Switch } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { api, users } from '../../lib/fakeApi'

/*
 * A Higher-Order Component (HOC) is a FUNCTION that takes a component and returns a
 * NEW component that renders the original one with extra behaviour or props:
 *
 *    const Enhanced = withSomething(BaseComponent)
 *
 * Every HOC below is applied at MODULE level — never inside a render function.
 */

/** Nice names in React DevTools: "withLoading(UserList)" instead of "Anonymous". */
function getDisplayName(Component) {
  return Component.displayName || Component.name || 'Component'
}

/* -------------------------------------------------------------------------- */
/* 1. withLoading — show a skeleton while `isLoading` is true                  */
/* -------------------------------------------------------------------------- */
function withLoading(WrappedComponent, { rows = 4 } = {}) {
  function WithLoading({ isLoading, ...props }) {
    // The HOC "owns" the isLoading prop and does NOT pass it down.
    if (isLoading) {
      return (
        <div className="stack-sm" aria-busy="true">
          {Array.from({ length: rows }, (_, i) => (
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
    // Everything else is forwarded untouched.
    return <WrappedComponent {...props} />
  }
  WithLoading.displayName = `withLoading(${getDisplayName(WrappedComponent)})`
  return WithLoading
}

function UserList({ users: list }) {
  return (
    <ul className="list">
      {list.map((user) => (
        <li key={user.id} className="list-item">
          <span className="avatar" data-tone={user.tone}>
            {user.initials}
          </span>
          <div className="grow">
            <div className="bold truncate">{user.name}</div>
            <div className="tiny subtle truncate">
              {user.role} · {user.city}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

// ✅ Created once, at module level.
const UserListWithLoading = withLoading(UserList)

function LoadingDemo() {
  const [team, setTeam] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [requests, setRequests] = useState(1)

  // Initial load — state starts as "loading", so the effect only sets state asynchronously.
  useEffect(() => {
    const controller = new AbortController()
    api
      .getUsers({ signal: controller.signal, delay: 1200 })
      .then((data) => {
        setTeam(data.slice(0, 4))
        setIsLoading(false)
      })
      .catch(() => {}) // aborted on unmount — nothing to do
    return () => controller.abort()
  }, [])

  async function reload() {
    setIsLoading(true)
    setRequests((n) => n + 1)
    const data = await api.getUsers({ delay: 1200 })
    // Shuffle a little so the reload is visible.
    setTeam(data.slice(requests % 4, (requests % 4) + 4))
    setIsLoading(false)
  }

  return (
    <Demo
      step={1}
      title="withLoading — skeleton while fetching"
      description={
        <>
          The base <code>UserList</code> knows nothing about loading. The HOC intercepts an <code>isLoading</code> prop and
          renders a skeleton instead.
        </>
      }
      badge={<Badge tone={isLoading ? 'cyan' : 'green'}>{isLoading ? 'loading' : `${requests} request(s)`}</Badge>}
    >
      <UserListWithLoading isLoading={isLoading} users={team} />
      <div className="row between">
        <code>{UserListWithLoading.displayName}</code>
        <Button variant="secondary" size="sm" icon="refresh" loading={isLoading} onClick={reload}>
          Reload
        </Button>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. withAuth — gate a component behind a login                               */
/* -------------------------------------------------------------------------- */
function withAuth(WrappedComponent) {
  function WithAuth({ user, onLogin, ...props }) {
    if (!user) {
      return (
        <div className="empty">
          <Icon name="lock" size={22} />
          <div>This report is only visible to signed-in users.</div>
          <Button size="sm" icon="user" onClick={onLogin}>
            Log in as {users[0].name.split(' ')[0]}
          </Button>
        </div>
      )
    }
    // Inject the authenticated user into the wrapped component.
    return <WrappedComponent {...props} user={user} />
  }
  WithAuth.displayName = `withAuth(${getDisplayName(WrappedComponent)})`
  return WithAuth
}

function SalaryReport({ user, quarter }) {
  return (
    <div className="stack fade-in">
      <div className="row-nowrap">
        <span className="avatar" data-tone={user.tone}>
          {user.initials}
        </span>
        <div className="grow">
          <div className="bold">Welcome back, {user.name.split(' ')[0]}</div>
          <div className="tiny subtle">Payroll report · {quarter}</div>
        </div>
      </div>
      <div className="grid-3">
        <Stat label="Headcount" value="48" tone="violet" />
        <Stat label="Payroll" value="₹1.9 Cr" tone="cyan" />
        <Stat label="Growth" value="+12%" tone="green" />
      </div>
    </div>
  )
}

const ProtectedSalaryReport = withAuth(SalaryReport)

function AuthDemo() {
  const [user, setUser] = useState(null)

  return (
    <Demo
      step={2}
      title="withAuth — protect a component"
      description="A cross-cutting concern (authentication) is written once and reused on any component. Unrelated props such as quarter pass straight through."
      badge={
        <Badge tone={user ? 'green' : 'slate'} icon={user ? 'checkCircle' : 'lock'}>
          {user ? 'signed in' : 'guest'}
        </Badge>
      }
    >
      <ProtectedSalaryReport user={user} onLogin={() => setUser(users[0])} quarter="Q3 FY26" />
      {user && (
        <Button variant="ghost" size="sm" icon="x" onClick={() => setUser(null)}>
          Log out
        </Button>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. withLogger — observe the lifecycle of any component                     */
/* -------------------------------------------------------------------------- */
function withLogger(WrappedComponent) {
  const name = getDisplayName(WrappedComponent)

  function WithLogger({ onLog, ...props }) {
    const hasMounted = useRef(false)

    // Mount / unmount (onLog is stable because useLogs wraps it in useCallback).
    useEffect(() => {
      onLog(`<${name}> mounted`, 'green')
      return () => onLog(`<${name}> unmounted`, 'rose')
    }, [onLog])

    // Log an update only when the wrapped component's props really change.
    // ⚠️ An effect with NO dependency array would be an infinite loop here: logging updates the
    // parent's state → the parent re-renders → this effect runs again → logs again → …
    const propsSnapshot = JSON.stringify(props)
    useEffect(() => {
      if (!hasMounted.current) {
        hasMounted.current = true
        return
      }
      onLog(`<${name}> updated · props ${propsSnapshot}`, 'cyan')
    }, [propsSnapshot, onLog])

    return <WrappedComponent {...props} />
  }
  WithLogger.displayName = `withLogger(${name})`
  return WithLogger
}

function ScoreCard({ player, score }) {
  return (
    <div className="panel row between">
      <div className="row-nowrap">
        <span className="avatar" data-tone="amber">
          <Icon name="star" size={16} />
        </span>
        <div>
          <div className="bold">{player}</div>
          <div className="tiny subtle">Leaderboard</div>
        </div>
      </div>
      <div className="big-number" style={{ fontSize: 40 }}>
        {score}
      </div>
    </div>
  )
}

const LoggedScoreCard = withLogger(ScoreCard)

function LoggerDemo() {
  const [visible, setVisible] = useState(true)
  const [score, setScore] = useState(120)
  const { logs, log, clear } = useLogs()

  return (
    <Demo
      step={3}
      title="withLogger — lifecycle tracing"
      description="The HOC adds effects around ScoreCard without touching its code. Toggle it and change its props to see mount, update and unmount."
    >
      {visible ? <LoggedScoreCard onLog={log} player="Diya" score={score} /> : <div className="empty">Unmounted</div>}
      <div className="row between">
        <Switch checked={visible} onChange={setVisible} label="Mounted" />
        <Button variant="secondary" size="sm" icon="plus" disabled={!visible} onClick={() => setScore((s) => s + 10)}>
          +10 points
        </Button>
      </div>
      <LogPanel logs={logs} onClear={clear} height={130} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Composing HOCs, curried HOC factories & forwarding refs                  */
/* -------------------------------------------------------------------------- */

/** compose(f, g, h)(C) === f(g(h(C))) — the same helper Redux ships. */
const compose =
  (...hocs) =>
  (BaseComponent) =>
    hocs.reduceRight((Acc, hoc) => hoc(Acc), BaseComponent)

/** A curried "HOC factory": withLabel('Bio') returns a HOC (like connect(mapState)(Comp)). */
const withLabel = (label) => (WrappedComponent) => {
  function WithLabel(props) {
    return (
      <label className="field">
        <span className="label">{label}</span>
        <WrappedComponent {...props} />
      </label>
    )
  }
  WithLabel.displayName = `withLabel(${getDisplayName(WrappedComponent)})`
  return WithLabel
}

function withCharCount(WrappedComponent, { max = 48 } = {}) {
  function WithCharCount(props) {
    const length = String(props.value ?? '').length
    return (
      <div className="stack-sm">
        {/* React 19: `ref` is a regular prop, so spreading props forwards it automatically. */}
        <WrappedComponent {...props} maxLength={max} />
        <div className="row between tiny">
          <span className="subtle">Max {max} characters</span>
          <span className={length >= max ? 'text-rose mono' : 'subtle mono'}>
            {length}/{max}
          </span>
        </div>
      </div>
    )
  }
  WithCharCount.displayName = `withCharCount(${getDisplayName(WrappedComponent)})`
  return WithCharCount
}

/** The innermost component receives `ref` like any other prop (no forwardRef in React 19). */
function TextInput({ ref, ...props }) {
  return <input ref={ref} className="input" {...props} />
}

const EnhancedInput = compose(withLabel('Your bio'), withCharCount)(TextInput)

function ComposeDemo() {
  const inputRef = useRef(null)
  const [bio, setBio] = useState('I love building UIs with React')

  return (
    <Demo
      step={4}
      title="Compose HOCs & forward refs"
      description={
        <>
          <code>compose(withLabel(…), withCharCount)(TextInput)</code> stacks two HOCs. The <code>ref</code> passed to the
          outermost component still reaches the real <code>{'<input>'}</code>.
        </>
      }
    >
      <EnhancedInput ref={inputRef} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell us about you" />
      <div className="row">
        <Button icon="target" onClick={() => inputRef.current?.focus()}>
          Focus through 2 HOCs
        </Button>
        <Button variant="secondary" onClick={() => inputRef.current?.select()}>
          Select text
        </Button>
      </div>
      <div className="panel stack-sm">
        <div className="panel-title" style={{ margin: 0 }}>
          displayName · what React DevTools shows
        </div>
        <code style={{ whiteSpace: 'normal' }}>{EnhancedInput.displayName}</code>
      </div>
      <Callout tone="info" title="React 18 and earlier">
        Each HOC had to wrap its inner component in <code>forwardRef</code>, otherwise the ref stopped at the first wrapper.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. HOC vs custom hook — the same hover logic, two ways                      */
/* -------------------------------------------------------------------------- */
function withHover(WrappedComponent) {
  function WithHover(props) {
    const [hovered, setHovered] = useState(false)
    // Extra wrapper element + an implicitly injected `hovered` prop.
    return (
      <div onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
        <WrappedComponent {...props} hovered={hovered} />
      </div>
    )
  }
  WithHover.displayName = `withHover(${getDisplayName(WrappedComponent)})`
  return WithHover
}

function useHover() {
  const [hovered, setHovered] = useState(false)
  const bind = { onPointerEnter: () => setHovered(true), onPointerLeave: () => setHovered(false) }
  return [hovered, bind]
}

function HoverCard({ hovered, label, icon }) {
  return (
    <div
      className="panel stack-sm"
      style={{
        textAlign: 'center',
        transition: 'transform .3s, border-color .3s, box-shadow .3s',
        transform: hovered ? 'translateY(-3px)' : 'none',
        borderColor: hovered ? 'color-mix(in srgb, var(--violet) 60%, transparent)' : undefined,
        boxShadow: hovered ? '0 12px 30px -14px var(--violet)' : undefined,
      }}
    >
      <Icon name={icon} size={22} className={hovered ? 'text-violet' : 'subtle'} style={{ margin: '0 auto' }} />
      <div className="bold small">{label}</div>
      <div className="tiny subtle">{hovered ? 'hovered = true' : 'hover me'}</div>
    </div>
  )
}

const HoverCardWithHOC = withHover(HoverCard)

function HoverCardWithHook({ label, icon }) {
  const [hovered, bind] = useHover() // explicit: you can see exactly where `hovered` comes from
  return (
    <div {...bind}>
      <HoverCard hovered={hovered} label={label} icon={icon} />
    </div>
  )
}

function HocVsHookDemo() {
  return (
    <Demo
      step={5}
      title="HOC vs custom hook"
      description="Both cards share identical hover logic. Hooks made most logic-sharing HOCs unnecessary — but it helps to know both."
    >
      <div className="grid-2">
        <HoverCardWithHOC label="withHover(HoverCard)" icon="layers" />
        <HoverCardWithHook label="useHover()" icon="anchor" />
      </div>
      <div className="grid-2 small">
        <ul className="list">
          <li className="list-item tiny">Extra wrapper in the tree</li>
          <li className="list-item tiny">Props injected implicitly</li>
          <li className="list-item tiny">Risk of prop name collisions</li>
        </ul>
        <ul className="list">
          <li className="list-item tiny">No extra components</li>
          <li className="list-item tiny">Values are explicit</li>
          <li className="list-item tiny">Rename freely on destructure</li>
        </ul>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function HigherOrderComponentExercise() {
  return (
    <DemoGrid>
      <LoadingDemo />
      <AuthDemo />
      <LoggerDemo />
      <ComposeDemo />
      <HocVsHookDemo />
      <Notes
        items={[
          <>
            A HOC is a <strong>pure function</strong> <code>{'Component => EnhancedComponent'}</code>. It wraps the input
            component instead of mutating it.
          </>,
          <>
            Apply HOCs at <strong>module level</strong>. Calling <code>withX(Comp)</code> inside render creates a new
            component type every render, remounting the subtree and wiping its state.
          </>,
          <>
            Consume only the props the HOC owns (<code>isLoading</code>, <code>user</code>) and pass the rest through with{' '}
            <code>...props</code>.
          </>,
          <>
            Set <code>displayName</code> to <code>withX(Inner)</code> so React DevTools and error stacks stay readable.
          </>,
          <>
            <strong>Refs:</strong> in React 19 <code>ref</code> is a normal prop, so spreading props forwards it. In React 18
            every HOC needed <code>forwardRef</code>.
          </>,
          <>
            Compose with <code>compose(f, g)(C)</code> and write configurable HOCs as curried factories — the{' '}
            <code>connect(mapState)(Comp)</code> shape from React-Redux.
          </>,
          <>
            Pitfalls: <strong>wrapper hell</strong>, prop collisions, implicit dependencies, and static methods that are not
            copied (use <code>hoist-non-react-statics</code>).
          </>,
          <>
            Today prefer <strong>custom hooks</strong> for sharing logic. HOCs still fit wrappers around rendering —{' '}
            <code>React.memo</code> itself is a HOC, as are route guards and <code>withErrorBoundary</code>.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
