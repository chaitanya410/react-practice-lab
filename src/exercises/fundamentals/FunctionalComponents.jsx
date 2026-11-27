import { Fragment, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Icon, Notes, Segmented, Switch } from '../../components/ui'
import { users } from '../../lib/fakeApi'

/* -------------------------------------------------------------------------- */
/* 1. Props, destructuring & default values                                    */
/* -------------------------------------------------------------------------- */
const TONES = ['violet', 'cyan', 'pink', 'green', 'amber']
const EMOJIS = ['👋', '🚀', '⚛️', '🎉', '☕']

// Destructure props right in the signature and give optional ones a default value.
// Defaults only kick in when the prop is `undefined` — not for '' or null.
function Greeting({ name = 'Developer', emoji = '👋', tone = 'violet', compact = false }) {
  const size = compact ? 32 : 46
  return (
    <div className="list-item" style={{ padding: compact ? '8px 12px' : '16px 18px', gap: compact ? 10 : 14 }}>
      <span className="avatar" style={{ '--tone': `var(--${tone})`, width: size, height: size, fontSize: compact ? 15 : 21 }}>
        {emoji}
      </span>
      <div className="grow">
        <div className="bold" style={{ fontSize: compact ? 14 : 17 }}>
          Hello, {name}!
        </div>
        {!compact && <div className="tiny subtle">I am rendered purely from my props — change them below.</div>}
      </div>
    </div>
  )
}

function PropsDemo() {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('👋')
  const [tone, setTone] = useState('violet')
  const [compact, setCompact] = useState(false)

  // The JSX the parent is effectively writing — props are just attributes.
  const usage = `<Greeting${name ? ` name="${name}"` : ''} emoji="${emoji}" tone="${tone}"${compact ? ' compact' : ''} />`

  return (
    <Demo
      step={1}
      title="Props, destructuring & defaults"
      description={
        <>
          Props are a component’s arguments. Destructure them in the signature and give optional ones{' '}
          <strong>default values</strong> — clear the name to see <code>{"name = 'Developer'"}</code> kick in.
        </>
      }
    >
      {/* `name || undefined` → an empty string would NOT trigger the default, undefined does. */}
      <Greeting name={name || undefined} emoji={emoji} tone={tone} compact={compact} />

      <div className="grid-2">
        <Field label="name">
          {(id) => (
            <input
              id={id}
              className="input"
              placeholder="(empty → default)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>
        <Field label="emoji">
          {(id) => (
            <select id={id} className="select" value={emoji} onChange={(e) => setEmoji(e.target.value)}>
              {EMOJIS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <div className="row between">
        <div className="row" role="group" aria-label="tone">
          {TONES.map((t) => (
            <button key={t} type="button" className="chip" aria-pressed={tone === t} onClick={() => setTone(t)}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: `var(--${t})` }} />
              {t}
            </button>
          ))}
        </div>
        <Switch checked={compact} onChange={setCompact} label="compact" />
      </div>

      <pre className="json-view">{usage}</pre>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Composition & children                                                   */
/* -------------------------------------------------------------------------- */

// A generic layout component: it knows nothing about users. Content arrives through
// `children`, and extra "slots" arrive as JSX props (actions, footer).
function Card({ title, icon, actions, footer, children }) {
  return (
    <div className="panel stack">
      <div className="row between">
        <span className="row-nowrap bold" style={{ gap: 8 }}>
          {icon && <Icon name={icon} size={16} />}
          {title}
        </span>
        {actions}
      </div>
      {children}
      {footer && (
        <>
          <hr className="divider" />
          <div className="tiny subtle">{footer}</div>
        </>
      )}
    </div>
  )
}

function Avatar({ user, size = 44 }) {
  return (
    <span className="avatar" style={{ '--tone': `var(--${user.tone})`, width: size, height: size, fontSize: size * 0.34 }}>
      {user.initials}
    </span>
  )
}

function UserInfo({ user }) {
  return (
    <div className="grow">
      <div className="bold truncate">{user.name}</div>
      <div className="small subtle truncate">
        {user.role} · {user.city}
      </div>
    </div>
  )
}

// Small, focused components composed into a bigger one.
function ProfileCard({ user, onMessage }) {
  return (
    <Card
      title="Team member"
      icon="user"
      actions={<Badge tone={user.tone}>@{user.username}</Badge>}
      footer={
        <>
          Built from <code>Card</code> + <code>Avatar</code> + <code>UserInfo</code>
        </>
      }
    >
      <div className="row-nowrap" style={{ gap: 14 }}>
        <Avatar user={user} />
        <UserInfo user={user} />
      </div>
      <Button size="sm" variant="secondary" icon="mail" onClick={() => onMessage(user)}>
        Message {user.name.split(' ')[0]}
      </Button>
    </Card>
  )
}

function CompositionDemo() {
  const [userId, setUserId] = useState(users[0].id)
  const [messaged, setMessaged] = useState(null)
  const user = users.find((u) => u.id === userId)

  return (
    <Demo
      step={2}
      title="Composition & children"
      description={
        <>
          React favours <strong>composition over inheritance</strong>. Build small parts, then nest them. Anything between
          a component’s tags arrives as <code>props.children</code>.
        </>
      }
    >
      <div className="row">
        {users.slice(0, 5).map((u) => (
          <button
            key={u.id}
            type="button"
            className="chip"
            aria-pressed={u.id === userId}
            onClick={() => {
              setUserId(u.id)
              setMessaged(null)
            }}
          >
            {u.name.split(' ')[0]}
          </button>
        ))}
      </div>

      {/* A function passed as a prop lets the child talk back to the parent. */}
      <ProfileCard user={user} onMessage={setMessaged} />

      {messaged && (
        <Callout tone="success" title="Callback prop fired">
          <code>onMessage</code> was called by the child with <strong>{messaged.name}</strong>.
        </Callout>
      )}

      <Card title="Same Card, different children" icon="layers">
        <p className="small muted">Card does not care what it wraps — that is the power of children.</p>
      </Card>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Fragments                                                                */
/* -------------------------------------------------------------------------- */
const GLOSSARY = [
  { term: 'Props', def: 'Read-only inputs a parent passes to a child.' },
  { term: 'State', def: 'Data a component owns and can change over time.' },
  { term: 'Children', def: 'The JSX nested between a component’s opening and closing tags.' },
  { term: 'Fragment', def: 'Groups siblings without adding an extra DOM node.' },
]

const FRAGMENT_MODES = [
  { value: 'fragment', label: '<Fragment>' },
  { value: 'div', label: '<div> wrapper' },
]

function FragmentDemo() {
  const [mode, setMode] = useState('fragment')

  return (
    <Demo
      step={3}
      title="Fragments"
      description={
        <>
          A component must return one root. <code>{'<>…</>'}</code> groups siblings <strong>without</strong> an extra DOM
          node — essential inside grids, tables and <code>{'<dl>'}</code>. Use <code>{'<Fragment key>'}</code> in lists.
        </>
      }
      badge={<Badge tone={mode === 'fragment' ? 'green' : 'rose'}>{mode === 'fragment' ? 'layout ok' : 'layout broken'}</Badge>}
    >
      <Segmented options={FRAGMENT_MODES} value={mode} onChange={setMode} ariaLabel="Wrapper" />

      {/* A 2-column CSS grid: every <dt>/<dd> must be a DIRECT child to land in the right column. */}
      <dl className="panel" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '10px 18px', margin: 0 }}>
        {GLOSSARY.map((item) =>
          mode === 'fragment' ? (
            // The short syntax <>…</> cannot take a key — use <Fragment key=…> in lists.
            <Fragment key={item.term}>
              <dt className="bold text-violet">{item.term}</dt>
              <dd className="small muted" style={{ margin: 0 }}>
                {item.def}
              </dd>
            </Fragment>
          ) : (
            <div key={item.term} style={{ outline: '1px dashed var(--rose)', borderRadius: 8, padding: 6 }}>
              <dt className="bold text-violet">{item.term}</dt>
              <dd className="small muted" style={{ margin: 0 }}>
                {item.def}
              </dd>
            </div>
          ),
        )}
      </dl>

      <Callout tone={mode === 'fragment' ? 'success' : 'warning'}>
        {mode === 'fragment'
          ? 'Fragments disappear from the DOM, so each term and definition is a direct grid item.'
          : 'Each <div> becomes ONE grid cell, so terms and definitions are squashed into the first column.'}
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Purity & read-only props                                                 */
/* -------------------------------------------------------------------------- */

// ✅ Pure: same props in → same JSX out. No reading globals, no randomness, no side effects.
function PureBadge({ label }) {
  return <Badge tone="green">{label.toUpperCase()}</Badge>
}

// ❌ Impure: output changes between renders even though its props did not.
function ImpureBadge({ label }) {
  // oxlint-disable-next-line react/purity -- deliberately impure to show the problem
  const lucky = Math.floor(Math.random() * 100)
  return (
    <Badge tone="rose">
      {label.toUpperCase()} #{lucky}
    </Badge>
  )
}

function LockedLabel(props) {
  const [result, setResult] = useState(null)

  function tryToMutate() {
    try {
      // oxlint-disable-next-line react/immutability -- breaking the rule on purpose to show what happens
      props.text = 'Hacked!'
      setResult({
        tone: 'warning',
        message: 'No error in this build (props are only frozen in development) — but it is still a bug.',
      })
    } catch (error) {
      setResult({ tone: 'success', message: `React blocked it: ${error.message}` })
    }
  }

  return (
    <div className="stack-sm">
      <div className="row between panel">
        <span className="mono small">props.text = “{props.text}”</span>
        <Button size="sm" variant="danger" onClick={tryToMutate}>
          Try props.text = …
        </Button>
      </div>
      {result && <Callout tone={result.tone}>{result.message}</Callout>}
    </div>
  )
}

function PurityDemo() {
  const [, setTick] = useState(0)

  return (
    <Demo
      step={4}
      title="Pure components & read-only props"
      description="Components should behave like pure functions of their props. A child must never modify the props it receives — only the owner of the data can change it."
    >
      <div className="grid-2">
        <div className="panel stack-sm">
          <span className="tiny subtle">Pure</span>
          <PureBadge label="react" />
        </div>
        <div className="panel stack-sm">
          <span className="tiny subtle">Impure (Math.random in render)</span>
          <ImpureBadge label="react" />
        </div>
      </div>
      <Button variant="secondary" icon="refresh" onClick={() => setTick((t) => t + 1)}>
        Re-render parent (props unchanged)
      </Button>
      <LockedLabel text="Original" />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Rest & spread props                                                      */
/* -------------------------------------------------------------------------- */

// Pick the props this component cares about; forward everything else to the <input>.
function TextInput({ label, icon, hint, ...inputProps }) {
  return (
    <Field label={label} hint={hint}>
      {(id, describedBy) => (
        <div style={{ position: 'relative' }}>
          {icon && (
            <Icon
              name={icon}
              size={16}
              style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}
            />
          )}
          <input
            id={id}
            aria-describedby={describedBy}
            className="input"
            style={icon ? { paddingLeft: 38 } : undefined}
            {...inputProps}
          />
        </div>
      )}
    </Field>
  )
}

function RestSpreadDemo() {
  const [type, setType] = useState('text')
  const [disabled, setDisabled] = useState(false)
  const [maxLength, setMaxLength] = useState(20)

  const forwarded = { type, disabled, maxLength, placeholder: `A ${type} input…` }

  return (
    <Demo
      step={5}
      title="Rest & spread props"
      description={
        <>
          <code>{'({ label, icon, ...inputProps })'}</code> collects “everything else”, and <code>{'{...inputProps}'}</code>{' '}
          forwards it — the basis of every reusable design-system component.
        </>
      }
    >
      <TextInput
        label="Wrapped input"
        icon={type === 'password' ? 'lock' : type === 'email' ? 'mail' : 'search'}
        hint={`maxLength ${maxLength}`}
        {...forwarded}
      />
      <div className="grid-2">
        <Field label="type">
          {(id) => (
            <select id={id} className="select" value={type} onChange={(e) => setType(e.target.value)}>
              <option>text</option>
              <option>email</option>
              <option>password</option>
            </select>
          )}
        </Field>
        <Field label={`maxLength · ${maxLength}`}>
          {(id) => (
            <input
              id={id}
              type="range"
              className="range"
              min={5}
              max={40}
              value={maxLength}
              onChange={(e) => setMaxLength(Number(e.target.value))}
            />
          )}
        </Field>
      </div>
      <Switch checked={disabled} onChange={setDisabled} label="disabled" />
      <pre className="json-view">{`// ...inputProps forwarded to <input>\n${JSON.stringify(forwarded, null, 2)}`}</pre>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function FunctionalComponentsExercise() {
  return (
    <DemoGrid>
      <PropsDemo />
      <CompositionDemo />
      <FragmentDemo />
      <PurityDemo />
      <RestSpreadDemo />
      <Notes
        items={[
          <>
            A function component is a JavaScript function that takes a <strong>props object</strong> and returns JSX. Its
            name must start with a <strong>capital letter</strong> so JSX treats it as a component, not an HTML tag.
          </>,
          <>
            Props flow <strong>one way</strong>: parent → child. They are <strong>read-only</strong>; to change data, the
            owner passes a callback such as <code>onChange</code>.
          </>,
          <>
            Default values in destructuring (<code>{"{ size = 'md' }"}</code>) apply only when the prop is{' '}
            <code>undefined</code>. <code>defaultProps</code> is removed for function components in React 19.
          </>,
          <>
            <code>children</code> is just a prop. Combined with JSX-valued props (“slots”), it enables{' '}
            <strong>composition over inheritance</strong>.
          </>,
          <>
            Fragments (<code>{'<>…</>'}</code>) group elements without extra DOM. Use <code>{'<Fragment key>'}</code> when
            mapping.
          </>,
          <>
            Keep components <strong>pure</strong>: same inputs → same output, no side effects during render. Side effects
            belong in event handlers or effects.
          </>,
          <>
            <code>{'{...rest}'}</code> forwarding makes wrappers flexible, but be explicit about which props you consume to
            avoid leaking unknown attributes to the DOM.
          </>,
          <>
            Never define a component inside another component — it gets a new identity every render and its state is reset.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
