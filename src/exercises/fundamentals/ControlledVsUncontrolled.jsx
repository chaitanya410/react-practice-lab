import { useRef, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Icon, Notes } from '../../components/ui'

/* -------------------------------------------------------------------------- */
/* 1. Controlled form with live validation                                     */
/* -------------------------------------------------------------------------- */
const INITIAL_VALUES = { name: '', email: '', password: '', confirm: '', role: 'frontend', terms: false }

// Pure function: values in → errors out. Errors are DERIVED, never stored in state.
function validate(values) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Name is required.'
  else if (values.name.trim().length < 3) errors.name = 'Use at least 3 characters.'

  if (!values.email.trim()) errors.email = 'Email is required.'
  else if (!/^\S+@\S+\.\S+$/.test(values.email)) errors.email = 'Enter a valid email address.'

  if (values.password.length < 8) errors.password = 'Use at least 8 characters.'
  else if (!/\d/.test(values.password) || !/[A-Z]/.test(values.password)) errors.password = 'Add a number and an uppercase letter.'

  if (values.confirm !== values.password) errors.confirm = 'Passwords do not match.'
  if (!values.terms) errors.terms = 'Please accept the terms.'
  return errors
}

function passwordStrength(password) {
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  return score // 0 – 4
}
const STRENGTH = [
  { label: 'too weak', color: 'var(--rose)' },
  { label: 'weak', color: 'var(--rose)' },
  { label: 'fair', color: 'var(--amber)' },
  { label: 'good', color: 'var(--cyan)' },
  { label: 'strong', color: 'var(--green)' },
]

function ControlledSignup() {
  const [values, setValues] = useState(INITIAL_VALUES)
  const [touched, setTouched] = useState({})
  const [account, setAccount] = useState(null)

  const errors = validate(values)
  const errorCount = Object.keys(errors).length
  const strength = passwordStrength(values.password)

  // Show an error only once the user has left the field (or tried to submit).
  const errorFor = (field) => (touched[field] ? errors[field] : undefined)

  // One handler for every input — the `name` attribute says which field changed.
  function handleChange(event) {
    const { name, value, type, checked } = event.target
    setValues((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  function handleBlur(event) {
    const { name } = event.target
    setTouched((prev) => ({ ...prev, [name]: true }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    setTouched({ name: true, email: true, password: true, confirm: true, terms: true })
    if (errorCount > 0) return
    setAccount({ name: values.name.trim(), email: values.email, role: values.role })
    setValues(INITIAL_VALUES)
    setTouched({})
  }

  // Helper so every text input gets the same wiring.
  const textInput = (name, type = 'text', extra = {}) =>
    function renderInput(id, describedBy) {
      return (
        <input
          id={id}
          name={name}
          type={type}
          className="input"
          value={values[name]}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(errorFor(name))}
          aria-describedby={describedBy}
          {...extra}
        />
      )
    }

  return (
    <Demo
      wide
      step={1}
      title="Controlled form with live validation"
      description={
        <>
          React state is the <strong>single source of truth</strong>: every keystroke goes through{' '}
          <code>onChange → setState → value</code>. That makes validation, formatting and conditional UI trivial.
        </>
      }
      badge={<Badge tone={errorCount ? 'amber' : 'green'}>{errorCount ? `${errorCount} issues` : 'valid'}</Badge>}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 20 }}>
        <form className="stack" onSubmit={handleSubmit} noValidate>
          <div className="grid-2">
            <Field label="Full name" error={errorFor('name')}>
              {textInput('name', 'text', { placeholder: 'Aarav Sharma', autoComplete: 'name' })}
            </Field>
            <Field label="Role">
              {(id) => (
                <select id={id} name="role" className="select" value={values.role} onChange={handleChange}>
                  <option value="frontend">Frontend</option>
                  <option value="backend">Backend</option>
                  <option value="fullstack">Full-stack</option>
                </select>
              )}
            </Field>
          </div>
          <Field label="Email" error={errorFor('email')}>
            {textInput('email', 'email', { placeholder: 'you@example.dev', autoComplete: 'email' })}
          </Field>
          <div className="grid-2">
            <Field label="Password" error={errorFor('password')}>
              {textInput('password', 'password', { autoComplete: 'new-password' })}
            </Field>
            <Field label="Confirm password" error={errorFor('confirm')}>
              {textInput('confirm', 'password', { autoComplete: 'new-password' })}
            </Field>
          </div>

          {/* Strength meter — UI derived directly from the controlled value. */}
          <div className="stack-sm">
            <div className="row-nowrap" style={{ gap: 6 }}>
              {[1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className="grow"
                  style={{
                    height: 6,
                    borderRadius: 99,
                    background: strength >= level ? STRENGTH[strength].color : 'rgba(127,127,170,0.2)',
                    transition: 'background .3s',
                  }}
                />
              ))}
            </div>
            <span className="tiny subtle">Password strength: {values.password ? STRENGTH[strength].label : '—'}</span>
          </div>

          <div className="stack-sm">
            <label className="check-row">
              <input type="checkbox" name="terms" checked={values.terms} onChange={handleChange} onBlur={handleBlur} />
              I accept the terms and conditions
            </label>
            {errorFor('terms') && <span className="error-text">{errorFor('terms')}</span>}
          </div>

          <Button type="submit" icon="check">
            Create account
          </Button>
        </form>

        <div className="stack">
          <div className="panel-title" style={{ marginBottom: 0 }}>
            Live state
          </div>
          <pre className="json-view">
            {JSON.stringify({ ...values, password: '•'.repeat(values.password.length), confirm: '•'.repeat(values.confirm.length) }, null, 2)}
          </pre>
          <pre className="json-view" style={{ color: '#fcd34d' }}>
            {`// touched\n${JSON.stringify(touched)}`}
          </pre>
          {account && (
            <Callout tone="success" title="Account created">
              Welcome, {account.name}! ({account.role})
            </Callout>
          )}
        </div>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Uncontrolled — read values through refs                                  */
/* -------------------------------------------------------------------------- */
function UncontrolledRefs() {
  const nameRef = useRef(null)
  const cityRef = useRef(null)
  const newsletterRef = useRef(null)
  const [result, setResult] = useState(null)

  // The DOM owns the values. React only reads them when it needs them.
  function handleSubmit(event) {
    event.preventDefault()
    setResult({
      name: nameRef.current.value,
      city: cityRef.current.value,
      newsletter: newsletterRef.current.checked,
    })
  }

  return (
    <Demo
      step={2}
      title="Uncontrolled: refs"
      description={
        <>
          Give inputs a <code>defaultValue</code> and read them through refs on submit. No re-render per keystroke — handy
          for simple forms or integrating non-React code.
        </>
      }
    >
      <form className="stack" onSubmit={handleSubmit}>
        <Field label="Name">{(id) => <input id={id} ref={nameRef} className="input" defaultValue="Diya" />}</Field>
        <Field label="City">
          {(id) => (
            <select id={id} ref={cityRef} className="select" defaultValue="Pune">
              <option>Pune</option>
              <option>Mumbai</option>
              <option>Bengaluru</option>
            </select>
          )}
        </Field>
        <label className="check-row">
          <input type="checkbox" ref={newsletterRef} defaultChecked />
          Subscribe to the newsletter
        </label>
        <Button type="submit" variant="secondary" icon="eye">
          Read values from refs
        </Button>
      </form>
      {result && <pre className="json-view">{JSON.stringify(result, null, 2)}</pre>}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Uncontrolled — FormData                                                  */
/* -------------------------------------------------------------------------- */
const SKILLS = ['React', 'TypeScript', 'CSS', 'Testing']

function FormDataDemo() {
  const [result, setResult] = useState(null)

  function handleSubmit(event) {
    event.preventDefault()
    // Reads every named field of the form — no refs, no state.
    const formData = new FormData(event.currentTarget)
    setResult({
      ...Object.fromEntries(formData), // single values (last one wins for repeated names)
      skills: formData.getAll('skills'), // repeated names → use getAll()
    })
  }

  return (
    <Demo
      step={3}
      title="Uncontrolled: FormData"
      description={
        <>
          <code>new FormData(event.currentTarget)</code> collects every input by its <code>name</code>. This is the same
          model React 19 form <strong>actions</strong> build on.
        </>
      }
    >
      <form className="stack" onSubmit={handleSubmit} onReset={() => setResult(null)}>
        <div className="grid-2">
          <Field label="Job title">{(id) => <input id={id} name="title" className="input" defaultValue="React Developer" />}</Field>
          <Field label="Experience">
            {(id) => (
              <select id={id} name="experience" className="select" defaultValue="2-3">
                <option value="0-1">0–1 years</option>
                <option value="2-3">2–3 years</option>
                <option value="4+">4+ years</option>
              </select>
            )}
          </Field>
        </div>
        <div className="row">
          {SKILLS.map((skill) => (
            <label key={skill} className="chip" style={{ cursor: 'pointer' }}>
              <input type="checkbox" name="skills" value={skill} defaultChecked={skill === 'React'} />
              {skill}
            </label>
          ))}
        </div>
        <Field label="Bio">{(id) => <textarea id={id} name="bio" className="textarea" style={{ minHeight: 70 }} defaultValue="I love hooks." />}</Field>
        <div className="row">
          <Button type="submit" variant="secondary" icon="send">
            Collect FormData
          </Button>
          {/* A native reset only works for uncontrolled inputs — it restores their defaultValue. */}
          <Button type="reset" variant="ghost" icon="refresh">
            Reset
          </Button>
        </div>
      </form>
      {result && <pre className="json-view">{JSON.stringify(result, null, 2)}</pre>}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. value vs defaultValue                                                    */
/* -------------------------------------------------------------------------- */
const GREETINGS = ['Hello', 'Namaste', 'Hola', 'Bonjour', 'Ciao']

function ValueVsDefaultValue() {
  const [index, setIndex] = useState(0)
  const [controlled, setControlled] = useState(GREETINGS[0])
  const [coupon, setCoupon] = useState('')
  const greeting = GREETINGS[index]

  function changeFromParent() {
    const next = (index + 1) % GREETINGS.length
    setIndex(next)
    setControlled(GREETINGS[next])
  }

  return (
    <Demo
      step={4}
      title="value vs defaultValue"
      description={
        <>
          <code>defaultValue</code> is read <strong>once</strong> on mount — later changes are ignored.{' '}
          <code>value</code> always mirrors state, so the parent can change it any time (and transform input).
        </>
      }
    >
      <Button variant="secondary" icon="refresh" onClick={changeFromParent}>
        Parent sets greeting to “{GREETINGS[(index + 1) % GREETINGS.length]}”
      </Button>
      <Field label={`defaultValue="${greeting}" (uncontrolled)`} hint="Ignores the new prop after mount.">
        {(id, describedBy) => <input id={id} aria-describedby={describedBy} className="input" defaultValue={greeting} />}
      </Field>
      <Field label="value={state} + onChange (controlled)" hint="Always in sync with the parent.">
        {(id, describedBy) => (
          <input id={id} aria-describedby={describedBy} className="input" value={controlled} onChange={(e) => setControlled(e.target.value)} />
        )}
      </Field>
      <Field label="Coupon code (controlled + transform)" hint="Forced to UPPERCASE, letters & digits, max 10.">
        {(id, describedBy) => (
          <input
            id={id}
            aria-describedby={describedBy}
            className="input mono"
            value={coupon}
            placeholder="save20"
            onChange={(e) => setCoupon(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
          />
        )}
      </Field>
      <Callout tone="warning">
        <code>value</code> without <code>onChange</code> makes a read-only field and React warns. Use{' '}
        <code>readOnly</code> or <code>defaultValue</code> instead.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. File inputs are always uncontrolled                                      */
/* -------------------------------------------------------------------------- */
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function FileInputDemo() {
  const fileRef = useRef(null)
  const [files, setFiles] = useState([])

  function handleChange(event) {
    // Read the FileList when it changes — you can never SET a file input's value from code.
    setFiles(Array.from(event.target.files ?? [], (f) => ({ name: f.name, size: f.size, type: f.type || 'unknown' })))
  }

  function clear() {
    fileRef.current.value = '' // the only value you may assign programmatically is ''
    setFiles([])
  }

  const total = files.reduce((sum, f) => sum + f.size, 0)

  return (
    <Demo
      step={5}
      title="File inputs are uncontrolled"
      description={
        <>
          For security, <code>{'<input type="file">'}</code> is read-only from JavaScript, so it is always uncontrolled.
          Read <code>event.target.files</code>, and clear it through a ref. Files never leave your browser here.
        </>
      }
      badge={files.length > 0 && <Badge tone="cyan">{formatBytes(total)}</Badge>}
    >
      <div className="row">
        <label className="btn btn-secondary">
          <Icon name="file" size={17} />
          Choose files
          <input ref={fileRef} type="file" multiple onChange={handleChange} className="sr-only" />
        </label>
        <Button variant="ghost" icon="trash" onClick={clear} disabled={files.length === 0}>
          Clear
        </Button>
      </div>
      {files.length === 0 ? (
        <p className="small subtle">No files selected.</p>
      ) : (
        <ul className="list">
          {files.map((file, i) => (
            <li key={`${file.name}-${i}`} className="list-item small">
              <Icon name="file" size={16} className="text-violet" />
              <span className="grow truncate">{file.name}</span>
              <span className="mono tiny subtle">{formatBytes(file.size)}</span>
            </li>
          ))}
        </ul>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function ControlledVsUncontrolledExercise() {
  return (
    <DemoGrid>
      <ControlledSignup />
      <UncontrolledRefs />
      <FormDataDemo />
      <ValueVsDefaultValue />
      <FileInputDemo />
      <Notes
        items={[
          <>
            <strong>Controlled</strong>: React state owns the value (<code>value</code> + <code>onChange</code>). Great for
            live validation, formatting, dependent fields and disabling submit.
          </>,
          <>
            <strong>Uncontrolled</strong>: the DOM owns the value (<code>defaultValue</code>/<code>defaultChecked</code>);
            read it with a ref or <code>FormData</code> when needed. Less code, fewer re-renders.
          </>,
          <>
            Don’t switch an input between controlled and uncontrolled — e.g. <code>value={'{undefined}'}</code> → string.
            Initialise with <code>''</code>, not <code>undefined</code>.
          </>,
          <>
            Use <strong>one generic <code>onChange</code></strong> with <code>event.target.name</code> and{' '}
            <code>[name]: value</code> to handle many fields.
          </>,
          <>
            Derive validation errors from values instead of storing them; track <code>touched</code> so errors appear only
            after the user interacts.
          </>,
          <>
            Accessibility: link labels with <code>htmlFor</code>/<code>id</code>, mark invalid fields with{' '}
            <code>aria-invalid</code> and connect messages via <code>aria-describedby</code>.
          </>,
          <>
            <code>{'<input type="file">'}</code> is always uncontrolled. Selects use <code>value</code> on{' '}
            <code>{'<select>'}</code>, not <code>selected</code> on options.
          </>,
          <>
            For big forms, libraries like React Hook Form use uncontrolled inputs + refs for performance; React 19 form
            actions use <code>FormData</code>.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
