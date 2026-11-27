import { Activity, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { AppErrorBoundary } from '../components/AppErrorBoundary'
import { CodeViewer } from '../components/CodeViewer'
import { Badge, Button, Empty, Icon, Segmented, Skeleton } from '../components/ui'
import { useProgress } from '../context/appContext'
import { LEVEL_TONES, categoryById, exerciseBySlug, fileName, neighbours } from '../data/exercises'
import { getExerciseComponent } from '../data/loaders'
import { trackSpotlight } from '../lib/utils'
import NotFound from './NotFound'

const TABS = [
  { value: 'playground', label: 'Playground', icon: 'play' },
  { value: 'source', label: 'Source code', icon: 'code' },
]

export default function ExercisePage() {
  const { slug } = useParams()
  const exercise = exerciseBySlug[slug]
  if (!exercise) return <NotFound />
  // `key` resets all local state (active tab, etc.) when moving between exercises.
  return <ExerciseView key={exercise.slug} exercise={exercise} />
}

function ExerciseView({ exercise }) {
  const [tab, setTab] = useState('playground')
  const { isDone, toggle } = useProgress()
  const category = categoryById[exercise.category]
  const Exercise = getExerciseComponent(exercise.file)
  const { prev, next } = neighbours(exercise.slug)
  const done = isDone(exercise.slug)
  const files = [exercise.file, ...(exercise.related ?? [])]

  useEffect(() => {
    window.scrollTo({ top: 0 })
    document.title = `${exercise.title} · React Exercise`
  }, [exercise])

  return (
    <article data-tone={category.tone}>
      <header className="ex-hero glass glass-edge rise">
        <div className="ex-meta">
          <Link to={`/#${category.id}`} className="badge" data-tone={category.tone}>
            <Icon name={category.icon} size={13} strokeWidth={2.2} />
            {category.title}
          </Link>
          <Badge tone={LEVEL_TONES[exercise.level]}>{exercise.level}</Badge>
          <span className="file-chip" title="File location">
            <Icon name="file" size={13} />
            src/{exercise.file}
          </span>
        </div>

        <h1 className="ex-title">{exercise.title}</h1>
        <p className="ex-summary">{exercise.summary}</p>

        <div className="ex-tags">
          {exercise.tags.map((tag) => (
            <span key={tag} className="tag">
              #{tag}
            </span>
          ))}
        </div>

        <div className="ex-toolbar">
          <Segmented options={TABS} value={tab} onChange={setTab} ariaLabel="Exercise view" />
          <Button variant={done ? 'success' : 'secondary'} icon={done ? 'checkCircle' : 'check'} onClick={() => toggle(exercise.slug)}>
            {done ? 'Completed' : 'Mark as complete'}
          </Button>
        </div>
      </header>

      <div className="ex-body">
        {/* <Activity> keeps the playground's state alive while you peek at the source code. */}
        <Activity mode={tab === 'playground' ? 'visible' : 'hidden'}>
          <AppErrorBoundary>
            <Suspense fallback={<PlaygroundSkeleton />}>
              {Exercise ? (
                // The lazy component is created once and cached in data/loaders.js, so its identity is stable.
                // oxlint-disable-next-line react/static-components
                <Exercise />
              ) : (
                <Empty icon="code">
                  <code>src/{exercise.file}</code> has not been created yet.
                </Empty>
              )}
            </Suspense>
          </AppErrorBoundary>
        </Activity>
        {tab === 'source' && <CodeViewer files={files} />}
      </div>

      <nav className="pager" aria-label="Exercise navigation">
        {prev ? (
          <Link to={`/exercise/${prev.slug}`} className="glass glass-edge spotlight" onPointerMove={trackSpotlight}>
            <span className="pager-label">
              <Icon name="arrowLeft" size={14} /> Previous
            </span>
            <span className="pager-title">{fileName(prev.file)}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={`/exercise/${next.slug}`} className="glass glass-edge spotlight next" onPointerMove={trackSpotlight}>
            <span className="pager-label">
              Next <Icon name="arrowRight" size={14} />
            </span>
            <span className="pager-title">{fileName(next.file)}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  )
}

function PlaygroundSkeleton() {
  return (
    <div className="page-loading">
      {[0, 1].map((i) => (
        <div key={i} className="glass" style={{ padding: 22, display: 'grid', gap: 14 }}>
          <Skeleton width="45%" height={18} />
          <Skeleton width="80%" height={12} />
          <Skeleton height={120} radius={14} />
        </div>
      ))}
    </div>
  )
}
