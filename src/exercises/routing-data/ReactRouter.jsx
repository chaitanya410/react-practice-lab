import { useEffect, useState } from 'react'
import {
  Link,
  matchPath,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from 'react-router'
import { Badge, Button, Callout, Demo, DemoGrid, Empty, Field, Icon, Notes, Skeleton, Stat } from '../../components/ui'
import { api, isAbortError, products, users } from '../../lib/fakeApi'
import { cx, formatPrice } from '../../lib/utils'

/*
 * HOW THIS WORKS
 * The app already renders this file at the route "/exercise/:slug/*". The trailing
 * "/*" lets us declare DESCENDANT <Routes> here, and every path below is RELATIVE
 * to "/exercise/react-router". So "users/3" becomes "/exercise/react-router/users/3".
 */

const navClass = ({ isActive }) => cx('chip', isActive && 'active')

/* -------------------------------------------------------------------------- */
/* Layout route — persistent nav + <Outlet /> for the matched child            */
/* -------------------------------------------------------------------------- */
function MiniLayout({ base }) {
  const location = useLocation()
  const [user, setUser] = useState(null)

  // Shared with every child route through useOutletContext().
  const outletContext = {
    base,
    user,
    login: (name) => setUser({ name }),
    logout: () => setUser(null),
  }

  return (
    <div className="stack">
      {/*
        Why absolute links here? This pathless layout sits directly under the app's splat
        route ("/exercise/:slug/*"). In v7, relative links rendered there resolve against
        the FULL current URL (including the splat), so "users" on /users/3 would become
        /users/3/users. Children with their own `path` (users, :userId, login…) can safely
        use relative links — and they do below.
      */}
      <nav className="row" aria-label="Mini app">
        {/* `end` → only active on the exact index URL, not on /users etc. */}
        <NavLink end to={base} className={navClass}>
          <Icon name="home" size={14} /> Home
        </NavLink>
        <NavLink to={`${base}/users`} className={navClass}>
          <Icon name="users" size={14} /> Users
        </NavLink>
        <NavLink to={`${base}/products`} className={navClass}>
          <Icon name="filter" size={14} /> Products
        </NavLink>
        <NavLink to={`${base}/dashboard`} className={navClass}>
          <Icon name="lock" size={14} /> Dashboard
        </NavLink>
        <NavLink to={`${base}/does-not-exist`} className={navClass}>
          <Icon name="alert" size={14} /> Broken link
        </NavLink>
        <span className="grow" />
        {user ? (
          <Badge tone="green" icon="user">
            {user.name}
          </Badge>
        ) : (
          <Badge tone="slate" icon="lock">
            guest
          </Badge>
        )}
      </nav>

      {/* key → re-run the fade-in animation on every navigation */}
      <div key={location.pathname} className="panel fade-in" style={{ minHeight: 300 }}>
        <Outlet context={outletContext} />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* index route                                                                 */
/* -------------------------------------------------------------------------- */
function MiniHome() {
  const navigate = useNavigate()

  return (
    <div className="stack">
      <h3 style={{ fontSize: 20 }}>Welcome to the mini app 👋</h3>
      <p className="small muted" style={{ maxWidth: 620 }}>
        Everything inside this panel is chosen by the <code>{'<Routes>'}</code> declared in <code>ReactRouter.jsx</code>.
        Click around and watch the address bar above — these are real URLs, so the browser back button and refresh both work.
      </p>
      <div className="row">
        <Button icon="user" onClick={() => navigate('users/3')}>
          navigate(&apos;users/3&apos;)
        </Button>
        <Button variant="secondary" icon="filter" onClick={() => navigate('products?category=Audio&sort=price-asc')}>
          Audio, cheapest first
        </Button>
        <Button variant="ghost" icon="lock" onClick={() => navigate('dashboard')}>
          Visit protected page
        </Button>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* nested routes: /users → layout, /users (index), /users/:userId              */
/* -------------------------------------------------------------------------- */
function UsersLayout() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: 16, alignItems: 'start' }}>
      <ul className="list">
        {users.map((user) => (
          <li key={user.id}>
            {/* Relative link: resolves to …/users/<id> */}
            <NavLink to={String(user.id)} className={({ isActive }) => cx('list-item', isActive && 'selected')}>
              <span className="avatar" data-tone={user.tone} style={{ width: 30, height: 30, borderRadius: 10, fontSize: 11 }}>
                {user.initials}
              </span>
              <span className="truncate small bold">{user.name}</span>
            </NavLink>
          </li>
        ))}
      </ul>
      {/* The list stays mounted while only this part changes. */}
      <Outlet />
    </div>
  )
}

function UsersIndex() {
  return (
    <Empty icon="users">
      <div className="stack-sm" style={{ alignItems: 'center' }}>
        <span>
          Pick a user — its id becomes the <code>:userId</code> URL param.
        </span>
        <Link to="99" className="btn btn-ghost btn-sm">
          Try a user that does not exist
        </Link>
      </div>
    </Empty>
  )
}

function UserDetail() {
  const { userId } = useParams() // always a STRING
  const navigate = useNavigate()
  const [result, setResult] = useState({ id: null })
  const id = Number(userId)

  // The component is NOT remounted when only :userId changes, so the effect must depend on it.
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([api.getUser(userId, { signal }), api.getPostsByUser(userId, { signal })])
      .then(([user, posts]) => setResult({ id: userId, user, posts }))
      .catch((error) => {
        if (!isAbortError(error)) setResult({ id: userId, error })
      })
    return () => controller.abort() // navigating away cancels the stale request
  }, [userId])

  const loading = result.id !== userId

  if (loading) {
    return (
      <div className="stack">
        <div className="row-nowrap">
          <Skeleton width={48} height={48} radius={14} />
          <div className="grow stack-sm">
            <Skeleton width="60%" height={14} />
            <Skeleton width="40%" height={11} />
          </div>
        </div>
        <Skeleton height={64} radius={12} />
        <Skeleton height={110} radius={12} />
      </div>
    )
  }

  if (result.error) {
    return (
      <div className="stack">
        <Callout tone="danger" title="Could not load this user">
          {result.error.message}
        </Callout>
        {/* ".." = the parent ROUTE (users), not the parent folder of the URL */}
        <Link to=".." className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}>
          <Icon name="arrowLeft" size={15} /> Back to users
        </Link>
      </div>
    )
  }

  const { user, posts } = result
  return (
    <div className="stack fade-in">
      <div className="row-nowrap">
        <span className="avatar" data-tone={user.tone} style={{ width: 48, height: 48, borderRadius: 14, fontSize: 16 }}>
          {user.initials}
        </span>
        <div className="grow">
          <div className="bold">{user.name}</div>
          <div className="tiny subtle">{user.role}</div>
        </div>
        <Badge tone="violet">:userId = “{userId}”</Badge>
      </div>
      <div className="grid-2">
        <Stat label="City" value={user.city} />
        <Stat label="Fetched in" value={`${user.fetchedIn} ms`} tone="cyan" />
      </div>
      <div className="panel-title" style={{ margin: 0 }}>
        Recent posts
      </div>
      <ul className="list">
        {posts.map((post) => (
          <li key={post.id} className="list-item small">
            <span className="grow truncate">{post.title}</span>
            <Badge tone={post.tone}>{post.tag}</Badge>
          </li>
        ))}
      </ul>
      <div className="row between">
        <Button variant="secondary" size="sm" icon="arrowLeft" disabled={id <= 1} onClick={() => navigate(`../${id - 1}`)}>
          Previous
        </Button>
        <Button variant="secondary" size="sm" iconRight="arrowRight" disabled={id >= users.length} onClick={() => navigate(`../${id + 1}`)}>
          Next
        </Button>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* useSearchParams — filter & sort state that lives in the URL                 */
/* -------------------------------------------------------------------------- */
const CATEGORIES = ['All', ...new Set(products.map((p) => p.category))]
const SORTS = {
  name: { label: 'Name A–Z', compare: (a, b) => a.name.localeCompare(b.name) },
  'price-asc': { label: 'Price ↑', compare: (a, b) => a.price - b.price },
  'price-desc': { label: 'Price ↓', compare: (a, b) => b.price - a.price },
  rating: { label: 'Top rated', compare: (a, b) => b.rating - a.rating },
}

function MiniProducts() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const category = searchParams.get('category') ?? 'All'
  const sort = SORTS[searchParams.get('sort')] ? searchParams.get('sort') : 'name'

  function update(key, value, defaultValue) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (!value || value === defaultValue) next.delete(key)
        else next.set(key, value)
        return next
      },
      // replace → typing doesn't push one history entry per keystroke
      { replace: true },
    )
  }

  const results = products
    .filter((p) => (category === 'All' || p.category === category) && p.name.toLowerCase().includes(q.toLowerCase()))
    .sort(SORTS[sort].compare)

  return (
    <div className="stack">
      <div className="grid-3">
        <Field label="Search (?q=)">
          {(id) => <input id={id} className="input" value={q} placeholder="e.g. mouse" onChange={(e) => update('q', e.target.value, '')} />}
        </Field>
        <Field label="Category (?category=)">
          {(id) => (
            <select id={id} className="select" value={category} onChange={(e) => update('category', e.target.value, 'All')}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Sort (?sort=)">
          {(id) => (
            <select id={id} className="select" value={sort} onChange={(e) => update('sort', e.target.value, 'name')}>
              {Object.entries(SORTS).map(([value, s]) => (
                <option key={value} value={value}>
                  {s.label}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <div className="row between small">
        <span className="muted">
          {results.length} product{results.length === 1 ? '' : 's'}
        </span>
        {searchParams.size > 0 && (
          <Button variant="ghost" size="sm" icon="x" onClick={() => setSearchParams({}, { replace: true })}>
            Clear filters
          </Button>
        )}
      </div>
      {results.length === 0 ? (
        <Empty icon="search">No products match these filters.</Empty>
      ) : (
        <ul className="grid-2" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {results.slice(0, 6).map((p) => (
            <li key={p.id} className="list-item">
              <div className="grow">
                <div className="bold small truncate">{p.name}</div>
                <div className="tiny subtle">
                  {p.category} · ★ {p.rating}
                </div>
              </div>
              <span className="mono small">{formatPrice(p.price)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Protected route + login with redirect back                                  */
/* -------------------------------------------------------------------------- */
function RequireAuth({ children }) {
  const { user } = useOutletContext()
  const location = useLocation()
  if (!user) {
    // Remember where the user wanted to go; `replace` avoids a back-button loop.
    return <Navigate to="../login" replace state={{ from: location }} />
  }
  return children
}

function MiniLogin() {
  const { user, login } = useOutletContext()
  const navigate = useNavigate()
  const location = useLocation()
  const [name, setName] = useState('Aarav')
  const from = location.state?.from?.pathname

  function handleSubmit(event) {
    event.preventDefault()
    login(name.trim() || 'Guest')
    // Programmatic navigation after a successful "submit".
    navigate(from ?? '../dashboard', { replace: true })
  }

  if (user) {
    return (
      <Empty icon="checkCircle">
        You are already signed in as {user.name}.{' '}
        <Link to="../dashboard" className="text-violet">
          Open the dashboard
        </Link>
      </Empty>
    )
  }

  return (
    <form className="stack" style={{ maxWidth: 420 }} onSubmit={handleSubmit}>
      {from && (
        <Callout tone="warning" title="Redirected by <Navigate>">
          <code>{from}</code> requires a login. You will be sent back there afterwards.
        </Callout>
      )}
      <Field label="Your name">{(id) => <input id={id} className="input" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
      <div className="row">
        <Button type="submit" icon="lock">
          Sign in
        </Button>
        <Button variant="ghost" onClick={() => navigate(-1)}>
          Go back
        </Button>
      </div>
    </form>
  )
}

function MiniDashboard() {
  const { user, logout } = useOutletContext()

  return (
    <div className="stack">
      <div className="row between">
        <div>
          <h3 style={{ fontSize: 20 }}>Dashboard</h3>
          <p className="small muted">Only reachable when signed in, {user.name}.</p>
        </div>
        <Button variant="danger" size="sm" icon="x" onClick={logout}>
          Log out
        </Button>
      </div>
      <div className="grid-3">
        <Stat label="Revenue" value="₹4.2L" tone="green" />
        <Stat label="Orders" value="318" tone="violet" />
        <Stat label="Refunds" value="7" tone="rose" />
      </div>
      <p className="tiny subtle">
        Logging out re-renders <code>{'<RequireAuth>'}</code>, which immediately redirects you to the login page.
      </p>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* catch-all 404                                                               */
/* -------------------------------------------------------------------------- */
function MiniNotFound() {
  const { base } = useOutletContext()
  const location = useLocation()
  return (
    <Empty icon="alert">
      <div className="stack-sm" style={{ alignItems: 'center' }}>
        <span>
          No route matches <code>{location.pathname.slice(base.length)}</code> — the <code>*</code> route caught it.
        </span>
        {/* Absolute link: relative links inside a splat route resolve against the full URL. */}
        <Link to={base} className="btn btn-secondary btn-sm">
          <Icon name="home" size={15} /> Back to mini home
        </Link>
      </div>
    </Empty>
  )
}

/* -------------------------------------------------------------------------- */
/* Browser-like address bar                                                    */
/* -------------------------------------------------------------------------- */
function UrlBar({ base }) {
  const location = useLocation()
  const navigate = useNavigate()
  const rest = location.pathname.slice(base.length)

  return (
    <div className="row-nowrap panel" style={{ padding: 8, gap: 6 }}>
      <Button variant="ghost" size="sm" iconOnly icon="arrowLeft" aria-label="Back" onClick={() => navigate(-1)} />
      <Button variant="ghost" size="sm" iconOnly icon="arrowRight" aria-label="Forward" onClick={() => navigate(1)} />
      <Button variant="ghost" size="sm" iconOnly icon="home" aria-label="Mini app home" onClick={() => navigate(base)} />
      <div
        className="grow mono small truncate"
        aria-label="Current URL"
        style={{ padding: '6px 12px', borderRadius: 10, background: 'var(--input-bg)', border: '1px solid var(--glass-border)' }}
      >
        <span className="subtle">{base}</span>
        <span className="text-violet">{rest}</span>
        <span className="text-cyan">{location.search}</span>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Route matcher — which pattern matched the current URL?                      */
/* -------------------------------------------------------------------------- */
const ROUTE_TABLE = [
  { pattern: '/', element: '<MiniHome />', note: 'index' },
  { pattern: '/users', element: '<UsersLayout> › <UsersIndex />', note: 'nested index' },
  { pattern: '/users/:userId', element: '<UsersLayout> › <UserDetail />', note: 'dynamic' },
  { pattern: '/products', element: '<MiniProducts />', note: 'search params' },
  { pattern: '/login', element: '<MiniLogin />', note: '' },
  { pattern: '/dashboard', element: '<RequireAuth> › <MiniDashboard />', note: 'protected' },
  { pattern: '*', element: '<MiniNotFound />', note: 'catch-all' },
]

function RouteMatcher({ path }) {
  const index = ROUTE_TABLE.findIndex((r) => r.pattern !== '*' && matchPath({ path: r.pattern, end: true }, path))
  const activeIndex = index === -1 ? ROUTE_TABLE.length - 1 : index
  const match = index === -1 ? null : matchPath({ path: ROUTE_TABLE[index].pattern, end: true }, path)

  return (
    <>
      <ul className="list">
        {ROUTE_TABLE.map((route, i) => (
          <li key={route.pattern} className={cx('list-item', i === activeIndex && 'selected')} style={{ padding: '8px 12px' }}>
            <span className="mono small bold" style={{ width: 128, flex: 'none' }}>
              {route.pattern}
            </span>
            <span className="mono tiny subtle grow truncate">{route.element}</span>
            {i === activeIndex && <Icon name="checkCircle" size={16} className="text-green" />}
          </li>
        ))}
      </ul>
      <div className="stack-sm">
        <span className="label">useParams() inside the matched route</span>
        <pre className="json-view">{JSON.stringify(match?.params ?? {}, null, 2)}</pre>
      </div>
    </>
  )
}

function LocationInspector() {
  const location = useLocation()
  const [searchParams] = useSearchParams()

  return (
    <>
      <pre className="json-view">
        {JSON.stringify(
          {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
            state: location.state,
            key: location.key,
          },
          null,
          2,
        )}
      </pre>
      <div className="stack-sm">
        <span className="label">Object.fromEntries(searchParams)</span>
        <pre className="json-view">{JSON.stringify(Object.fromEntries(searchParams), null, 2)}</pre>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */
export default function ReactRouterExercise() {
  // Params of the PARENT app route "/exercise/:slug/*" → { slug, '*': rest-of-url }
  const params = useParams()
  const base = `/exercise/${params.slug}`
  const relativePath = `/${params['*'] ?? ''}`

  return (
    <DemoGrid>
      <Demo
        step={1}
        wide
        title="A real mini app, routed inside this page"
        description={
          <>
            Layout route with a persistent nav and <code>{'<Outlet />'}</code>, nested <code>/users/:userId</code>,
            URL-driven filters, a protected dashboard with <code>{'<Navigate>'}</code>, and a <code>*</code> 404.
          </>
        }
        badge={<Badge tone="indigo">react-router v7</Badge>}
      >
        <UrlBar base={base} />
        <Routes>
          {/* Pathless layout route: renders MiniLayout around every child. */}
          <Route element={<MiniLayout base={base} />}>
            <Route index element={<MiniHome />} />
            <Route path="users" element={<UsersLayout />}>
              <Route index element={<UsersIndex />} />
              <Route path=":userId" element={<UserDetail />} />
            </Route>
            <Route path="products" element={<MiniProducts />} />
            <Route path="login" element={<MiniLogin />} />
            <Route
              path="dashboard"
              element={
                <RequireAuth>
                  <MiniDashboard />
                </RequireAuth>
              }
            />
            <Route path="*" element={<MiniNotFound />} />
          </Route>
        </Routes>
      </Demo>

      <Demo
        step={2}
        title="Which route matched?"
        description={
          <>
            React Router <strong>ranks</strong> routes by specificity (static {'>'} dynamic {'>'} splat) rather than taking the
            first one in source order.
          </>
        }
        badge={<Badge tone="violet">matchPath()</Badge>}
      >
        <RouteMatcher path={relativePath} />
      </Demo>

      <Demo
        step={3}
        title="useLocation() — live"
        description="The location object updates on every navigation. Visit the dashboard while logged out to see location.state carry the redirect origin."
        badge={<Badge tone="cyan">live</Badge>}
      >
        <LocationInspector />
        <Callout tone="info">
          Filters on the Products page live in the URL, so they survive a refresh and can be shared as a link.
        </Callout>
      </Demo>

      <Notes
        items={[
          <>
            <code>{'<BrowserRouter>'}</code> uses the History API; <code>{'<Routes>'}</code> picks the{' '}
            <strong>best-ranked</strong> <code>{'<Route>'}</code>, not the first one listed.
          </>,
          <>
            <strong>Nested routes</strong> render inside the parent’s <code>{'<Outlet />'}</code>. Layouts stay mounted while
            children swap; <code>index</code> routes fill the parent’s own URL.
          </>,
          <>
            <code>useParams()</code> returns <strong>strings</strong>. When only a param changes the component is reused, not
            remounted — re-fetch in an effect keyed on the param (and abort the old request).
          </>,
          <>
            Put shareable UI state (search, filters, sort, page) in <code>useSearchParams</code>; use{' '}
            <code>{'{ replace: true }'}</code> for keystrokes.
          </>,
          <>
            <code>useNavigate()</code> for programmatic navigation (after submit, <code>navigate(-1)</code>);{' '}
            <code>{'<Navigate>'}</code> for redirects during render.
          </>,
          <>
            Protected routes: a wrapper checks auth and redirects with <code>{'state={{ from: location }}'}</code> so login can
            send the user back.
          </>,
          <>
            <code>NavLink</code> exposes <code>isActive</code> and sets <code>aria-current=&quot;page&quot;</code>; add{' '}
            <code>end</code> for exact matching.
          </>,
          <>
            Links are relative to the <strong>route hierarchy</strong>. Data mode (<code>createBrowserRouter</code> with
            loaders/actions) adds data loading and code-splitting per route.
          </>,
        ]}
      />
    </DemoGrid>
  )
}
