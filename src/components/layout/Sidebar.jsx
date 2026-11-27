import { useState } from 'react'
import { NavLink } from 'react-router'
import { useProgress, useTheme } from '../../context/appContext'
import { categories, exercises, exercisesIn, fileName } from '../../data/exercises'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import { cx } from '../../lib/utils'
import { Button, Icon } from '../ui'

export function Sidebar({ open, onNavigate }) {
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useLocalStorage('rx:collapsed', {})
  const { count, isDone } = useProgress()
  const { theme, toggleTheme } = useTheme()

  const q = query.trim().toLowerCase()
  const groups = categories
    .map((cat) => ({
      ...cat,
      items: exercisesIn(cat.id).filter(
        (ex) => !q || ex.title.toLowerCase().includes(q) || ex.tags.some((tag) => tag.toLowerCase().includes(q)),
      ),
    }))
    .filter((group) => group.items.length > 0)

  const percent = Math.round((count / exercises.length) * 100)

  return (
    <aside className={cx('sidebar', open && 'open')} aria-label="Exercises">
      <div className="sidebar-inner glass glass-edge">
        <NavLink to="/" className="brand" onClick={onNavigate}>
          <span className="brand-logo">
            <AtomIcon />
          </span>
          <span>
            <span className="brand-title">React Exercise</span>
            <span className="brand-sub" style={{ display: 'block' }}>
              react@19 · vite
            </span>
          </span>
        </NavLink>

        <div className="sidebar-search">
          <Icon name="search" size={16} />
          <input
            className="input"
            type="search"
            placeholder="Filter exercises…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter exercises"
          />
        </div>

        <div className="progress-card">
          <div className="progress-head">
            <span>Progress</span>
            <strong>
              {count}/{exercises.length}
            </strong>
          </div>
          <div className="progress-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <div className="progress-fill" style={{ width: `${percent}%` }} />
          </div>
        </div>

        <nav className="nav">
          {groups.length === 0 && <p className="nav-empty">No exercise matches “{query}”.</p>}
          {groups.map((group) => {
            const isOpen = q !== '' || !collapsed[group.id]
            return (
              <div className="nav-group" key={group.id} data-tone={group.tone}>
                <button
                  className="nav-group-btn"
                  aria-expanded={isOpen}
                  onClick={() => setCollapsed((prev) => ({ ...prev, [group.id]: !prev[group.id] }))}
                >
                  <span className="nav-group-icon">
                    <Icon name={group.icon} size={13} strokeWidth={2.2} />
                  </span>
                  {group.title}
                  <span className="count">{group.items.length}</span>
                  <Icon name="chevronDown" size={14} className="chev" />
                </button>
                {isOpen && (
                  <ul className="nav-list">
                    {group.items.map((ex) => (
                      <li key={ex.slug}>
                        <NavLink
                          to={`/exercise/${ex.slug}`}
                          className={({ isActive }) => cx('nav-link', isActive && 'active')}
                          onClick={onNavigate}
                        >
                          <span className="dot" />
                          <span className="truncate">{fileName(ex.file)}</span>
                          {isDone(ex.slug) && <Icon name="check" size={14} strokeWidth={2.6} className="done" />}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </nav>

        <div className="sidebar-foot">
          <span>{exercises.length} exercises</span>
          <Button variant="ghost" size="sm" icon={theme === 'dark' ? 'sun' : 'moon'} onClick={toggleTheme}>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </Button>
        </div>
      </div>
    </aside>
  )
}

function AtomIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <ellipse cx="12" cy="12" rx="10" ry="4" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </svg>
  )
}
