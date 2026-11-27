import { useId } from 'react'

/**
 * Field — label + control + hint/error, wired up for accessibility.
 * Pass a render function to receive the generated id:
 *
 * <Field label="Email" error={errors.email}>
 *   {(id, describedBy) => <input id={id} aria-describedby={describedBy} className="input" />}
 * </Field>
 */
export function Field({ label, hint, error, children }) {
  const id = useId()
  const messageId = `${id}-message`
  const describedBy = error || hint ? messageId : undefined

  return (
    <div className="field">
      {label && (
        <label className="label" htmlFor={id}>
          {label}
        </label>
      )}
      {typeof children === 'function' ? children(id, describedBy) : children}
      {error ? (
        <span id={messageId} className="error-text">
          {error}
        </span>
      ) : (
        hint && (
          <span id={messageId} className="help">
            {hint}
          </span>
        )
      )}
    </div>
  )
}

/** Switch — accessible toggle built on a real checkbox. */
export function Switch({ checked, onChange, label, disabled }) {
  return (
    <label className="switch" style={disabled ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      <span className="switch-track">
        <span className="switch-thumb" />
      </span>
      {label && <span>{label}</span>}
    </label>
  )
}
