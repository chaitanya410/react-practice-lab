import { Suspense, use, useMemo, useState, useTransition } from 'react'
import { getSourcePromise } from '../data/loaders'
import { fileName } from '../data/exercises'
import { highlight } from '../lib/highlight'
import { Button, Icon, Skeleton } from './ui'

/**
 * CodeViewer — shows the real source of the exercise (+ related files) with syntax highlighting.
 * Sources are loaded lazily through Vite `?raw` imports and read with React 19's `use()`.
 */
export function CodeViewer({ files }) {
  const [active, setActive] = useState(files[0])
  const [isPending, startTransition] = useTransition()

  return (
    <div className="code-window rise">
      <div className="code-head">
        <div className="traffic" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <div className="code-tabs" role="tablist" aria-label="Files">
          {files.map((file) => (
            <button
              key={file}
              type="button"
              role="tab"
              className="code-tab"
              aria-selected={file === active}
              title={`src/${file}`}
              // A transition keeps the current file on screen while the next one loads.
              onClick={() => startTransition(() => setActive(file))}
            >
              <Icon name="file" size={13} />
              {fileName(file)}
            </button>
          ))}
        </div>
        {isPending && <span className="spinner" style={{ '--size': '14px' }} />}
        <Suspense fallback={null}>
          <CopyButton path={active} />
        </Suspense>
      </div>
      <Suspense fallback={<CodeSkeleton />}>
        <CodeBody path={active} />
      </Suspense>
    </div>
  )
}

function CodeBody({ path }) {
  const source = use(getSourcePromise(path))
  const lines = useMemo(() => highlight(source ?? `// src/${path} has not been created yet.`), [source, path])

  return (
    <div className="code-scroll">
      <pre className="code">
        <code>
          {lines.map((line, i) => (
            <div className="code-line" key={i}>
              <span className="code-ln">{i + 1}</span>
              <span className="code-lc">
                {line.length === 0
                  ? ' '
                  : line.map((token, j) =>
                      token.type === 'plain' ? (
                        token.value
                      ) : (
                        <span key={j} className={`tk-${token.type}`}>
                          {token.value}
                        </span>
                      ),
                    )}
              </span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  )
}

function CopyButton({ path }) {
  const source = use(getSourcePromise(path))
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(source ?? '')
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard can be blocked — ignore */
    }
  }

  return (
    <Button variant="ghost" size="sm" icon={copied ? 'check' : 'copy'} onClick={copy} disabled={!source}>
      {copied ? 'Copied' : 'Copy'}
    </Button>
  )
}

function CodeSkeleton() {
  return (
    <div className="code-loading">
      {[72, 54, 88, 40, 66, 80, 36].map((w, i) => (
        <Skeleton key={i} width={`${w}%`} height={12} style={{ opacity: 0.6 }} />
      ))}
    </div>
  )
}
