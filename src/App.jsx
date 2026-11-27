import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router'
import { Background } from './components/layout/Background'
import { CommandPalette } from './components/layout/CommandPalette'
import { Sidebar } from './components/layout/Sidebar'
import { Topbar } from './components/layout/Topbar'
import { cx } from './lib/utils'
import ExercisePage from './pages/ExercisePage'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  // Global shortcut: Ctrl/⌘ + K toggles the command palette.
  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <Background />
      <div className="app">
        <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />
        <div className={cx('scrim', sidebarOpen && 'show')} onClick={() => setSidebarOpen(false)} aria-hidden />

        <main className="main">
          <Topbar onMenu={() => setSidebarOpen(true)} onSearch={() => setPaletteOpen(true)} />
          <div className="content">
            <Routes>
              <Route path="/" element={<Home onSearch={() => setPaletteOpen(true)} />} />
              {/* The trailing /* lets exercises (e.g. ReactRouter.jsx) declare their own nested routes. */}
              <Route path="/exercise/:slug/*" element={<ExercisePage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </main>
      </div>
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </>
  )
}
