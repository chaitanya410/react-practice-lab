import { startTransition, useActionState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Icon, Notes, Spinner, Stat } from '../../components/ui'
import { api, sleep } from '../../lib/fakeApi'

/*
 * const [state, dispatchAction, isPending] = useActionState(action, initialState, permalink?)
 *
 * - action(previousState, payload) can be async; whatever it returns becomes the new state.
 * - Pass dispatchAction to <form action={…}> (payload = FormData) or call it inside startTransition.
 * - isPending is true while an action (or a queue of them) is running.
 */

/* -------------------------------------------------------------------------- */
/* 1. Profile form — server errors returned as state                           */
/* -------------------------------------------------------------------------- */
const initialProfile = { name: 'Aarav Sharma', draft: 'Aarav Sharma', error: null, savedAt: null }

async function saveProfileAction(previousState, formData) {
  const name = String(formData.get('name') ?? '')
  try {
    const result = await api.updateProfile({ name })
    return { name: result.name, draft: result.name, error: null, savedAt: result.updatedAt }
  } catch (error) {
    // Return the error as STATE instead of throwing — throwing would hit an error boundary.
    // Keep what the user typed in `draft` so the input can show it again.
    return { ...previousState, draft: name, error: error.message, savedAt: null }
  }
}

function ProfileForm() {
  const [state, formAction, isPending] = useActionState(saveProfileAction, initialProfile)
  const initials = state.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <Demo
      step={1}
      title="A form action"
      description={
        <>
          No <code>onSubmit</code>, no <code>preventDefault</code>, no loading <code>useState</code>. The action receives{' '}
          <code>FormData</code>, and its return value becomes the next state.
        </>
      }
      badge={isPending ? <Badge tone="amber">saving…</Badge> : state.error ? <Badge tone="rose">error</Badge> : <Badge tone="green">saved</Badge>}
    >
      <div className="panel row-nowrap" style={{ gap: 14 }}>
        <span className="avatar" style={{ width: 46, height: 46 }}>
          {initials}
        </span>
        <span className="grow truncate">
          <strong>{state.name}</strong>
          <span className="tiny subtle" style={{ display: 'block' }}>
            {state.savedAt ? `Last saved at ${state.savedAt}` : 'Current display name'}
          </span>
        </span>
      </div>

      <form action={formAction} className="stack">
        <Field label="Display name" error={state.error} hint="Try “admin”, “react” or “ab” to get an error back from the server.">
          {(id, describedBy) => (
            <input
              id={id}
              name="name"
              className="input"
              // React resets uncontrolled fields after an action — defaultValue from state restores the draft.
              defaultValue={state.draft}
              aria-invalid={Boolean(state.error)}
              aria-describedby={describedBy}
              autoComplete="off"
            />
          )}
        </Field>
        <div className="row between">
          <Button type="submit" icon="check" loading={isPending}>
            {isPending ? 'Saving…' : 'Save name'}
          </Button>
          {state.savedAt && !state.error && (
            <span className="small text-green row-nowrap" style={{ gap: 6 }}>
              <Icon name="checkCircle" size={15} /> Saved
            </span>
          )}
        </div>
      </form>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Queued actions — each one receives the previous result                   */
/* -------------------------------------------------------------------------- */
async function counterAction(previous, payload) {
  // From a <form>, the payload is FormData (the clicked button’s name/value is included).
  // From a direct call, it is whatever you pass.
  const delta = payload instanceof FormData ? Number(payload.get('delta')) : payload
  await sleep(700)
  const next = previous.count + delta
  const sign = delta >= 0 ? '+' : '−'
  return {
    count: next,
    history: [`${previous.count} ${sign} ${Math.abs(delta)} = ${next}`, ...previous.history].slice(0, 6),
  }
}

function QueuedCounter() {
  const [state, dispatch, isPending] = useActionState(counterAction, { count: 0, history: [] })

  return (
    <Demo
      step={2}
      title="Queued, sequential actions"
      description={
        <>
          Click quickly: actions run <strong>one after another</strong>, and each receives the state produced by the
          previous one — like an async <code>useReducer</code>.
        </>
      }
      badge={isPending ? <Spinner size={16} /> : <Badge tone="slate">idle</Badge>}
    >
      <div className="panel row between">
        <div className="big-number">{state.count}</div>
        {/* The submit button’s name/value pair travels inside the FormData payload. */}
        <form action={dispatch} className="row">
          <Button type="submit" variant="secondary" name="delta" value="-1" iconOnly icon="minus" aria-label="Decrement" />
          <Button type="submit" variant="secondary" name="delta" value="1" iconOnly icon="plus" aria-label="Increment" />
        </form>
      </div>
      <Button
        variant="ghost"
        icon="zap"
        // Outside a form, dispatching must happen inside a transition.
        onClick={() => startTransition(() => dispatch(10))}
      >
        +10 via startTransition(() =&gt; dispatch(10))
      </Button>
      <ul className="list">
        {state.history.length === 0 && <li className="tiny subtle">Each finished action is logged here with its previous state.</li>}
        {state.history.map((line, i) => (
          <li key={`${line}-${state.history.length - i}`} className="list-item mono small fade-in">
            <span className="subtle">#{state.history.length - i}</span>
            <span className="grow">{line}</span>
          </li>
        ))}
      </ul>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Newsletter — field-level validation + preserved values                   */
/* -------------------------------------------------------------------------- */
const TOPICS = ['Hooks', 'Performance', 'Testing', 'React 19']
const emptySignup = { name: '', email: '', topics: ['Hooks'] }
const initialSignup = { status: 'idle', values: emptySignup, errors: {}, message: null }

async function signupAction(previous, formData) {
  const values = {
    name: String(formData.get('name') ?? '').trim(),
    email: String(formData.get('email') ?? '').trim(),
    topics: formData.getAll('topics').map(String), // getAll → every checked checkbox
  }

  const errors = {}
  if (values.name.length < 2) errors.name = 'Please tell us your name.'
  if (!/^\S+@\S+\.\S+$/.test(values.email)) errors.email = 'Enter a valid email address.'
  if (values.topics.length === 0) errors.topics = 'Pick at least one topic.'
  if (Object.keys(errors).length > 0) return { status: 'invalid', values, errors, message: null }

  try {
    const result = await api.subscribe(values.email)
    return {
      status: 'success',
      values: emptySignup, // success → clear the form
      errors: {},
      message: `${values.name.split(' ')[0]}, you’re subscribed to ${values.topics.join(', ')} (at ${result.subscribedAt}).`,
    }
  } catch (error) {
    return { status: 'error', values, errors: { email: error.message }, message: null }
  }
}

function NewsletterForm() {
  const [state, formAction, isPending] = useActionState(signupAction, initialSignup)
  const { values, errors } = state

  return (
    <Demo
      step={3}
      title="Validation & preserved values"
      description={
        <>
          Errors come back per field, and the action returns the submitted <code>values</code> so the inputs can be
          re-filled through <code>defaultValue</code> after React resets the form.
        </>
      }
      badge={<Badge tone={state.status === 'success' ? 'green' : state.status === 'idle' ? 'slate' : 'rose'}>{state.status}</Badge>}
    >
      {/* noValidate → let our action do the validation instead of the browser bubbles. */}
      <form action={formAction} className="stack" noValidate>
        <div className="grid-2">
          <Field label="Name" error={errors.name}>
            {(id, describedBy) => (
              <input id={id} name="name" className="input" defaultValue={values.name} aria-invalid={Boolean(errors.name)} aria-describedby={describedBy} />
            )}
          </Field>
          <Field label="Email" error={errors.email}>
            {(id, describedBy) => (
              <input
                id={id}
                name="email"
                inputMode="email"
                className="input"
                defaultValue={values.email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={describedBy}
              />
            )}
          </Field>
        </div>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-sm">
          <legend className="label" style={{ marginBottom: 6 }}>
            Topics
          </legend>
          <div className="row">
            {TOPICS.map((topic) => (
              <label key={topic} className="chip" style={{ cursor: 'pointer' }}>
                <input type="checkbox" name="topics" value={topic} defaultChecked={values.topics.includes(topic)} />
                {topic}
              </label>
            ))}
          </div>
          {errors.topics && <span className="error-text">{errors.topics}</span>}
        </fieldset>
        <Button type="submit" icon="mail" loading={isPending}>
          Subscribe
        </Button>
      </form>
      {state.message && (
        <Callout tone="success" title="Subscribed">
          {state.message}
        </Callout>
      )}
      <p className="tiny subtle">Tip: an email starting with “taken” (e.g. taken@mail.dev) returns a server error.</p>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Actions as reducers — accumulate a list                                  */
/* -------------------------------------------------------------------------- */
const initialComments = {
  comments: [
    { id: 'c1', text: 'useActionState feels like useReducer for async work.', sentAt: '09:41:00' },
    { id: 'c2', text: 'And the pending state comes for free!', sentAt: '09:42:10' },
  ],
  draft: '',
  error: null,
}

async function postCommentAction(previous, formData) {
  const text = String(formData.get('comment') ?? '').trim()
  if (!text) return { ...previous, draft: '', error: 'Write something first.' }
  try {
    const message = await api.sendMessage(text)
    return { comments: [...previous.comments, message], draft: '', error: null }
  } catch (error) {
    return { ...previous, draft: text, error: `${error.message} Your text was kept so you can retry.` }
  }
}

function CommentThread() {
  const [state, formAction, isPending] = useActionState(postCommentAction, initialComments)

  return (
    <Demo
      step={4}
      title="Actions as reducers"
      description={
        <>
          The state can be any shape. Here the action appends to a list — or returns the previous list untouched plus an
          error.
        </>
      }
      badge={<Badge tone="violet">{state.comments.length} comments</Badge>}
    >
      <ul className="list" style={{ maxHeight: 220, overflowY: 'auto' }}>
        {state.comments.map((comment) => (
          <li key={comment.id} className="list-item fade-in" style={{ alignItems: 'flex-start' }}>
            <Icon name="send" size={15} className="text-violet" style={{ marginTop: 3, flex: 'none' }} />
            <span className="grow small">{comment.text}</span>
            <span className="tiny subtle mono">{comment.sentAt}</span>
          </li>
        ))}
        {isPending && (
          <li className="list-item small subtle">
            <Spinner size={14} /> Sending…
          </li>
        )}
      </ul>
      <form action={formAction} className="row-nowrap">
        <input name="comment" className="input" placeholder="Write a comment… (include “fail” to fail)" defaultValue={state.draft} aria-label="Comment" />
        <Button type="submit" icon="send" loading={isPending}>
          Post
        </Button>
      </form>
      {state.error && <Callout tone="danger">{state.error}</Callout>}
      <div className="grid-2">
        <Stat label="pending" value={String(isPending)} tone={isPending ? 'amber' : undefined} />
        <Stat label="last error" value={state.error ? 'yes' : 'none'} tone={state.error ? 'rose' : 'green'} />
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseActionStateExercise() {
  return (
    <DemoGrid>
      <ProfileForm />
      <QueuedCounter />
      <NewsletterForm />
      <CommentThread />
      <Notes
        items={[
          <>
            <code>const [state, dispatch, isPending] = useActionState(action, initialState)</code> — state, a dispatch
            function to trigger the action, and a built-in pending flag.
          </>,
          <>
            The action is called as <code>action(previousState, payload)</code>. From a form, <code>payload</code> is the{' '}
            <code>FormData</code>; whatever it returns (or resolves to) becomes the new state.
          </>,
          <>
            Return <strong>errors as state</strong> instead of throwing. A thrown error goes to the nearest error boundary,
            not back into your form.
          </>,
          <>
            Dispatches are <strong>queued</strong> and run sequentially, each receiving the previous result — no race
            conditions between submissions.
          </>,
          <>
            Outside <code>{'<form action>'}</code> / <code>formAction</code>, call <code>dispatch</code> inside{' '}
            <code>startTransition</code>, otherwise React warns and <code>isPending</code> won’t update.
          </>,
          <>
            After a form action completes, React <strong>resets uncontrolled inputs</strong>. Return the submitted values
            and feed them back through <code>defaultValue</code> to keep them.
          </>,
          <>
            It replaced the experimental <code>useFormState</code> from react-dom. The optional third argument{' '}
            <code>permalink</code> enables progressive enhancement with Server Actions.
          </>,
          <>
            Pairs naturally with <code>useFormStatus</code> (pending state in nested buttons) and <code>useOptimistic</code>{' '}
            (instant UI while the action runs).
          </>,
        ]}
      />
    </DemoGrid>
  )
}
