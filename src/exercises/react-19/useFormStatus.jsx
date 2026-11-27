import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { Badge, Button, Callout, Demo, DemoGrid, Field, Notes } from '../../components/ui'
import { api, sleep } from '../../lib/fakeApi'

/* -------------------------------------------------------------------------- */
/* Reusable pieces — they know their form’s status without any props          */
/* -------------------------------------------------------------------------- */

/** Works inside ANY <form>: reads the status of the nearest parent form. */
function SubmitButton({ children, pendingText = 'Submitting…', icon = 'send', variant = 'primary', size = 'md' }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" variant={variant} size={size} icon={icon} loading={pending}>
      {pending ? pendingText : children}
    </Button>
  )
}

function PendingBadge() {
  const { pending } = useFormStatus()
  return <Badge tone={pending ? 'amber' : 'slate'}>pending: {String(pending)}</Badge>
}

/* -------------------------------------------------------------------------- */
/* 1. A design-system submit button                                            */
/* -------------------------------------------------------------------------- */
function NewsletterForm() {
  const [result, setResult] = useState(null)

  async function subscribeAction(formData) {
    const email = String(formData.get('email') ?? '')
    try {
      const saved = await api.subscribe(email)
      setResult({ ok: true, email: '', message: `Subscribed ${saved.email} at ${saved.subscribedAt}` })
    } catch (error) {
      // Keep the typed email: React resets uncontrolled fields to their defaultValue after an action.
      setResult({ ok: false, email, message: error.message })
    }
  }

  return (
    <Demo
      step={1}
      title="A reusable <SubmitButton>"
      description={
        <>
          The button calls <code>useFormStatus()</code> itself, so any form can use it without passing{' '}
          <code>isLoading</code> props around.
        </>
      }
    >
      <form action={subscribeAction} className="stack">
        <Field label="Email" hint="Try “taken@example.com” to get a server error.">
          {(id, describedBy) => (
            <input
              id={id}
              aria-describedby={describedBy}
              name="email"
              type="email"
              className="input"
              placeholder="you@example.dev"
              defaultValue={result?.email ?? ''}
              required
            />
          )}
        </Field>
        <SubmitButton pendingText="Subscribing…" icon="mail">
          Subscribe
        </SubmitButton>
      </form>
      {result && (
        <Callout tone={result.ok ? 'success' : 'danger'} title={result.ok ? 'Done' : 'Could not subscribe'}>
          {result.message}
        </Callout>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. The #1 gotcha — it must be rendered INSIDE the form                      */
/* -------------------------------------------------------------------------- */
async function fakeSave() {
  await sleep(1500)
}

function BrokenStatusForm() {
  // ❌ This component renders the <form> itself, so there is no parent form to read.
  //    `pending` is always false here.
  const { pending } = useFormStatus()
  return (
    <form action={fakeSave} className="panel stack">
      <div className="row between">
        <strong className="small">❌ Same component</strong>
        <Badge tone={pending ? 'amber' : 'slate'}>pending: {String(pending)}</Badge>
      </div>
      <Button type="submit" variant="secondary" icon="check">
        {pending ? 'Saving…' : 'Save'}
      </Button>
    </form>
  )
}

function WorkingStatusForm() {
  return (
    <form action={fakeSave} className="panel stack">
      <div className="row between">
        <strong className="small">✅ Child component</strong>
        <PendingBadge />
      </div>
      <SubmitButton variant="secondary" pendingText="Saving…" icon="check">
        Save
      </SubmitButton>
    </form>
  )
}

function GotchaDemo() {
  return (
    <Demo
      step={2}
      title="Where you call it matters"
      description={
        <>
          <code>useFormStatus</code> only reports on a <code>{'<form>'}</code> rendered <strong>above</strong> the calling
          component. Click both “Save” buttons.
        </>
      }
    >
      <div className="grid-2">
        <BrokenStatusForm />
        <WorkingStatusForm />
      </div>
      <Callout tone="info">Same action, same delay — only the right-hand form can show its pending state.</Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Reading the submitted data while pending                                 */
/* -------------------------------------------------------------------------- */
function TicketFields() {
  const { pending } = useFormStatus()
  // A disabled <fieldset> disables every control inside it while the request runs.
  return (
    <fieldset disabled={pending} className="stack" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <Field label="Ticket title">
        {(id) => <input id={id} name="title" className="input" placeholder="Fix flaky login test" required />}
      </Field>
      <Field label="Priority">
        {(id) => (
          <select id={id} name="priority" className="select" defaultValue="Medium">
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
          </select>
        )}
      </Field>
    </fieldset>
  )
}

function PendingPreview() {
  const { pending, data } = useFormStatus()
  if (!pending) return null
  // `data` is the FormData being submitted — great for optimistic previews.
  return (
    <Callout tone="info" title="Submitting…">
      Creating “{data.get('title')}” with <strong>{data.get('priority')}</strong> priority.
    </Callout>
  )
}

const PRIORITY_TONES = { Low: 'slate', Medium: 'amber', High: 'rose' }

function TicketForm() {
  const [tickets, setTickets] = useState([{ id: 'seed', title: 'Upgrade to React 19', priority: 'High' }])

  async function createTicket(formData) {
    await sleep(1600)
    setTickets((prev) => [
      { id: crypto.randomUUID(), title: String(formData.get('title')), priority: String(formData.get('priority')) },
      ...prev,
    ])
  }

  return (
    <Demo
      step={3}
      title="Pending data & disabled fields"
      description={
        <>
          Besides <code>pending</code>, the hook returns <code>data</code> (the submitted <code>FormData</code>),{' '}
          <code>method</code> and <code>action</code>.
        </>
      }
    >
      <form action={createTicket} className="stack">
        <TicketFields />
        <PendingPreview />
        <SubmitButton pendingText="Creating ticket…" icon="plus">
          Create ticket
        </SubmitButton>
      </form>
      <ul className="list">
        {tickets.map((ticket) => (
          <li key={ticket.id} className="list-item fade-in">
            <span className="grow truncate small">{ticket.title}</span>
            <Badge tone={PRIORITY_TONES[ticket.priority]}>{ticket.priority}</Badge>
          </li>
        ))}
      </ul>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Many forms — each has its own status                                     */
/* -------------------------------------------------------------------------- */
const SERVICES = [
  { id: 'web', name: 'web-app', env: 'production' },
  { id: 'api', name: 'payments-api', env: 'staging' },
  { id: 'docs', name: 'docs-site', env: 'preview' },
]

function DeployList() {
  const [deployedAt, setDeployedAt] = useState({})

  async function deploy(formData) {
    const id = String(formData.get('id'))
    await sleep(1000 + Math.random() * 1500)
    setDeployedAt((prev) => ({ ...prev, [id]: new Date().toLocaleTimeString() }))
  }

  return (
    <Demo
      step={4}
      title="Independent statuses"
      description="Each row is its own <form>. Click several “Deploy” buttons quickly — every button only reacts to its own form."
    >
      <ul className="list">
        {SERVICES.map((service) => (
          <li key={service.id} className="list-item">
            <form action={deploy} className="row-nowrap grow">
              <input type="hidden" name="id" value={service.id} />
              <div className="grow">
                <div className="mono small bold">{service.name}</div>
                <div className="tiny subtle">
                  {service.env} · {deployedAt[service.id] ? `deployed at ${deployedAt[service.id]}` : 'not deployed yet'}
                </div>
              </div>
              <PendingBadge />
              <SubmitButton size="sm" variant="secondary" icon="zap" pendingText="Deploying…">
                Deploy
              </SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseFormStatusExercise() {
  return (
    <DemoGrid>
      <NewsletterForm />
      <GotchaDemo />
      <TicketForm />
      <DeployList />
      <Notes
        items={[
          <>
            <code>useFormStatus()</code> is imported from <strong>react-dom</strong> and returns{' '}
            <code>{'{ pending, data, method, action }'}</code> for the last submission of the parent form.
          </>,
          <>
            It must be called from a component rendered <strong>inside</strong> a <code>{'<form>'}</code>. Calling it in the
            component that renders the form always returns <code>pending: false</code>.
          </>,
          <>
            It only tracks forms that use a function <code>action</code> (React 19 Actions) — not classic{' '}
            <code>onSubmit</code> handlers.
          </>,
          <>
            Perfect for <strong>design-system components</strong>: a <code>{'<SubmitButton>'}</code> or{' '}
            <code>{'<FormFields>'}</code> can show loading/disabled states with zero props.
          </>,
          <>
            <code>data</code> is the submitted <code>FormData</code> — useful for showing what is being sent while the
            request is in flight.
          </>,
          <>
            Status is scoped to the <strong>nearest</strong> parent form, so many forms on one page each report their own
            state.
          </>,
          <>
            After a successful action React <strong>resets</strong> uncontrolled fields to their <code>defaultValue</code>{' '}
            — set it from state if you want to keep the user’s input after an error.
          </>,
          <>
            Combine with <code>useActionState</code> for the result/error and <code>useOptimistic</code> for instant
            feedback.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
