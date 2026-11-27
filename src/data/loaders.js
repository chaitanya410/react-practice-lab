import { lazy } from 'react'

/**
 * Vite's import.meta.glob turns every exercise file into its own lazily-loaded chunk,
 * so visiting one exercise never downloads the code of the other 38.
 */
const components = import.meta.glob('../exercises/**/*.jsx')

// `?raw` imports the file contents as a plain string — that powers the "Source code" tab.
const sources = import.meta.glob(['../exercises/**/*.jsx', '../hooks/*.js', '../lib/*.js'], {
  query: '?raw',
  import: 'default',
})

const componentCache = new Map()

/** Returns a stable React.lazy component for an exercise file (or null if it doesn't exist). */
export function getExerciseComponent(file) {
  if (!componentCache.has(file)) {
    const loader = components[`../${file}`]
    componentCache.set(file, loader ? lazy(loader) : null)
  }
  return componentCache.get(file)
}

const sourceCache = new Map()

/**
 * Returns a cached promise of a file's source code.
 * Caching matters: `use(promise)` needs the *same* promise on every render.
 */
export function getSourcePromise(path) {
  if (!sourceCache.has(path)) {
    const loader = sources[`../${path}`]
    sourceCache.set(path, loader ? loader() : Promise.resolve(null))
  }
  return sourceCache.get(path)
}
