# ⚛️ React Exercise

A hands-on **React 19 + Vite** playground that covers every hook, component pattern and
machine-coding round a React developer with ~2–3 years of experience is expected to know.

Every exercise is a single file named after the concept it teaches (`useRef.jsx`, `useMemo.jsx`,
`ErrorBoundary.jsx` …). Each one contains several **live, interactive demos**, and ends with a
**“Key takeaways” cheat-sheet** for interview revision. The real source code of each exercise
can be viewed inside the app, next to the demo.

## ✨ Highlights

- **39 exercises** across 8 topics — fundamentals, core hooks, performance, advanced hooks,
  React 19, patterns, routing & data fetching, machine coding.
- **Glassmorphism UI**: animated aurora background, frosted-glass cards, gradient hairlines,
  cursor spotlight, dark & light themes.
- **Built-in source viewer** with syntax highlighting (Vite `?raw` imports + React 19 `use()`).
- **Command palette** (`Ctrl/⌘ + K`) to jump to any exercise.
- **Progress tracking** saved in `localStorage`.
- **Works offline**: a fake API (`src/lib/fakeApi.js`) gives realistic latency, failures and
  `AbortController` support — no backend or internet needed.
- Every exercise is **code-split** — opening one never downloads the others.

## 🚀 Getting started

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build → dist/
npm run preview   # serve the production build
npm run lint      # oxlint
```

Requires Node.js `^20.19.0` or `>=22.12.0` (Vite 8).

## 📚 Exercises

| Topic | File | What you practise |
| --- | --- | --- |
| Fundamentals | `FunctionalComponents.jsx` | props, children, composition, fragments, pure components |
| | `ConditionalRendering.jsx` | ternary, `&&`, early return, lookup maps, the `0 &&` gotcha |
| | `ListsAndKeys.jsx` | `map()`, keys, why index keys break state |
| | `EventHandling.jsx` | synthetic events, bubbling vs capture, `stopPropagation` |
| | `ControlledVsUncontrolled.jsx` | controlled forms + validation, refs, `FormData` |
| | `LiftingStateUp.jsx` | shared state, single source of truth |
| Core Hooks | `useState.jsx` | updater functions, batching, immutability, lazy init |
| | `useEffect.jsx` | dependencies, cleanup, `AbortController`, StrictMode |
| | `useRef.jsx` | DOM refs, mutable values, timers, previous value |
| | `useContext.jsx` | prop drilling vs context, providers, re-renders |
| | `useReducer.jsx` | shopping cart with a pure reducer |
| Performance | `useMemo.jsx` | caching expensive work, referential equality |
| | `useCallback.jsx` | stable callbacks for memoised children |
| | `ReactMemo.jsx` | `React.memo`, shallow compare, custom comparator |
| | `useTransition.jsx` | non-urgent updates, `isPending` |
| | `useDeferredValue.jsx` | deferred rendering vs debouncing |
| | `LazyAndSuspense.jsx` | `React.lazy`, Suspense boundaries, preloading |
| Advanced Hooks | `useLayoutEffect.jsx` | measuring before paint, flicker-free tooltips |
| | `useImperativeHandle.jsx` | custom imperative APIs through refs |
| | `useId.jsx` | accessible, SSR-safe ids |
| | `useSyncExternalStore.jsx` | browser APIs & global stores without tearing |
| | `CustomHooks.jsx` | `useToggle`, `useDebounce`, `useLocalStorage`, `useFetch`, `useOnClickOutside`, `useMediaQuery` |
| React 19 | `use.jsx` | reading promises & context in render |
| | `useActionState.jsx` | form actions, pending & error state |
| | `useOptimistic.jsx` | optimistic UI with automatic rollback |
| | `useFormStatus.jsx` | submit buttons that know their form’s status |
| | `useEffectEvent.jsx` | non-reactive logic inside effects |
| | `Activity.jsx` | `<Activity>` keep-alive & pre-rendering |
| Patterns | `ErrorBoundary.jsx` | fallbacks, reset keys, async errors |
| | `Portals.jsx` | modals, toasts, tooltips with `createPortal` |
| | `HigherOrderComponent.jsx` | `withLoading`, `withAuth`, `withLogger` |
| | `RenderProps.jsx` | render props & children-as-function |
| | `CompoundComponents.jsx` | `<Tabs>`, `<Accordion>` with shared context |
| Routing & Data | `ReactRouter.jsx` | nested routes, params, search params, navigation |
| | `DataFetching.jsx` | race conditions, retries, caching, polling |
| Machine Coding | `InfiniteScroll.jsx` | IntersectionObserver sentinel, in-flight guard |
| | `OtpInput.jsx` | refs array, focus management, paste & autofill |
| | `Pagination.jsx` | page-range algorithm, server & client pagination |
| | `StarRating.jsx` | accessible, reusable rating component |

## 🗂️ Project structure

```
src/
├── exercises/              ← one file per exercise, grouped by topic
│   ├── fundamentals/
│   ├── core-hooks/
│   ├── performance/
│   ├── advanced-hooks/
│   ├── react-19/
│   ├── patterns/
│   ├── routing-data/
│   └── machine-coding/
├── hooks/                  ← reusable custom hooks (also shown in CustomHooks.jsx)
├── components/
│   ├── ui/                 ← glass UI kit: Demo, Button, Badge, LogPanel, Field …
│   ├── layout/             ← Sidebar, Topbar, CommandPalette, Background
│   └── CodeViewer.jsx      ← syntax-highlighted source viewer
├── context/                ← theme + progress providers
├── data/
│   ├── exercises.js        ← exercise registry (navigation, cards, palette)
│   └── loaders.js          ← lazy component + raw-source loaders (import.meta.glob)
├── lib/                    ← fakeApi, highlighter, utilities
├── pages/                  ← Home, ExercisePage, NotFound
└── index.css               ← glassmorphism design system (tokens, components, themes)
```

## ➕ Adding a new exercise

1. Create `src/exercises/<topic>/MyTopic.jsx` with a default-exported component:

   ```jsx
   import { Demo, DemoGrid, Notes } from '../../components/ui'

   export default function MyTopicExercise() {
     return (
       <DemoGrid>
         <Demo step={1} title="First demo" description="What this shows">
           {/* interactive demo */}
         </Demo>
         <Notes items={['Takeaway one', 'Takeaway two']} />
       </DemoGrid>
     )
   }
   ```

2. Register it in `src/data/exercises.js` (`slug`, `title`, `category`, `file`, `level`, `summary`, `tags`).

That’s it — routing, the sidebar, the home page, the command palette and the source viewer pick it up automatically.

## 📦 Earlier exercises

The first standalone exercises of this repository are kept as archives at the repository root:

- `counter.zip` — counter app
- `UseRef.zip` — useRef exercise

## 📝 Note on `<StrictMode>`

`StrictMode` is intentionally **not** wrapped around the whole app. In development it
double-invokes renders and effects, which would double every render counter and effect log in
the demos. The `useEffect` exercise wraps one demo in `<StrictMode>` on purpose to show that behaviour.
