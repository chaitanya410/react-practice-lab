import { createContext, useContext } from 'react'

/*
 * App-level contexts. The context objects and their consumer hooks live in a plain .js
 * file, and the Provider components live in AppProviders.jsx — this keeps React Fast
 * Refresh happy (a .jsx module should only export components).
 */

export const ThemeContext = createContext(null)
export const ProgressContext = createContext(null)

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}

export function useProgress() {
  const ctx = useContext(ProgressContext)
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>')
  return ctx
}
