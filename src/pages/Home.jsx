import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { Badge, Icon } from '../components/ui'
import { useProgress } from '../context/appContext'
import { LEVEL_TONES, categories, exercises, exercisesIn, fileName } from '../data/exercises'
import { trackSpotlight } from '../lib/utils'

const HOOK_COUNT = exercises.filter((ex) => /^use/.test(ex.title)).length

export default function Home({ onSearch }) {
  const { count, isDone } = useProgress()
  const location = useLocation()
  const total = exercises.length
  const percent = Math.round((count / total) * 100)
  const nextUp = exercises.find((ex) => !isDone(ex.slug)) ?? exercises[0]

  useEffect(() => {
    document.title = 'React Exercise · Hooks & Patterns Playground'
  }, [])

  // Support /#category links (e.g. from the breadcrumb) — scroll to that section.
  useEffect(() => {
    if (!location.hash) return
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [location.hash])

  return (
    <>
      <section className="hero glass glass-edge rise">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <span className="hero-eyebrow">
            <span className="pulse-dot" />
            React 19 · Vite · {total} hands-on exercises
          </span>
          <h1 className="hero-title">
            Master React,
            <br />
            <span className="gradient-text">one hook at a time.</span>
          </h1>
          <p className="hero-sub">
            Every hook, component pattern and interview essential a 2–3 year React developer is expected to know — each
            with live, interactive demos and its source code one click away.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" to={`/exercise/${nextUp.slug}`}>
              {count === 0 ? 'Start with useState' : count === total ? 'Revise from the start' : `Continue · ${nextUp.title}`}
              <Icon name="arrowRight" size={18} />
            </Link>
            <button type="button" className="btn btn-secondary btn-lg" onClick={onSearch}>
              <Icon name="search" size={18} />
              Search
              <span className="kbd">Ctrl K</span>
            </button>
          </div>
        </div>

        <div className="hero-stats">
          <div className="hero-stat">
            <div className="hero-stat-value gradient-text">{total}</div>
            <div className="hero-stat-label">Exercises</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">{HOOK_COUNT}</div>
            <div className="hero-stat-label">Hooks covered</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">{categories.length}</div>
            <div className="hero-stat-label">Topics</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">0</div>
            <div className="hero-stat-label">Backend needed</div>
          </div>
          <div className="hero-stat hero-ring">
            <div className="ring" style={{ '--value': percent }}>
              {percent}%
            </div>
            <div>
              <div className="bold">Your progress</div>
              <div className="small subtle">
                {count} of {total} exercises marked complete
              </div>
            </div>
          </div>
        </div>
      </section>

      {categories.map((category) => {
        const items = exercisesIn(category.id)
        return (
          <section className="section" key={category.id} id={category.id} data-tone={category.tone}>
            <header className="section-head">
              <span className="section-icon">
                <Icon name={category.icon} size={20} />
              </span>
              <div>
                <h2 className="section-title">{category.title}</h2>
                <p className="section-sub">{category.blurb}</p>
              </div>
              <span className="section-count badge" data-tone={category.tone}>
                {items.filter((ex) => isDone(ex.slug)).length}/{items.length}
              </span>
            </header>

            <div className="card-grid">
              {items.map((ex, i) => (
                <Link
                  key={ex.slug}
                  to={`/exercise/${ex.slug}`}
                  className="ex-card glass glass-edge spotlight rise"
                  style={{ animationDelay: `${i * 40}ms` }}
                  onPointerMove={trackSpotlight}
                >
                  <div className="ex-card-top">
                    <span className="ex-card-file">
                      <Icon name="file" size={13} />
                      {fileName(ex.file)}
                    </span>
                    {isDone(ex.slug) ? (
                      <span className="done-mark" title="Completed">
                        <Icon name="check" size={14} strokeWidth={3} />
                      </span>
                    ) : (
                      <Badge tone={LEVEL_TONES[ex.level]}>{ex.level}</Badge>
                    )}
                  </div>
                  <h3 className="ex-card-title">{ex.title}</h3>
                  <p className="ex-card-summary">{ex.summary}</p>
                  <div className="ex-card-foot">
                    <span className="truncate">#{ex.tags.slice(0, 2).join('  #')}</span>
                    <span className="ex-card-go">
                      Open <Icon name="arrowRight" size={14} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )
      })}
    </>
  )
}
