/**
 * Exercise registry — the single source of truth for navigation, the home page,
 * the command palette and the source-code viewer.
 *
 * file:    path of the exercise component, relative to /src
 * related: extra files (relative to /src) shown as tabs in the "Source code" view
 */

export const categories = [
  {
    id: 'fundamentals',
    title: 'Fundamentals',
    icon: 'cube',
    tone: 'violet',
    blurb: 'Components, props, JSX, events and forms — the bedrock of every React app.',
  },
  {
    id: 'core-hooks',
    title: 'Core Hooks',
    icon: 'anchor',
    tone: 'cyan',
    blurb: 'State, effects, refs, context and reducers — the hooks you use every day.',
  },
  {
    id: 'performance',
    title: 'Performance',
    icon: 'zap',
    tone: 'amber',
    blurb: 'Memoisation, concurrent rendering and code-splitting.',
  },
  {
    id: 'advanced-hooks',
    title: 'Advanced Hooks',
    icon: 'cpu',
    tone: 'pink',
    blurb: 'Layout effects, imperative handles, external stores and custom hooks.',
  },
  {
    id: 'react-19',
    title: 'React 19',
    icon: 'sparkles',
    tone: 'green',
    blurb: 'Actions, optimistic UI, the use() API, <Activity> and effect events.',
  },
  {
    id: 'patterns',
    title: 'Patterns',
    icon: 'layers',
    tone: 'blue',
    blurb: 'Error boundaries, portals, HOCs, render props and compound components.',
  },
  {
    id: 'routing-data',
    title: 'Routing & Data',
    icon: 'compass',
    tone: 'indigo',
    blurb: 'Client-side routing and production-grade data fetching.',
  },
  {
    id: 'machine-coding',
    title: 'Machine Coding',
    icon: 'terminal',
    tone: 'rose',
    blurb: 'Classic “build it live” interview rounds, solved the idiomatic way.',
  },
]

export const exercises = [
  /* ----------------------------- Fundamentals ----------------------------- */
  {
    slug: 'functional-components',
    title: 'FunctionalComponents',
    category: 'fundamentals',
    file: 'exercises/fundamentals/FunctionalComponents.jsx',
    level: 'Beginner',
    summary: 'Props, destructuring, default values, children, composition and fragments — how React UIs are assembled.',
    tags: ['props', 'children', 'composition', 'fragments', 'pure functions'],
  },
  {
    slug: 'conditional-rendering',
    title: 'ConditionalRendering',
    category: 'fundamentals',
    file: 'exercises/fundamentals/ConditionalRendering.jsx',
    level: 'Beginner',
    summary: 'Ternaries, logical &&, early returns and lookup maps — plus the classic “0 &&” gotcha.',
    tags: ['ternary', '&&', 'early return', 'lookup map'],
  },
  {
    slug: 'lists-and-keys',
    title: 'ListsAndKeys',
    category: 'fundamentals',
    file: 'exercises/fundamentals/ListsAndKeys.jsx',
    level: 'Beginner',
    summary: 'Render collections with map(), and see live why index keys break component state.',
    tags: ['map()', 'key', 'reconciliation', 'filter & sort'],
  },
  {
    slug: 'event-handling',
    title: 'EventHandling',
    category: 'fundamentals',
    file: 'exercises/fundamentals/EventHandling.jsx',
    level: 'Beginner',
    summary: 'Synthetic events, passing arguments, preventDefault, bubbling vs capturing and stopPropagation.',
    tags: ['SyntheticEvent', 'bubbling', 'capture', 'keyboard'],
  },
  {
    slug: 'controlled-vs-uncontrolled',
    title: 'ControlledVsUncontrolled',
    category: 'fundamentals',
    file: 'exercises/fundamentals/ControlledVsUncontrolled.jsx',
    level: 'Intermediate',
    summary: 'Controlled inputs with live validation vs uncontrolled inputs read through refs and FormData.',
    tags: ['forms', 'validation', 'refs', 'FormData'],
  },
  {
    slug: 'lifting-state-up',
    title: 'LiftingStateUp',
    category: 'fundamentals',
    file: 'exercises/fundamentals/LiftingStateUp.jsx',
    level: 'Beginner',
    summary: 'Share state between siblings by moving it to their closest common parent.',
    tags: ['single source of truth', 'callbacks', 'one-way data flow'],
  },

  /* ------------------------------ Core hooks ------------------------------ */
  {
    slug: 'use-state',
    title: 'useState',
    category: 'core-hooks',
    file: 'exercises/core-hooks/useState.jsx',
    level: 'Beginner',
    summary: 'Local state, functional updates, lazy initialisation, immutable objects & arrays, and batching.',
    tags: ['state', 'functional update', 'lazy init', 'immutability', 'batching'],
  },
  {
    slug: 'use-effect',
    title: 'useEffect',
    category: 'core-hooks',
    file: 'exercises/core-hooks/useEffect.jsx',
    level: 'Intermediate',
    summary: 'Synchronise with external systems: dependency arrays, cleanup, fetching with AbortController and StrictMode.',
    tags: ['dependencies', 'cleanup', 'AbortController', 'StrictMode'],
  },
  {
    slug: 'use-ref',
    title: 'useRef',
    category: 'core-hooks',
    file: 'exercises/core-hooks/useRef.jsx',
    level: 'Beginner',
    summary: 'DOM access, mutable values that survive renders without re-rendering, previous values and timers.',
    tags: ['DOM refs', 'mutable box', 'previous value', 'intervals'],
  },
  {
    slug: 'use-context',
    title: 'useContext',
    category: 'core-hooks',
    file: 'exercises/core-hooks/useContext.jsx',
    level: 'Intermediate',
    summary: 'Escape prop drilling: create a context, provide it, consume it — and keep re-renders in check.',
    tags: ['createContext', 'Provider', 'prop drilling', 'custom hook'],
  },
  {
    slug: 'use-reducer',
    title: 'useReducer',
    category: 'core-hooks',
    file: 'exercises/core-hooks/useReducer.jsx',
    level: 'Intermediate',
    summary: 'Predictable state transitions with actions and a pure reducer — a fully featured shopping cart.',
    tags: ['reducer', 'actions', 'dispatch', 'derived state'],
  },

  /* ----------------------------- Performance ------------------------------ */
  {
    slug: 'use-memo',
    title: 'useMemo',
    category: 'performance',
    file: 'exercises/performance/useMemo.jsx',
    level: 'Intermediate',
    summary: 'Cache expensive calculations and keep object references stable between renders.',
    tags: ['memoisation', 'referential equality', 'expensive work'],
  },
  {
    slug: 'use-callback',
    title: 'useCallback',
    category: 'performance',
    file: 'exercises/performance/useCallback.jsx',
    level: 'Intermediate',
    summary: 'Stable function identities so memoised children can skip re-rendering.',
    tags: ['function identity', 'React.memo', 'dependencies'],
  },
  {
    slug: 'react-memo',
    title: 'ReactMemo',
    category: 'performance',
    file: 'exercises/performance/ReactMemo.jsx',
    level: 'Intermediate',
    summary: 'React.memo, shallow prop comparison, custom comparators — and when memoisation is wasted effort.',
    tags: ['React.memo', 'shallow compare', 'arePropsEqual'],
  },
  {
    slug: 'use-transition',
    title: 'useTransition',
    category: 'performance',
    file: 'exercises/performance/useTransition.jsx',
    level: 'Advanced',
    summary: 'Mark updates as non-urgent so typing and clicking stay responsive while heavy UI renders.',
    tags: ['concurrent', 'startTransition', 'isPending'],
  },
  {
    slug: 'use-deferred-value',
    title: 'useDeferredValue',
    category: 'performance',
    file: 'exercises/performance/useDeferredValue.jsx',
    level: 'Advanced',
    summary: 'Let a value “lag behind” to keep inputs snappy, with stale-while-rendering feedback.',
    tags: ['concurrent', 'deferred', 'stale UI'],
  },
  {
    slug: 'lazy-and-suspense',
    title: 'LazyAndSuspense',
    category: 'performance',
    file: 'exercises/performance/LazyAndSuspense.jsx',
    level: 'Intermediate',
    summary: 'Code-split components with React.lazy and show loading fallbacks with Suspense boundaries.',
    tags: ['React.lazy', 'Suspense', 'code splitting', 'dynamic import'],
    related: ['exercises/performance/lazy/SalesChart.jsx', 'exercises/performance/lazy/PhotoGallery.jsx'],
  },

  /* ---------------------------- Advanced hooks ---------------------------- */
  {
    slug: 'use-layout-effect',
    title: 'useLayoutEffect',
    category: 'advanced-hooks',
    file: 'exercises/advanced-hooks/useLayoutEffect.jsx',
    level: 'Advanced',
    summary: 'Measure the DOM and reposition elements before the browser paints — no flicker.',
    tags: ['layout', 'measure', 'before paint', 'tooltip'],
  },
  {
    slug: 'use-imperative-handle',
    title: 'useImperativeHandle',
    category: 'advanced-hooks',
    file: 'exercises/advanced-hooks/useImperativeHandle.jsx',
    level: 'Advanced',
    summary: 'Expose a small, custom imperative API from a child component through a ref.',
    tags: ['ref as prop', 'forwardRef', 'imperative API'],
  },
  {
    slug: 'use-id',
    title: 'useId',
    category: 'advanced-hooks',
    file: 'exercises/advanced-hooks/useId.jsx',
    level: 'Beginner',
    summary: 'Generate stable, unique ids for accessibility attributes — safe for server rendering.',
    tags: ['accessibility', 'aria', 'SSR', 'hydration'],
  },
  {
    slug: 'use-sync-external-store',
    title: 'useSyncExternalStore',
    category: 'advanced-hooks',
    file: 'exercises/advanced-hooks/useSyncExternalStore.jsx',
    level: 'Advanced',
    summary: 'Subscribe to external stores — browser APIs or a hand-rolled global store — without tearing.',
    tags: ['subscribe', 'getSnapshot', 'global store', 'tearing'],
  },
  {
    slug: 'custom-hooks',
    title: 'CustomHooks',
    category: 'advanced-hooks',
    file: 'exercises/advanced-hooks/CustomHooks.jsx',
    level: 'Intermediate',
    summary: 'Extract reusable logic: useToggle, useDebounce, useLocalStorage, useFetch, useOnClickOutside, useMediaQuery.',
    tags: ['reusability', 'composition', 'useDebugValue'],
    related: [
      'hooks/useToggle.js',
      'hooks/useDebounce.js',
      'hooks/useLocalStorage.js',
      'hooks/useFetch.js',
      'hooks/useOnClickOutside.js',
      'hooks/useMediaQuery.js',
    ],
  },

  /* ------------------------------- React 19 -------------------------------- */
  {
    slug: 'use',
    title: 'use',
    category: 'react-19',
    file: 'exercises/react-19/use.jsx',
    level: 'Advanced',
    summary: 'Read promises and context directly during render — integrated with Suspense and error boundaries.',
    tags: ['use(promise)', 'use(context)', 'Suspense', 'conditional'],
  },
  {
    slug: 'use-action-state',
    title: 'useActionState',
    category: 'react-19',
    file: 'exercises/react-19/useActionState.jsx',
    level: 'Intermediate',
    summary: 'Form actions with built-in pending state, returned errors and progressive enhancement.',
    tags: ['actions', 'forms', 'isPending', 'server errors'],
  },
  {
    slug: 'use-optimistic',
    title: 'useOptimistic',
    category: 'react-19',
    file: 'exercises/react-19/useOptimistic.jsx',
    level: 'Intermediate',
    summary: 'Show the expected result instantly and roll back automatically when the request fails.',
    tags: ['optimistic UI', 'rollback', 'actions'],
  },
  {
    slug: 'use-form-status',
    title: 'useFormStatus',
    category: 'react-19',
    file: 'exercises/react-19/useFormStatus.jsx',
    level: 'Intermediate',
    summary: 'Read the parent form’s pending status from any nested component — perfect submit buttons.',
    tags: ['react-dom', 'forms', 'pending', 'design systems'],
  },
  {
    slug: 'use-effect-event',
    title: 'useEffectEvent',
    category: 'react-19',
    file: 'exercises/react-19/useEffectEvent.jsx',
    level: 'Advanced',
    summary: 'Read the latest props and state inside effects without re-subscribing — non-reactive effect logic.',
    tags: ['effects', 'stale closures', 'dependencies'],
  },
  {
    slug: 'activity',
    title: 'Activity',
    category: 'react-19',
    file: 'exercises/react-19/Activity.jsx',
    level: 'Advanced',
    summary: 'Hide UI while preserving its state with <Activity mode="hidden"> — keep-alive tabs and pre-rendering.',
    tags: ['<Activity>', 'keep-alive', 'pre-render', 'effects'],
  },

  /* ------------------------------- Patterns -------------------------------- */
  {
    slug: 'error-boundary',
    title: 'ErrorBoundary',
    category: 'patterns',
    file: 'exercises/patterns/ErrorBoundary.jsx',
    level: 'Intermediate',
    summary: 'Catch render errors with a class boundary, show fallbacks and recover with reset keys.',
    tags: ['getDerivedStateFromError', 'componentDidCatch', 'fallback UI'],
  },
  {
    slug: 'portals',
    title: 'Portals',
    category: 'patterns',
    file: 'exercises/patterns/Portals.jsx',
    level: 'Intermediate',
    summary: 'Render modals, toasts and tooltips outside the parent DOM tree with createPortal.',
    tags: ['createPortal', 'modal', 'event bubbling', 'z-index'],
  },
  {
    slug: 'higher-order-component',
    title: 'HigherOrderComponent',
    category: 'patterns',
    file: 'exercises/patterns/HigherOrderComponent.jsx',
    level: 'Intermediate',
    summary: 'Wrap components to inject behaviour: withLoading, withAuth and withLogger.',
    tags: ['HOC', 'composition', 'cross-cutting concerns'],
  },
  {
    slug: 'render-props',
    title: 'RenderProps',
    category: 'patterns',
    file: 'exercises/patterns/RenderProps.jsx',
    level: 'Intermediate',
    summary: 'Share behaviour by passing a function that decides what to render.',
    tags: ['render prop', 'children as function', 'inversion of control'],
  },
  {
    slug: 'compound-components',
    title: 'CompoundComponents',
    category: 'patterns',
    file: 'exercises/patterns/CompoundComponents.jsx',
    level: 'Advanced',
    summary: 'Build flexible APIs like <Tabs> and <Accordion> whose parts share implicit state through context.',
    tags: ['context', 'flexible API', 'Tabs', 'Accordion'],
  },

  /* ---------------------------- Routing & data ----------------------------- */
  {
    slug: 'react-router',
    title: 'ReactRouter',
    category: 'routing-data',
    file: 'exercises/routing-data/ReactRouter.jsx',
    level: 'Intermediate',
    summary: 'Nested routes, dynamic params, search params, NavLink, programmatic navigation and 404s.',
    tags: ['Routes', 'useParams', 'useSearchParams', 'useNavigate', 'Outlet'],
  },
  {
    slug: 'data-fetching',
    title: 'DataFetching',
    category: 'routing-data',
    file: 'exercises/routing-data/DataFetching.jsx',
    level: 'Intermediate',
    summary: 'Loading / error / empty states, race conditions, AbortController, retries and a tiny cache.',
    tags: ['fetch', 'race conditions', 'retry', 'cache'],
  },

  /* ---------------------------- Machine coding ----------------------------- */
  {
    slug: 'infinite-scroll',
    title: 'InfiniteScroll',
    category: 'machine-coding',
    file: 'exercises/machine-coding/InfiniteScroll.jsx',
    level: 'Intermediate',
    summary: 'Load more data as the user scrolls, using an IntersectionObserver sentinel.',
    tags: ['IntersectionObserver', 'pagination', 'refs'],
  },
  {
    slug: 'otp-input',
    title: 'OtpInput',
    category: 'machine-coding',
    file: 'exercises/machine-coding/OtpInput.jsx',
    level: 'Intermediate',
    summary: 'A 6-digit OTP field with auto-advance, backspace navigation, arrow keys and paste support.',
    tags: ['refs array', 'focus management', 'keyboard', 'paste'],
  },
  {
    slug: 'pagination',
    title: 'Pagination',
    category: 'machine-coding',
    file: 'exercises/machine-coding/Pagination.jsx',
    level: 'Intermediate',
    summary: 'Server-side pagination with page numbers, ellipsis, page-size selector and loading states.',
    tags: ['pagination', 'ellipsis', 'derived state'],
  },
  {
    slug: 'star-rating',
    title: 'StarRating',
    category: 'machine-coding',
    file: 'exercises/machine-coding/StarRating.jsx',
    level: 'Beginner',
    summary: 'A reusable, accessible star rating with hover preview, keyboard support and read-only mode.',
    tags: ['reusable component', 'hover state', 'a11y'],
  },
]

/* -------------------------------- helpers --------------------------------- */

export const exerciseBySlug = Object.fromEntries(exercises.map((ex) => [ex.slug, ex]))
export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c]))

export function exercisesIn(categoryId) {
  return exercises.filter((ex) => ex.category === categoryId)
}

export function neighbours(slug) {
  const index = exercises.findIndex((ex) => ex.slug === slug)
  return {
    prev: index > 0 ? exercises[index - 1] : null,
    next: index >= 0 && index < exercises.length - 1 ? exercises[index + 1] : null,
  }
}

export function fileName(path) {
  return path.split('/').pop()
}

export const LEVEL_TONES = { Beginner: 'green', Intermediate: 'amber', Advanced: 'rose' }
