import { useCallback, useEffect, useReducer, useState } from 'react'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, LogPanel, Notes, Stat } from '../../components/ui'
import { useLogs } from '../../hooks/useLogs'
import { products } from '../../lib/fakeApi'
import { formatPrice } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* 1. Warm-up — a counter reducer                                              */
/* -------------------------------------------------------------------------- */
function counterReducer(state, action) {
  switch (action.type) {
    case 'incremented':
      return { ...state, count: state.count + state.step }
    case 'decremented':
      return { ...state, count: state.count - state.step }
    case 'step_changed':
      return { ...state, step: action.step }
    case 'reset':
      return { ...state, count: 0 }
    default:
      throw new Error(`Unknown action: ${action.type}`)
  }
}

function CounterDemo() {
  const [state, dispatch] = useReducer(counterReducer, { count: 0, step: 1 })

  return (
    <Demo
      step={1}
      title="Warm-up: counter with a step"
      description={
        <>
          Event handlers only <strong>describe what happened</strong> with <code>dispatch(action)</code>. The reducer
          decides how the state changes.
        </>
      }
      badge={<Badge tone="cyan">step {state.step}</Badge>}
    >
      <div className="panel row between">
        <span className="big-number">{state.count}</span>
        <div className="row">
          <Button variant="secondary" iconOnly icon="minus" aria-label="Decrement" onClick={() => dispatch({ type: 'decremented' })} />
          <Button variant="secondary" iconOnly icon="plus" aria-label="Increment" onClick={() => dispatch({ type: 'incremented' })} />
          <Button variant="ghost" iconOnly icon="refresh" aria-label="Reset" onClick={() => dispatch({ type: 'reset' })} />
        </div>
      </div>
      <div className="row">
        <span className="small subtle">Step:</span>
        {[1, 5, 10].map((step) => (
          <button
            key={step}
            type="button"
            className="chip"
            aria-pressed={state.step === step}
            onClick={() => dispatch({ type: 'step_changed', step })}
          >
            {step}
          </button>
        ))}
      </div>
      <pre className="json-view">{`dispatch({ type: 'incremented' })\n→ ${JSON.stringify(state)}`}</pre>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2–5. Shopping cart                                                          */
/* -------------------------------------------------------------------------- */

// Action types as constants → typos become reference errors instead of silent no-ops.
const ActionTypes = {
  ADD_ITEM: 'cart/addItem',
  REMOVE_ITEM: 'cart/removeItem',
  INCREMENT: 'cart/increment',
  DECREMENT: 'cart/decrement',
  APPLY_COUPON: 'cart/applyCoupon',
  REMOVE_COUPON: 'cart/removeCoupon',
  CLEAR: 'cart/clear',
  UNDO: 'history/undo',
}

const ACTION_TONES = {
  [ActionTypes.ADD_ITEM]: 'green',
  [ActionTypes.INCREMENT]: 'cyan',
  [ActionTypes.DECREMENT]: 'amber',
  [ActionTypes.REMOVE_ITEM]: 'rose',
  [ActionTypes.APPLY_COUPON]: 'violet',
  [ActionTypes.REMOVE_COUPON]: 'pink',
  [ActionTypes.CLEAR]: 'rose',
  [ActionTypes.UNDO]: 'blue',
}

const COUPONS = {
  REACT10: { percent: 10, minSubtotal: 0, label: '10% off everything' },
  HOOKS20: { percent: 20, minSubtotal: 15000, label: '20% off above ₹15,000' },
  FREESHIP: { percent: 0, freeShipping: true, minSubtotal: 0, label: 'Free shipping' },
}

const CATALOG = products.slice(0, 8)
const MAX_QTY = 9
const FREE_SHIPPING_ABOVE = 2999
const STORAGE_KEY = 'rx:useReducer-cart'

/** Pure helper — derives every number from the cart. Never stored in state. */
function getTotals({ items, coupon }) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0)
  const count = items.reduce((sum, item) => sum + item.qty, 0)
  const couponActive = Boolean(coupon) && subtotal >= coupon.minSubtotal
  const discount = couponActive ? Math.round((subtotal * coupon.percent) / 100) : 0
  const shipping = items.length === 0 || subtotal >= FREE_SHIPPING_ABOVE || (couponActive && coupon.freeShipping) ? 0 : 99
  const tax = Math.round((subtotal - discount) * 0.18)
  return { subtotal, count, couponActive, discount, shipping, tax, total: subtotal - discount + shipping + tax }
}

/**
 * The reducer: (state, action) => nextState.
 * Pure: no API calls, no Date.now(), no mutation — same input always gives the same output.
 */
function cartReducer(state, action) {
  switch (action.type) {
    case ActionTypes.ADD_ITEM: {
      const exists = state.items.some((item) => item.id === action.product.id)
      const items = exists
        ? state.items.map((item) => (item.id === action.product.id ? { ...item, qty: Math.min(item.qty + 1, MAX_QTY) } : item))
        : [...state.items, { id: action.product.id, name: action.product.name, category: action.product.category, price: action.product.price, qty: 1 }]
      return { ...state, items }
    }
    case ActionTypes.INCREMENT:
      return {
        ...state,
        items: state.items.map((item) => (item.id === action.id ? { ...item, qty: Math.min(item.qty + 1, MAX_QTY) } : item)),
      }
    case ActionTypes.DECREMENT:
      return {
        ...state,
        items: state.items
          .map((item) => (item.id === action.id ? { ...item, qty: item.qty - 1 } : item))
          .filter((item) => item.qty > 0), // quantity 0 → remove the line
      }
    case ActionTypes.REMOVE_ITEM:
      return { ...state, items: state.items.filter((item) => item.id !== action.id) }
    case ActionTypes.APPLY_COUPON: {
      const code = action.code.trim().toUpperCase()
      const coupon = COUPONS[code]
      if (!coupon) return { ...state, couponError: `“${code || ' '}” is not a valid coupon.` }
      const { subtotal } = getTotals(state)
      if (subtotal < coupon.minSubtotal) {
        return { ...state, couponError: `${code} needs a subtotal of ${formatPrice(coupon.minSubtotal)}.` }
      }
      return { ...state, coupon: { code, ...coupon }, couponError: null }
    }
    case ActionTypes.REMOVE_COUPON:
      return { ...state, coupon: null, couponError: null }
    case ActionTypes.CLEAR:
      return state.items.length === 0 && !state.coupon ? state : { items: [], coupon: null, couponError: null }
    default:
      throw new Error(`Unknown action: ${action.type}`)
  }
}

/**
 * Higher-order reducer that adds undo to ANY reducer.
 * Shape: { past: [...previousStates], present: currentState }
 */
function undoable(reducer, limit = 20) {
  return function undoableReducer(state, action) {
    if (action.type === ActionTypes.UNDO) {
      if (state.past.length === 0) return state
      return { past: state.past.slice(0, -1), present: state.past[state.past.length - 1] }
    }
    const next = reducer(state.present, action)
    if (next === state.present) return state // nothing changed → no history entry, no re-render
    return { past: [...state.past, state.present].slice(-limit), present: next }
  }
}

const cartWithUndo = undoable(cartReducer)

const STARTER_CART = {
  items: [{ id: CATALOG[1].id, name: CATALOG[1].name, category: CATALOG[1].category, price: CATALOG[1].price, qty: 1 }],
  coupon: null,
  couponError: null,
}

/** Lazy initialiser (3rd argument of useReducer) — runs ONCE, on mount. */
function createInitialState(starter) {
  let present = starter
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved) present = { ...starter, ...JSON.parse(saved), couponError: null }
  } catch {
    /* corrupted / blocked storage → fall back to the starter cart */
  }
  return { past: [], present }
}

function describe(action) {
  const extra = action.product
    ? `, product: '${action.product.name}'`
    : action.id
      ? `, id: ${action.id}`
      : action.code !== undefined
        ? `, code: '${action.code}'`
        : ''
  return `dispatch({ type: '${action.type}'${extra} })`
}

function Catalog({ items, dispatch }) {
  return (
    <Demo
      step={2}
      title="Catalog"
      description={
        <>
          Every “Add” dispatches <code>{`{ type: '${ActionTypes.ADD_ITEM}', product }`}</code>. The button doesn’t know how
          the cart is stored.
        </>
      }
    >
      <ul className="list" style={{ maxHeight: 420, overflowY: 'auto' }}>
        {CATALOG.map((product) => {
          const inCart = items.find((item) => item.id === product.id)
          return (
            <li key={product.id} className="list-item">
              <span className="avatar" style={{ '--tone': 'var(--indigo)' }}>
                {product.name.slice(0, 2).toUpperCase()}
              </span>
              <span className="grow">
                <span className="small bold truncate" style={{ display: 'block' }}>
                  {product.name}
                </span>
                <span className="tiny subtle">
                  {product.category} · {formatPrice(product.price)}
                </span>
              </span>
              {inCart && <Badge tone="green">×{inCart.qty}</Badge>}
              <Button
                size="sm"
                variant="secondary"
                icon="plus"
                disabled={inCart?.qty >= MAX_QTY}
                onClick={() => dispatch({ type: ActionTypes.ADD_ITEM, product })}
              >
                Add
              </Button>
            </li>
          )
        })}
      </ul>
    </Demo>
  )
}

function Cart({ cart, canUndo, undoCount, dispatch }) {
  const [code, setCode] = useState('')
  const totals = getTotals(cart)

  return (
    <Demo
      step={3}
      title="Cart"
      description="Quantities, coupons, undo and derived totals — all driven by one reducer."
      badge={<Badge tone="violet" icon="layers">{totals.count} items</Badge>}
    >
      {cart.items.length === 0 ? (
        <Empty icon="sparkles">Your cart is empty — add something from the catalog.</Empty>
      ) : (
        <ul className="list">
          {cart.items.map((item) => (
            <li key={item.id} className="list-item">
              <span className="grow">
                <span className="small bold truncate" style={{ display: 'block' }}>
                  {item.name}
                </span>
                <span className="tiny subtle mono">
                  {formatPrice(item.price)} × {item.qty} = {formatPrice(item.price * item.qty)}
                </span>
              </span>
              <Button size="sm" variant="ghost" iconOnly icon="minus" aria-label="Decrease" onClick={() => dispatch({ type: ActionTypes.DECREMENT, id: item.id })} />
              <span className="mono bold tabular" style={{ width: 16, textAlign: 'center' }}>
                {item.qty}
              </span>
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                icon="plus"
                aria-label="Increase"
                disabled={item.qty >= MAX_QTY}
                onClick={() => dispatch({ type: ActionTypes.INCREMENT, id: item.id })}
              />
              <Button size="sm" variant="ghost" iconOnly icon="trash" aria-label={`Remove ${item.name}`} onClick={() => dispatch({ type: ActionTypes.REMOVE_ITEM, id: item.id })} />
            </li>
          ))}
        </ul>
      )}

      {cart.coupon ? (
        <div className="row between">
          <Badge tone={totals.couponActive ? 'green' : 'amber'} icon="sparkles">
            {cart.coupon.code} · {cart.coupon.label}
          </Badge>
          <Button size="sm" variant="ghost" icon="x" onClick={() => dispatch({ type: ActionTypes.REMOVE_COUPON })}>
            Remove
          </Button>
        </div>
      ) : (
        <form
          className="stack-sm"
          onSubmit={(e) => {
            e.preventDefault()
            dispatch({ type: ActionTypes.APPLY_COUPON, code })
            setCode('')
          }}
        >
          <div className="row-nowrap">
            <input className="input" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Coupon code" />
            <Button type="submit" variant="secondary" disabled={!code.trim()}>
              Apply
            </Button>
          </div>
          {cart.couponError && <span className="error-text">{cart.couponError}</span>}
          <div className="row">
            <span className="tiny subtle">Try:</span>
            {Object.keys(COUPONS).map((c) => (
              <button key={c} type="button" className="chip mono" style={{ height: 26 }} onClick={() => dispatch({ type: ActionTypes.APPLY_COUPON, code: c })}>
                {c}
              </button>
            ))}
          </div>
        </form>
      )}

      {cart.coupon && !totals.couponActive && (
        <Callout tone="warning">
          {cart.coupon.code} needs {formatPrice(cart.coupon.minSubtotal)} — the discount is paused until you add more.
        </Callout>
      )}

      <div className="panel stack-sm small">
        <Row label="Subtotal" value={formatPrice(totals.subtotal)} />
        <Row label="Discount" value={totals.discount ? `− ${formatPrice(totals.discount)}` : '—'} tone={totals.discount ? 'text-green' : ''} />
        <Row label={`Shipping (free above ${formatPrice(FREE_SHIPPING_ABOVE)})`} value={totals.shipping ? formatPrice(totals.shipping) : 'Free'} />
        <Row label="GST 18%" value={formatPrice(totals.tax)} />
        <hr className="divider" />
        <Row label={<strong>Total</strong>} value={<strong className="gradient-text" style={{ fontSize: 18 }}>{formatPrice(totals.total)}</strong>} />
      </div>

      <div className="row between">
        <Button variant="secondary" icon="arrowLeft" disabled={!canUndo} onClick={() => dispatch({ type: ActionTypes.UNDO })}>
          Undo {undoCount > 0 && `(${undoCount})`}
        </Button>
        <Button variant="danger" icon="trash" disabled={cart.items.length === 0 && !cart.coupon} onClick={() => dispatch({ type: ActionTypes.CLEAR })}>
          Clear cart
        </Button>
      </div>
    </Demo>
  )
}

function Row({ label, value, tone }) {
  return (
    <div className="row between">
      <span className="muted">{label}</span>
      <span className={`mono tabular ${tone ?? ''}`}>{value}</span>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
export default function UseReducerExercise() {
  const { logs, log, clear } = useLogs()
  // useReducer(reducer, initialArg, init) → init(initialArg) is called once to build the state.
  const [state, rawDispatch] = useReducer(cartWithUndo, STARTER_CART, createInitialState)
  const cart = state.present

  // Wrap dispatch to log every action. `rawDispatch` is stable, `log` is stable → so is this.
  const dispatch = useCallback(
    (action) => {
      log(describe(action), ACTION_TONES[action.type])
      rawDispatch(action)
    },
    [log],
  )

  // Persist the cart (side effects belong in effects, never in the reducer).
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: cart.items, coupon: cart.coupon }))
    } catch {
      /* storage full / blocked */
    }
  }, [cart.items, cart.coupon])

  return (
    <DemoGrid>
      <CounterDemo />
      <Catalog items={cart.items} dispatch={dispatch} />
      <Cart cart={cart} canUndo={state.past.length > 0} undoCount={state.past.length} dispatch={dispatch} />

      <Demo
        step={4}
        title="Action log"
        description="Because every change flows through dispatch, logging (or analytics, or debugging) lives in one place."
        badge={<Badge tone="cyan">{logs.length} actions</Badge>}
      >
        <LogPanel logs={logs} onClear={clear} height={260} title="dispatch" emptyText="Add something to the cart…" />
      </Demo>

      <Demo
        step={5}
        title="State inspector & lazy init"
        description={
          <>
            The initial cart was read from <code>localStorage</code> by the <strong>init function</strong> — reload the page
            and it survives. The <code>undoable()</code> wrapper keeps previous states in <code>past</code>.
          </>
        }
      >
        <div className="grid-3">
          <Stat label="lines" value={cart.items.length} tone="violet" />
          <Stat label="history" value={state.past.length} tone="blue" />
          <Stat label="coupon" value={cart.coupon?.code ?? '—'} tone="green" />
        </div>
        <pre className="json-view">{JSON.stringify(cart, null, 2)}</pre>
      </Demo>

      <Notes
        items={[
          <>
            <code>{'const [state, dispatch] = useReducer(reducer, initialArg, init?)'}</code>. The reducer{' '}
            <code>{'(state, action) => newState'}</code> must be <strong>pure</strong>: no side effects, no mutation.
          </>,
          <>
            Prefer <code>useReducer</code> over <code>useState</code> when many events update the same state, the next state
            depends on several fields, or you want the logic testable in isolation.
          </>,
          <>
            Actions describe <strong>what happened</strong> (<code>cart/addItem</code>), not how to change state. Constants
            for action types catch typos.
          </>,
          <>
            <code>dispatch</code> is <strong>stable</strong> across renders — safe to pass to memo children, effect deps and
            context (state + dispatch context = mini Redux).
          </>,
          <>
            The third argument is a <strong>lazy initialiser</strong>: <code>init(initialArg)</code> runs only once —
            perfect for reading <code>localStorage</code>.
          </>,
          <>
            Keep totals, counts and validity <strong>derived</strong> during render — store the minimal state only.
          </>,
          <>
            Returning the <strong>same</strong> state object bails out of the re-render. Throw on unknown actions to surface
            bugs early.
          </>,
          <>
            Higher-order reducers like <code>undoable()</code> add cross-cutting features (undo, logging) without touching
            business logic — the same idea as Redux enhancers.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
