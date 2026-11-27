import { useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, Field, Icon, Notes, Switch } from '../../components/ui'
import { products, users } from '../../lib/fakeApi'
import { formatPrice } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. map() + filter + sort                                                    */
/* -------------------------------------------------------------------------- */
const SORT_FIELDS = ['name', 'role', 'city']

function FilterSortList() {
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [descending, setDescending] = useState(false)

  // Derived data — computed on every render, never stored in state.
  const q = query.trim().toLowerCase()
  const visible = users
    .filter((u) => !q || `${u.name} ${u.role} ${u.city}`.toLowerCase().includes(q))
    // .filter() already returned a NEW array, so sorting it does not mutate `users`.
    // (Sorting the original array directly would mutate shared data — use [...arr].sort() or arr.toSorted().)
    .sort((a, b) => a[sortBy].localeCompare(b[sortBy]) * (descending ? -1 : 1))

  return (
    <Demo
      step={1}
      title="Rendering lists: filter → sort → map"
      description={
        <>
          Transform data with array methods, then <code>map()</code> each item to JSX. Every item needs a stable{' '}
          <code>key</code> — here the user’s <code>id</code>.
        </>
      }
      badge={<Badge tone="cyan">{visible.length} shown</Badge>}
    >
      <div className="row-nowrap">
        <input
          className="input"
          type="search"
          placeholder="Search name, role or city…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search users"
        />
        <select className="select" style={{ width: 120 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort by">
          {SORT_FIELDS.map((field) => (
            <option key={field} value={field}>
              {field}
            </option>
          ))}
        </select>
        <Button
          variant="secondary"
          iconOnly
          icon={descending ? 'chevronDown' : 'chevronUp'}
          aria-label="Toggle sort direction"
          onClick={() => setDescending((d) => !d)}
        />
      </div>

      {visible.length === 0 ? (
        <Empty icon="search">No one matches “{query}”.</Empty>
      ) : (
        <ul className="list" style={{ maxHeight: 280, overflowY: 'auto' }}>
          {visible.map((user) => (
            <li key={user.id} className="list-item">
              <span className="avatar" style={{ '--tone': `var(--${user.tone})` }}>
                {user.initials}
              </span>
              <div className="grow">
                <div className="bold small truncate">{user.name}</div>
                <div className="tiny subtle truncate">
                  {user.role} · {user.city}
                </div>
              </div>
              <span className="tiny mono subtle">key={user.id}</span>
            </li>
          ))}
        </ul>
      )}
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Why index keys break state                                               */
/* -------------------------------------------------------------------------- */
const INITIAL_FRUITS = [
  { id: 'apple', name: 'Apple', emoji: '🍎' },
  { id: 'banana', name: 'Banana', emoji: '🍌' },
  { id: 'cherry', name: 'Cherry', emoji: '🍒' },
]
const EXTRA_FRUITS = [
  { name: 'Grape', emoji: '🍇' },
  { name: 'Kiwi', emoji: '🥝' },
  { name: 'Lemon', emoji: '🍋' },
  { name: 'Mango', emoji: '🥭' },
  { name: 'Peach', emoji: '🍑' },
  { name: 'Melon', emoji: '🍈' },
]

// The <input> is UNCONTROLLED: the typed text lives inside this component instance's DOM.
// React decides which instance is which purely by `key`.
function FruitRow({ fruit }) {
  return (
    <li className="list-item" style={{ padding: '8px 10px', gap: 10 }}>
      <span style={{ fontSize: 20 }} aria-hidden>
        {fruit.emoji}
      </span>
      <span className="small bold truncate" style={{ width: 64, flex: 'none' }}>
        {fruit.name}
      </span>
      <input className="input" style={{ height: 32, fontSize: 13 }} placeholder={`note for ${fruit.name}…`} aria-label={`Note for ${fruit.name}`} />
    </li>
  )
}

function IndexKeyBug() {
  const [fruits, setFruits] = useState(INITIAL_FRUITS)
  const [added, setAdded] = useState(0)
  const [version, setVersion] = useState(0)

  function prepend() {
    const extra = EXTRA_FRUITS[added % EXTRA_FRUITS.length]
    setFruits((prev) => [{ ...extra, id: `extra-${added}` }, ...prev])
    setAdded((n) => n + 1)
  }

  function shuffle() {
    setFruits((prev) => {
      const next = [...prev]
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[next[i], next[j]] = [next[j], next[i]]
      }
      return next
    })
  }

  function reset() {
    setFruits(INITIAL_FRUITS)
    setAdded(0)
    setVersion((v) => v + 1) // changing the key of both lists remounts them → clears all notes
  }

  return (
    <Demo
      wide
      step={2}
      title="Why index keys break state"
      description="Both lists render the same array. Type a note into every row of BOTH lists, then prepend or shuffle. Watch the left list attach your notes to the wrong fruit."
    >
      <div className="row">
        <Button icon="plus" onClick={prepend}>
          Prepend fruit
        </Button>
        <Button variant="secondary" icon="refresh" onClick={shuffle}>
          Shuffle
        </Button>
        <Button variant="secondary" icon="trash" onClick={() => setFruits((prev) => prev.slice(1))} disabled={fruits.length === 0}>
          Remove first
        </Button>
        <Button variant="ghost" onClick={reset}>
          Reset
        </Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 14 }}>
        <div className="panel stack-sm">
          <div className="row between">
            <span className="mono small text-rose">key={'{index}'}</span>
            <Badge tone="rose">buggy</Badge>
          </div>
          <ul className="list" key={`index-${version}`}>
            {fruits.map((fruit, index) => (
              // ❌ Index as key — deliberately wrong to demonstrate the bug
              <FruitRow key={index} fruit={fruit} />
            ))}
          </ul>
        </div>
        <div className="panel stack-sm">
          <div className="row between">
            <span className="mono small text-green">key={'{fruit.id}'}</span>
            <Badge tone="green">correct</Badge>
          </div>
          <ul className="list" key={`id-${version}`}>
            {fruits.map((fruit) => (
              <FruitRow key={fruit.id} fruit={fruit} />
            ))}
          </ul>
        </div>
      </div>

      <Callout tone="info" title="What is happening?">
        With index keys, after a prepend the new fruit gets key 0 — the key the old first row had — so React reuses that
        row’s DOM input (with your note) for the new fruit. Stable ids let React move the right instance instead.
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. key also resets state                                                    */
/* -------------------------------------------------------------------------- */
function MessageEditor({ contact }) {
  const [draft, setDraft] = useState('')
  return (
    <div className="stack-sm">
      <label className="label" htmlFor="key-reset-draft">
        Message to {contact.name.split(' ')[0]}
      </label>
      <textarea
        id="key-reset-draft"
        className="textarea"
        style={{ minHeight: 80 }}
        value={draft}
        placeholder="Write a draft, then switch contact…"
        onChange={(e) => setDraft(e.target.value)}
      />
    </div>
  )
}

function KeyResetDemo() {
  const [contactId, setContactId] = useState(users[0].id)
  const [useKey, setUseKey] = useState(true)
  const contact = users.find((u) => u.id === contactId)

  return (
    <Demo
      step={3}
      title="key resets component state"
      description={
        <>
          A different <code>key</code> tells React “this is a different component” — it unmounts the old one and mounts a
          fresh one. Perfect for resetting a form when the selected item changes.
        </>
      }
    >
      <div className="row">
        {users.slice(0, 4).map((u) => (
          <button key={u.id} type="button" className="chip" aria-pressed={u.id === contactId} onClick={() => setContactId(u.id)}>
            {u.name.split(' ')[0]}
          </button>
        ))}
      </div>
      <Switch
        checked={useKey}
        onChange={setUseKey}
        label={
          <>
            pass <code>key={'{contact.id}'}</code>
          </>
        }
      />
      {useKey ? <MessageEditor key={contact.id} contact={contact} /> : <MessageEditor contact={contact} />}
      <Callout tone={useKey ? 'success' : 'warning'}>
        {useKey
          ? 'Switching contact gives you a clean draft — no message sent to the wrong person.'
          : 'Without a key the same instance is reused, so your draft leaks to the next contact.'}
      </Callout>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Nested lists — keys at every level                                       */
/* -------------------------------------------------------------------------- */
const GROUPED = products.slice(0, 18).reduce((groups, product) => {
  ;(groups[product.category] ??= []).push(product)
  return groups
}, {})

function NestedListDemo() {
  const [open, setOpen] = useState(() => new Set(['Audio']))

  function toggle(category) {
    setOpen((prev) => {
      const next = new Set(prev) // copy the Set — never mutate state in place
      if (next.has(category)) next.delete(category)
      else next.add(category)
      return next
    })
  }

  return (
    <Demo
      step={4}
      title="Nested lists"
      description="Each map() level needs its own keys. Keys only have to be unique among siblings — not globally."
    >
      <div className="list" style={{ maxHeight: 330, overflowY: 'auto' }}>
        {Object.entries(GROUPED).map(([category, items]) => (
          <div key={category} className="panel" style={{ padding: 0 }}>
            <button
              type="button"
              onClick={() => toggle(category)}
              aria-expanded={open.has(category)}
              className="row between"
              style={{ width: '100%', padding: '10px 14px', background: 'none', border: 0, cursor: 'pointer', color: 'inherit' }}
            >
              <span className="bold small">{category}</span>
              <span className="row-nowrap" style={{ gap: 8 }}>
                <Badge tone="slate">{items.length}</Badge>
                <Icon name="chevronDown" size={16} style={{ transform: open.has(category) ? 'rotate(180deg)' : 'none', transition: 'transform .25s' }} />
              </span>
            </button>
            {open.has(category) && (
              <ul className="list fade-in" style={{ padding: '0 10px 10px' }}>
                {items.map((product) => (
                  <li key={product.id} className="list-item row between small" style={{ padding: '8px 12px' }}>
                    <span className="truncate">{product.name}</span>
                    <span className="mono subtle">{formatPrice(product.price)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. When index keys are fine                                                 */
/* -------------------------------------------------------------------------- */
function StaticListDemo() {
  const [count, setCount] = useState(5)

  return (
    <Demo
      step={5}
      title="When an index key is OK"
      description={
        <>
          If a list is <strong>static</strong> — never reordered, filtered or inserted into, and its items have no state
          — the index is a fine key. <code>Array.from({'{ length: n }'})</code> placeholders are the classic case.
        </>
      }
    >
      <Field label={`Render ${count} placeholders`}>
        {(id) => (
          <input id={id} type="range" className="range" min={1} max={12} value={count} onChange={(e) => setCount(Number(e.target.value))} />
        )}
      </Field>
      <div className="row panel" style={{ gap: 8 }}>
        {Array.from({ length: count }, (_, i) => (
          // ✅ Index key is fine here: static, stateless, append-only list
          <span key={i} className="chip mono pop" style={{ width: 44, justifyContent: 'center' }}>
            {i + 1}
          </span>
        ))}
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function ListsAndKeysExercise() {
  return (
    <DemoGrid>
      <FilterSortList />
      <KeyResetDemo />
      <IndexKeyBug />
      <NestedListDemo />
      <StaticListDemo />
      <Notes
        items={[
          <>
            Render lists with <code>{'array.map(item => <Item key={item.id} />)'}</code>. Chain <code>filter</code> /{' '}
            <code>sort</code> first — and derive, don’t store, the result.
          </>,
          <>
            <code>key</code> is how React <strong>identifies</strong> an item between renders during reconciliation. It is
            not passed to the component as a prop.
          </>,
          <>
            Keys must be <strong>stable, predictable and unique among siblings</strong>. Prefer ids from your data; never
            generate them with <code>Math.random()</code> during render.
          </>,
          <>
            Index keys cause <strong>state to stick to positions</strong>: inputs, focus and local state end up on the wrong
            item after inserts, deletes or reorders.
          </>,
          <>
            Index keys are acceptable only for static lists that never change order and whose items hold no state.
          </>,
          <>
            Changing a component’s <code>key</code> <strong>remounts</strong> it — a clean way to reset state when the
            “identity” of what it shows changes.
          </>,
          <>
            <code>sort()</code> and <code>reverse()</code> mutate in place — copy first (<code>[...arr]</code>) or use{' '}
            <code>toSorted()</code> / <code>toReversed()</code>.
          </>,
          <>
            Use <code>{'<Fragment key={id}>'}</code> when each item renders several sibling elements.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
