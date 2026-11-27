import { Link, useMatch } from 'react-router'
import { useTheme } from '../../context/appContext'
import { categoryById, exerciseBySlug, fileName } from '../../data/exercises'
import { Button, Icon } from '../ui'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

export function Topbar({ onMenu, onSearch }) {
  const match = useMatch('/exercise/:slug/*')
  const exercise = match ? exerciseBySlug[match.params.slug] : null
  const category = exercise ? categoryById[exercise.category] : null
  const { theme, toggleTheme } = useTheme()

  return (
    <header className="topbar glass">
      <Button variant="ghost" iconOnly icon="menu" className="menu-btn" aria-label="Open navigation" onClick={onMenu} />

      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/" className="row-nowrap" style={{ gap: 6 }}>
          <Icon name="home" size={15} />
          Home
        </Link>
        {category && (
          <>
            <Icon name="chevronRight" size={14} />
            <Link to={`/#${category.id}`}>{category.title}</Link>
          </>
        )}
        {exercise && (
          <>
            <Icon name="chevronRight" size={14} />
            <span className="current">{fileName(exercise.file)}</span>
          </>
        )}
      </nav>

      <div className="topbar-actions">
        <button type="button" className="search-trigger" onClick={onSearch} aria-label="Search exercises">
          <Icon name="search" size={16} />
          <span>Search exercises…</span>
          <span className="kbd">{isMac ? '⌘' : 'Ctrl'} K</span>
        </button>
        <Button
          variant="secondary"
          iconOnly
          icon={theme === 'dark' ? 'sun' : 'moon'}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          onClick={toggleTheme}
        />
      </div>
    </header>
  )
}
