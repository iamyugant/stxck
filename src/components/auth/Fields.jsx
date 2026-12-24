import { useId, useState } from 'react'
import Icon from '../Icon.jsx'
import { LIMITS } from '../../lib/validate.js'

export function TextField({ label, error, hint, right, className = '', ...input }) {
  const id = useId()
  return (
    <div className={`af ${error ? 'has-error' : ''} ${className}`}>
      <div className="af__row">
        <label htmlFor={id} className="af__label">
          {label}
        </label>
        {right}
      </div>
      <input
        id={id}
        className="af__input"
        maxLength={input.type === 'email' ? LIMITS.email : LIMITS.name}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        {...input}
      />
      {/* Always rendered, so a message appearing or clearing never resizes the form around it. */}
      <p id={`${id}-msg`} className={error ? 'af__error' : 'af__hint'} role={error ? 'alert' : undefined}>
        {error ? (
          <>
            <Icon name="alert" size={13} /> {error}
          </>
        ) : (
          hint
        )}
      </p>
    </div>
  )
}

const RULES = [
  ['At least 8 characters', (pw) => pw.length >= 8],
  ['Letters and a number or symbol', (pw) => /[a-zA-Z]/.test(pw) && /[^a-zA-Z]/.test(pw)],
]

export function PasswordField({ label = 'Password', error, meter, right, ...input }) {
  const id = useId()
  const [show, setShow] = useState(false)
  return (
    <div className={`af ${meter ? 'af--meter' : ''} ${error ? 'has-error' : ''}`}>
      <div className="af__row">
        <label htmlFor={id} className="af__label">
          {label}
        </label>
        {right}
      </div>
      <div className="af__pw">
        <input
          id={id}
          className="af__input"
          maxLength={LIMITS.password}
          type={show ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-msg`}
          {...input}
        />
        <button type="button" className="af__eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {meter && (
        <ul className="pw-rules">
          {RULES.map(([text, met]) => {
            const ok = met(input.value || '')
            return (
              <li key={text} className={ok ? 'is-met' : ''}>
                <Icon name="check" size={12} /> {text}
                <span className="sr-only">{ok ? ', done' : ', not yet'}</span>
              </li>
            )
          })}
        </ul>
      )}
      <p id={`${id}-msg`} className={error ? 'af__error' : 'af__hint'} role={error ? 'alert' : undefined}>
        {error ? (
          <>
            <Icon name="alert" size={13} /> {error}
          </>
) : null}
      </p>
    </div>
  )
}

function Eye() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}
function EyeOff() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <path d="M9.9 5.2A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.2 3.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
      <path d="M14.1 14.1a3 3 0 1 1-4.2-4.2M2 2l20 20" />
    </svg>
  )
}

export function SubmitButton({ loading, children, ...rest }) {
  return (
    <button type="submit" className="btn btn--primary btn--lg btn--block auth-submit" disabled={loading} aria-busy={loading} {...rest}>
      {loading ? <span className="spinner spinner--dark" aria-hidden="true" /> : children}
    </button>
  )
}
