import { useEffect, useMemo } from 'react'
import { exercises } from '../data/exercises'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { ProgressContext, ThemeContext } from './appContext'

function preferredTheme() {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useLocalStorage('rx:theme', preferredTheme)

  // Sync React state → the <html data-theme> attribute that the CSS tokens key off.
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#06060f' : '#eef0fb')
  }, [theme])

  // Memoise the value so consumers only re-render when the theme actually changes.
  const value = useMemo(
    () => ({ theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }),
    [theme, setTheme],
  )

  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function ProgressProvider({ children }) {
  const [completed, setCompleted] = useLocalStorage('rx:completed', [])

  const value = useMemo(() => {
    const done = new Set(completed)
    return {
      count: exercises.filter((ex) => done.has(ex.slug)).length,
      isDone: (slug) => done.has(slug),
      toggle: (slug) => setCompleted((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug])),
      reset: () => setCompleted([]),
    }
  }, [completed, setCompleted])

  return <ProgressContext value={value}>{children}</ProgressContext>
}

export function AppProviders({ children }) {
  return (
    <ThemeProvider>
      <ProgressProvider>{children}</ProgressProvider>
    </ThemeProvider>
  )
}
