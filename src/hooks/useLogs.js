import { useCallback, useRef, useState } from 'react'

/**
 * useLogs — tiny in-memory console used by the demos to visualise
 * lifecycles (effects running, cleanups, renders, network calls …).
 *
 * @example
 * const { logs, log, clear } = useLogs()
 * log('effect ran', 'green')
 * <LogPanel logs={logs} onClear={clear} />
 */
export function useLogs(limit = 60) {
  const [logs, setLogs] = useState([])
  const idRef = useRef(0)

  const log = useCallback(
    (message, tone = 'violet') => {
      idRef.current += 1
      const entry = { id: idRef.current, message, tone, time: timestamp() }
      setLogs((prev) => [...prev, entry].slice(-limit))
    },
    [limit],
  )

  const clear = useCallback(() => setLogs([]), [])

  return { logs, log, clear }
}

function timestamp() {
  const d = new Date()
  const pad = (n, size = 2) => String(n).padStart(size, '0')
  return `${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`
}
