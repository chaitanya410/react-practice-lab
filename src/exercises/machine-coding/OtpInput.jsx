import { useEffect, useRef, useState } from 'react'
import { Badge, Button, Callout, Checklist, Demo, DemoGrid, Notes, Segmented, Stat, Switch } from '../../components/ui'
import { sleep } from '../../lib/fakeApi'
import { cx } from '../../lib/utils'

/* -------------------------------------------------------------------------- */
/* <OtpInput> — the reusable component                                         */
/* -------------------------------------------------------------------------- */
/**
 * Controlled OTP input.
 *  value:      string (empty slots are stored as spaces, e.g. "12 4")
 *  onChange:   (value) => void
 *  onComplete: (code) => void — fires from the event handler once every box is filled
 */
function OtpInput({ length = 6, value, onChange, onComplete, disabled = false, masked = false, invalid = false, autoFocus = false }) {
  const inputsRef = useRef([])
  const digits = Array.from({ length }, (_, i) => (value[i] && value[i] !== ' ' ? value[i] : ''))

  useEffect(() => {
    if (autoFocus) inputsRef.current[0]?.focus()
  }, [autoFocus])

  function focusAt(index) {
    const el = inputsRef.current[Math.max(0, Math.min(length - 1, index))]
    el?.focus()
    el?.select()
  }

  function emit(next) {
    onChange(next.map((d) => d || ' ').join('').trimEnd())
    if (next.every(Boolean)) onComplete?.(next.join(''))
  }

  function fillFrom(index, text) {
    const next = [...digits]
    const chars = text.slice(0, length - index).split('')
    chars.forEach((char, k) => {
      next[index + k] = char
    })
    emit(next)
    focusAt(index + chars.length)
  }

  function handleChange(index, event) {
    const raw = event.target.value.replace(/\D/g, '')
    if (!raw) return // ignore letters & symbols
    // SMS autofill ("one-time-code") drops the whole code into one box.
    if (raw.length > 2) return fillFrom(index, raw)
    const next = [...digits]
    next[index] = raw[raw.length - 1] // the newest character wins
    emit(next)
    if (index < length - 1) focusAt(index + 1)
  }

  function handleKeyDown(index, event) {
    switch (event.key) {
      case 'Backspace': {
        event.preventDefault()
        const next = [...digits]
        if (next[index]) {
          next[index] = ''
        } else if (index > 0) {
          next[index - 1] = ''
          focusAt(index - 1)
        }
        emit(next)
        break
      }
      case 'Delete': {
        event.preventDefault()
        const next = [...digits]
        next[index] = ''
        emit(next)
        break
      }
      case 'ArrowLeft':
        event.preventDefault()
        focusAt(index - 1)
        break
      case 'ArrowRight':
        event.preventDefault()
        focusAt(index + 1)
        break
      case 'Home':
        event.preventDefault()
        focusAt(0)
        break
      case 'End':
        event.preventDefault()
        focusAt(length - 1)
        break
      default:
    }
  }

  function handlePaste(index, event) {
    event.preventDefault()
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '')
    if (pasted) fillFrom(index, pasted)
  }

  return (
    <div className="row-nowrap" role="group" aria-label={`${length}-digit verification code`} style={{ gap: 10, justifyContent: 'center' }}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            inputsRef.current[i] = el
          }}
          className={cx('input', invalid && 'invalid')}
          type={masked ? 'password' : 'text'}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${i + 1} of ${length}`}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={(e) => handlePaste(i, e)}
          onFocus={(e) => e.target.select()}
          style={{
            flex: '1 1 0',
            minWidth: 0,
            maxWidth: 56,
            height: 60,
            padding: 0,
            textAlign: 'center',
            fontSize: 24,
            fontWeight: 700,
            fontFamily: 'var(--font-mono)',
            borderColor: digit && !invalid ? 'color-mix(in srgb, var(--violet) 55%, transparent)' : undefined,
          }}
        />
      ))}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 1. Verification flow                                                        */
/* -------------------------------------------------------------------------- */
const SHAKE = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-9px)' },
  { transform: 'translateX(8px)' },
  { transform: 'translateX(-6px)' },
  { transform: 'translateX(4px)' },
  { transform: 'translateX(0)' },
]

function VerifyFlow() {
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('idle') // idle | verifying | error | success
  const [secondsLeft, setSecondsLeft] = useState(30)
  const [attempts, setAttempts] = useState(0)
  const shakeRef = useRef(null)

  // Resend countdown — one timeout per second, cleaned up on every tick / unmount.
  useEffect(() => {
    if (secondsLeft === 0) return
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [secondsLeft])

  async function verify(value) {
    setStatus('verifying')
    setAttempts((n) => n + 1)
    await sleep(900) // pretend to call POST /verify-otp
    if (value === '123456') {
      setStatus('success')
    } else {
      setStatus('error')
      // Web Animations API: a one-off shake without any extra CSS.
      shakeRef.current?.animate(SHAKE, { duration: 420, easing: 'ease-in-out' })
    }
  }

  function resend() {
    setCode('')
    setStatus('idle')
    setSecondsLeft(30)
  }

  return (
    <Demo
      step={1}
      title="Verify your phone"
      description="Type, paste or autofill the code. It auto-submits when the last box is filled. (Psst — the correct code is 123456.)"
      badge={
        <Badge tone={status === 'success' ? 'green' : status === 'error' ? 'rose' : status === 'verifying' ? 'cyan' : 'slate'}>
          {status}
        </Badge>
      }
    >
      <div ref={shakeRef} className="panel stack" style={{ padding: '22px 16px' }}>
        <OtpInput
          length={6}
          value={code}
          onChange={(next) => {
            setCode(next)
            if (status === 'error') setStatus('idle')
          }}
          onComplete={verify}
          disabled={status === 'verifying' || status === 'success'}
          invalid={status === 'error'}
        />
        <p className="tiny subtle" style={{ textAlign: 'center' }}>
          Sent to +91 98•••••210 ·{' '}
          {secondsLeft > 0 ? (
            <span className="mono">resend in 0:{String(secondsLeft).padStart(2, '0')}</span>
          ) : (
            <button type="button" className="text-violet bold" style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }} onClick={resend}>
              Resend code
            </button>
          )}
        </p>
      </div>

      {status === 'error' && (
        <Callout tone="danger" title="Incorrect code">
          Check the SMS and try again. Attempts: {attempts}
        </Callout>
      )}
      {status === 'success' && (
        <Callout tone="success" title="Phone number verified">
          You can now continue to your account.
        </Callout>
      )}

      <div className="row">
        <Button
          icon="checkCircle"
          loading={status === 'verifying'}
          disabled={code.replace(/\s/g, '').length < 6 || status === 'success'}
          onClick={() => verify(code)}
        >
          Verify
        </Button>
        <Button variant="ghost" icon="refresh" onClick={resend}>
          Start over
        </Button>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Configurable playground                                                  */
/* -------------------------------------------------------------------------- */
function Playground() {
  const [length, setLength] = useState(4)
  const [masked, setMasked] = useState(false)
  const [code, setCode] = useState('')
  const [completed, setCompleted] = useState(null)

  return (
    <Demo
      step={2}
      title="Reusable & configurable"
      description="The component is fully controlled — the parent owns the value, so it can reset, prefill or validate it."
    >
      <div className="row between">
        <Segmented
          ariaLabel="Code length"
          value={String(length)}
          onChange={(v) => {
            setLength(Number(v))
            setCode('')
            setCompleted(null)
          }}
          options={[
            { value: '4', label: '4 digits' },
            { value: '6', label: '6 digits' },
            { value: '8', label: '8 digits' },
          ]}
        />
        <Switch checked={masked} onChange={setMasked} label="Mask" />
      </div>
      <div className="panel" style={{ padding: '20px 12px' }}>
        <OtpInput length={length} value={code} onChange={setCode} onComplete={setCompleted} masked={masked} />
      </div>
      <div className="grid-2">
        <Stat label="value" value={<span className="mono">{JSON.stringify(code)}</span>} />
        <Stat label="onComplete" value={completed ? <span className="mono">{completed}</span> : '—'} tone="green" />
      </div>
      <div className="row">
        <Button variant="secondary" size="sm" onClick={() => setCode('1'.repeat(length))}>
          Prefill
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setCode('')}>
          Clear
        </Button>
      </div>
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Requirements                                                             */
/* -------------------------------------------------------------------------- */
function Requirements() {
  return (
    <Demo step={3} title="What the interviewer checks" description="Edge cases that separate a good OTP input from a great one.">
      <Checklist
        items={[
          'Only digits are accepted; typing into a filled box replaces its digit.',
          'Focus moves forward automatically after each digit.',
          'Backspace clears the current box, or jumps back and clears the previous one.',
          'Arrow keys, Home and End move between boxes.',
          'Pasting “123456” (or SMS autofill) fills all boxes from the cursor.',
          'onComplete fires from the event handler — no effect watching the value.',
          'inputMode="numeric" + autocomplete="one-time-code" for mobile keyboards & autofill.',
          'Each box has an aria-label and the group is labelled for screen readers.',
        ]}
      />
    </Demo>
  )
}

/* -------------------------------------------------------------------------- */
export default function OtpInputExercise() {
  return (
    <DemoGrid>
      <VerifyFlow />
      <Playground />
      <Requirements />
      <Notes
        items={[
          <>
            Keep an <strong>array of refs</strong> (<code>inputsRef.current[i]</code>) filled by ref callbacks to move focus
            imperatively.
          </>,
          <>
            Make it <strong>controlled</strong>: the parent owns the value, which enables reset, prefill and server-side
            validation.
          </>,
          <>
            Handle <code>onKeyDown</code> for Backspace/arrows — <code>onChange</code> never fires for Backspace on an empty
            input.
          </>,
          <>
            Handle <code>onPaste</code> with <code>event.clipboardData.getData(&apos;text&apos;)</code> and{' '}
            <code>preventDefault()</code>.
          </>,
          <>
            Select the content <code>onFocus</code> so typing always replaces the digit instead of appending.
          </>,
          <>
            Trigger submission from the event that completes the code, not from a <code>useEffect</code> watching the
            value — fewer renders, no double submits.
          </>,
          <>
            Use <code>inputMode=&quot;numeric&quot;</code> rather than <code>type=&quot;number&quot;</code> (which allows
            “e”, “+”, scroll-to-change and drops leading zeros).
          </>,
        ]}
      />
    </DemoGrid>
  )
}
