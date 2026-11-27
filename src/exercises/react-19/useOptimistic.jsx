import { startTransition, useEffect, useOptimistic, useRef, useState, useTransition } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Icon, LogPanel, Notes, Spinner, Stat, Switch } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { api, fakeRequest, users } from '../../lib/fakeApi'

/* -------------------------------------------------------------------------- */
/* 1. Chat — messages appear instantly as "sending…" and roll back on failure  */
/* -------------------------------------------------------------------------- */
function OptimisticChat() {
  const [messages, setMessages] = useState([
    { id: 'welcome', from: 'bot', text: 'Hi! Send me anything — include the word “fail” to see a rollback.', sentAt: '' },
  ])
  const [failed, setFailed] = useState([])
  const formRef = useRef(null)
  const scrollRef = useRef(null)

  // optimisticMessages = messages + every message whose action is still pending.
  const [optimisticMessages, addOptimisticMessage] = useOptimistic(messages, (current, pending) => [
    ...current,
    { ...pending, sending: true },
  ])

  const sendingCount = optimisticMessages.filter((m) => m.sending).length

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [optimisticMessages.length])

  // A function passed to <form action> runs inside a transition (an "Action"),
  // which is exactly where optimistic updates are allowed.
  async function sendAction(formData) {
    const text = String(formData.get('message') ?? '').trim()
    if (!text) return

    addOptimisticMessage({ id: crypto.randomUUID(), from: 'me', text }) // shows up immediately
    formRef.current?.reset()

    try {
      const saved = await api.sendMessage(text)
      // After an `await` we are outside the action's synchronous scope, so wrap
      // the real state update in startTransition to commit it with the action.
      startTransition(() => setMessages((prev) => [...prev, { ...saved, from: 'me' }]))
    } catch (error) {
      // No undo code needed: we never add it to `messages`, so when the action
      // ends React drops the optimistic message automatically.
      startTransition(() => setFailed((prev) => [{ id: crypto.randomUUID(), text, reason: error.message }, ...prev].slice(0, 3)))
    }
  }

  return (
    <Demo
      step={1}
      title="Optimistic chat"
      description={
        <>
          <code>addOptimisticMessage</code> appends a “sending…” bubble instantly. If <code>api.sendMessage</code> rejects,
          the bubble disappears on its own when the action finishes.
        </>
      }
      badge={<Badge tone={sendingCount ? 'amber' : 'green'}>{sendingCount ? `${sendingCount} sending` : 'all delivered'}</Badge>}
    >
      <div ref={scrollRef} className="panel stack-sm" style={{ height: 240, overflowY: 'auto' }}>
        {optimisticMessages.map((message) => {
          const mine = message.from === 'me'
          return (
            <div
              key={message.id}
              className="fade-in"
              style={{
                alignSelf: mine ? 'flex-end' : 'flex-start',
                maxWidth: '82%',
                padding: '8px 12px',
                borderRadius: 14,
                border: '1px solid var(--glass-border)',
                background: mine ? 'color-mix(in srgb, var(--violet) 22%, transparent)' : 'var(--surface-2)',
                opacity: message.sending ? 0.6 : 1,
                transition: 'opacity 0.3s',
              }}
            >
              <div className="small">{message.text}</div>
              {mine && (
                <div className="tiny subtle row-nowrap" style={{ gap: 6, justifyContent: 'flex-end' }}>
                  {message.sending ? (
                    <>
                      <Spinner size={10} /> sending…
                    </>
                  ) : (
                    <>
                      <Icon name="check" size={12} strokeWidth={2.6} /> {message.sentAt}
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <form ref={formRef} action={sendAction} className="row-nowrap">
        <input name="message" className="input" placeholder="Type a message…" autoComplete="off" aria-label="Message" />
        <Button type="submit" icon="send">
          Send
        </Button>
      </form>

      {failed.map((f) => (
        <Callout key={f.id} tone="danger" title="Rolled back">
          “{f.text}” — {f.reason}
        </Callout>
      ))}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Like button — optimistic count with automatic rollback                   */
/* -------------------------------------------------------------------------- */
function LikeButton() {
  const [server, setServer] = useState({ liked: false, count: 128 })
  // Without an update function the setter simply replaces the optimistic value.
  const [optimistic, setOptimistic] = useOptimistic(server)
  const [isPending, startLikeTransition] = useTransition()
  const [error, setError] = useState(null)
  const { logs, log, clear } = useLogs()

  function toggle() {
    const next = { liked: !optimistic.liked, count: optimistic.count + (optimistic.liked ? -1 : 1) }
    setError(null)

    startLikeTransition(async () => {
      setOptimistic(next)
      log(`UI → ${next.liked ? '♥ liked' : '♡ unliked'} (${next.count}) instantly`, 'violet')
      try {
        await api.toggleLike(1, next.liked) // fails ~25% of the time
        startLikeTransition(() => setServer(next))
        log('Server confirmed ✓', 'green')
      } catch (err) {
        startLikeTransition(() => setError(err.message))
        log(`Server failed → React rolled back to ${server.count}`, 'rose')
      }
    })
  }

  return (
    <Demo
      step={2}
      title="Optimistic like button"
      description="The heart and the count flip immediately. The fake server fails ~25% of the time — keep clicking to catch a rollback."
      badge={isPending ? <Badge tone="amber">saving…</Badge> : <Badge tone="green">in sync</Badge>}
    >
      <div className="panel row between">
        <button
          type="button"
          className="btn btn-secondary btn-lg"
          aria-pressed={optimistic.liked}
          onClick={toggle}
          disabled={isPending}
          style={{ color: optimistic.liked ? 'var(--rose)' : undefined }}
        >
          <Icon name="heart" size={20} style={{ fill: optimistic.liked ? 'currentColor' : 'none', transition: 'fill 0.2s' }} />
          <span className="tabular">{optimistic.count}</span>
        </button>
        {isPending && <Spinner />}
      </div>
      <div className="grid-2">
        <Stat label="shown on screen" value={optimistic.count} tone="violet" />
        <Stat label="confirmed by server" value={server.count} tone="cyan" />
      </div>
      {error && (
        <Callout tone="danger" title="Like was rolled back">
          {error}
        </Callout>
      )}
      <LogPanel logs={logs} onClear={clear} height={120} />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Todos — a reducer-style update function                                  */
/* -------------------------------------------------------------------------- */
const INITIAL_TODOS = [
  { id: 't1', text: 'Read the useOptimistic docs', done: true },
  { id: 't2', text: 'Ship optimistic likes', done: false },
]

// Pure function: (currentState, optimisticValue) → nextOptimisticState
function optimisticTodosReducer(state, action) {
  switch (action.type) {
    case 'add':
      return [...state, { ...action.todo, pending: true }]
    case 'toggle':
      return state.map((t) => (t.id === action.id ? { ...t, done: !t.done, pending: true } : t))
    case 'remove':
      return state.filter((t) => t.id !== action.id)
    default:
      return state
  }
}

function OptimisticTodos() {
  const [todos, setTodos] = useState(INITIAL_TODOS)
  const [flaky, setFlaky] = useState(false)
  const [error, setError] = useState(null)
  const [optimisticTodos, dispatchOptimistic] = useOptimistic(todos, optimisticTodosReducer)

  const save = (payload) =>
    fakeRequest(payload, { delay: 1000, failRate: flaky ? 0.5 : 0, errorMessage: 'Server rejected the change (500)' })

  async function addAction(formData) {
    const text = String(formData.get('todo') ?? '').trim()
    if (!text) return
    const todo = { id: crypto.randomUUID(), text, done: false }
    setError(null)
    dispatchOptimistic({ type: 'add', todo })
    try {
      await save(todo)
      startTransition(() => setTodos((prev) => [...prev, todo]))
    } catch (e) {
      startTransition(() => setError(`Could not add “${text}”: ${e.message}`))
    }
  }

  // Outside of a <form>, start the Action yourself with startTransition.
  function runAction(optimisticAction, commit, label) {
    setError(null)
    startTransition(async () => {
      dispatchOptimistic(optimisticAction)
      try {
        await save(optimisticAction)
        startTransition(commit)
      } catch (e) {
        startTransition(() => setError(`Could not ${label}: ${e.message}`))
      }
    })
  }

  const toggle = (todo) =>
    runAction(
      { type: 'toggle', id: todo.id },
      () => setTodos((prev) => prev.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t))),
      `update “${todo.text}”`,
    )

  const remove = (todo) =>
    runAction(
      { type: 'remove', id: todo.id },
      () => setTodos((prev) => prev.filter((t) => t.id !== todo.id)),
      `delete “${todo.text}”`,
    )

  return (
    <Demo
      step={3}
      title="Reducer-style updates"
      description={
        <>
          Pass a reducer as the second argument and “dispatch” optimistic actions: <code>add</code>, <code>toggle</code>,{' '}
          <code>remove</code>. Pending rows are dimmed until the server answers.
        </>
      }
      badge={<Switch checked={flaky} onChange={setFlaky} label="Flaky server" />}
    >
      <form action={addAction} className="row-nowrap">
        <input name="todo" className="input" placeholder="Add a todo…" autoComplete="off" aria-label="New todo" />
        <Button type="submit" icon="plus">
          Add
        </Button>
      </form>
      <ul className="list">
        {optimisticTodos.map((todo) => (
          <li key={todo.id} className="list-item" style={{ opacity: todo.pending ? 0.55 : 1, transition: 'opacity 0.3s' }}>
            <label className="check-row grow">
              <input type="checkbox" checked={todo.done} onChange={() => toggle(todo)} />
              <span className="truncate" style={todo.done ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}>
                {todo.text}
              </span>
            </label>
            {todo.pending && <Badge tone="amber">saving</Badge>}
            <Button variant="ghost" size="sm" iconOnly icon="trash" aria-label={`Delete ${todo.text}`} onClick={() => remove(todo)} />
          </li>
        ))}
      </ul>
      {error && (
        <Callout tone="danger" title="Rolled back">
          {error}
        </Callout>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Pessimistic vs optimistic                                                */
/* -------------------------------------------------------------------------- */
function FollowComparison() {
  const person = users[1]

  // Pessimistic: wait for the server, show a spinner meanwhile.
  const [pessimistic, setPessimistic] = useState(false)
  const [loading, setLoading] = useState(false)

  async function followPessimistic() {
    setLoading(true)
    await fakeRequest(null, { delay: 1200 })
    setPessimistic((p) => !p)
    setLoading(false)
  }

  // Optimistic: update first, reconcile later.
  const [following, setFollowing] = useState(false)
  const [optimisticFollowing, setOptimisticFollowing] = useOptimistic(following)

  function followOptimistic() {
    const next = !optimisticFollowing
    startTransition(async () => {
      setOptimisticFollowing(next)
      await fakeRequest(null, { delay: 1200 })
      startTransition(() => setFollowing(next))
    })
  }

  const card = (title, tone, isFollowing, onClick, busy) => (
    <div className="panel stack-sm" style={{ alignItems: 'flex-start' }}>
      <Badge tone={tone}>{title}</Badge>
      <div className="row-nowrap">
        <span className="avatar" data-tone={person.tone}>
          {person.initials}
        </span>
        <div>
          <div className="small bold">{person.name}</div>
          <div className="tiny subtle">{person.role}</div>
        </div>
      </div>
      <Button
        size="sm"
        variant={isFollowing ? 'success' : 'primary'}
        icon={isFollowing ? 'check' : 'plus'}
        loading={busy}
        onClick={onClick}
      >
        {isFollowing ? 'Following' : 'Follow'}
      </Button>
    </div>
  )

  return (
    <Demo
      step={4}
      title="Pessimistic vs optimistic"
      description="Both requests take 1.2 s. One makes the user wait; the other assumes success and feels instant."
    >
      <div className="grid-2">
        {card('pessimistic', 'slate', pessimistic, followPessimistic, loading)}
        {card('optimistic', 'green', optimisticFollowing, followOptimistic, false)}
      </div>
      <Callout tone="warning">
        Only be optimistic when success is very likely and a rollback is acceptable — never for payments or irreversible
        actions.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseOptimisticExercise() {
  return (
    <DemoGrid>
      <OptimisticChat />
      <LikeButton />
      <OptimisticTodos />
      <FollowComparison />
      <Notes
        items={[
          <>
            <code>useOptimistic(state, updateFn?)</code> returns <code>[optimisticState, addOptimistic]</code>. While an
            action is pending, the UI shows <code>updateFn(state, value)</code>; afterwards it falls back to the real{' '}
            <code>state</code>.
          </>,
          <>
            Optimistic updates must happen <strong>inside an Action</strong>: a function passed to{' '}
            <code>{'<form action>'}</code> or a callback given to <code>startTransition</code>.
          </>,
          <>
            <strong>Rollback is automatic</strong> — if you never commit the change to real state (because the request
            failed), the optimistic value simply disappears when the action ends.
          </>,
          <>
            After an <code>await</code>, wrap state updates in <code>startTransition</code> so they commit together with the
            end of the action (async context is not yet tracked across awaits).
          </>,
          <>
            The update function must be <strong>pure</strong>. A reducer-style function with <code>{'{ type }'}</code>{' '}
            actions scales nicely to add / toggle / remove.
          </>,
          <>
            Mark pending items visually (dimmed, “sending…”) and <strong>surface errors</strong> — a silent rollback
            confuses users.
          </>,
          <>
            Great for likes, chat messages, toggles and reordering. Avoid it for payments or anything that must be
            confirmed first.
          </>,
          <>
            Pairs naturally with <code>useActionState</code> (result/error state) and <code>useFormStatus</code> (pending
            UI in nested components).
          </>,
        ]}
      />
    </DemoGrid>
  )
}
