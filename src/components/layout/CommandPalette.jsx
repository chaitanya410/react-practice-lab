import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { useProgress } from '../../context/appContext'
import { categoryById, exercises, fileName } from '../../data/exercises'
import { Icon } from '../ui'

/** Ctrl/⌘ + K quick switcher — rendered through a portal on top of everything. */
export function CommandPalette({ onClose }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef(null)
  const navigate = useNavigate()
  const { isDone } = useProgress()

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return exercises
    return exercises
      .map((ex) => {
        const title = ex.title.toLowerCase()
        let score = 0
        if (title.startsWith(q)) score = 4
        else if (title.includes(q)) score = 3
        else if (ex.tags.some((t) => t.toLowerCase().includes(q))) score = 2
        else if (`${ex.summary} ${categoryById[ex.category].title}`.toLowerCase().includes(q)) score = 1
        return { ex, score }
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.ex)
  }, [query])

  // Lock page scroll while the palette is open.
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  // Keep the highlighted row visible while navigating with the keyboard.
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function go(exercise) {
    if (!exercise) return
    navigate(`/exercise/${exercise.slug}`)
    onClose()
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (event.key === 'Enter') {
      go(results[active])
    } else if (event.key === 'Escape') {
      onClose()
    }
  }

  return createPortal(
    <div className="overlay palette-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette glass glass-edge" role="dialog" aria-modal="true" aria-label="Search exercises">
        <div className="palette-input-row">
          <Icon name="search" size={20} />
          <input
            autoFocus
            className="palette-input"
            placeholder="Jump to a hook, pattern or exercise…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
          />
          <span className="kbd">Esc</span>
        </div>

        <ul className="palette-list" id="palette-results" role="listbox" ref={listRef}>
          {results.length === 0 && <li className="nav-empty">Nothing found for “{query}”.</li>}
          {results.map((ex, i) => {
            const category = categoryById[ex.category]
            return (
              <li
                key={ex.slug}
                role="option"
                aria-selected={i === active}
                className="palette-item"
                data-tone={category.tone}
                onMouseMove={() => setActive(i)}
                onClick={() => go(ex)}
              >
                <span className="nav-group-icon" style={{ width: 32, height: 32, borderRadius: 10 }}>
                  <Icon name={category.icon} size={16} />
                </span>
                <span className="grow">
                  <span className="palette-item-title" style={{ display: 'block' }}>
                    {fileName(ex.file)}
                  </span>
                  <span className="palette-item-sub" style={{ display: 'block' }}>
                    {category.title} · {ex.summary}
                  </span>
                </span>
                {isDone(ex.slug) && <Icon name="checkCircle" size={16} className="text-green" />}
                {i === active && <Icon name="arrowRight" size={16} />}
              </li>
            )
          })}
        </ul>

        <div className="palette-foot">
          <span>
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> navigate
          </span>
          <span>
            <span className="kbd">Enter</span> open
          </span>
          <span>
            <span className="kbd">Esc</span> close
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
