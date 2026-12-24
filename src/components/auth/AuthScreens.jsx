import { useState } from 'react'
import Icon from '../Icon.jsx'
import { BrandMark, ProductPreview } from '../landing/Brand.jsx'
import { useTape } from '../../lib/tape.js'
import { Notice } from '../States.jsx'
import { PasswordField, SubmitButton, TextField } from './Fields.jsx'
import { useAuth } from '../../lib/auth.jsx'
import { Link, navigate, useQuery } from '../../lib/router.js'
import { LIMITS } from '../../lib/validate.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Mirrors the server's rule: at least 8 characters, letters plus a number or symbol.
function passwordError(pw) {
  if (pw.length < 8) return 'Use at least 8 characters'
  if (pw.length > LIMITS.password) return 'That password is too long'
  if (!/^(?=.*[a-zA-Z])(?=.*[^a-zA-Z]).+$/.test(pw)) return 'Mix letters with numbers or symbols'
}

function AuthLayout({ children, mode }) {
  const tape = useTape()
  return (
    <div className="auth">
      <div className="auth__main">
        <header className="auth__top">
          <BrandMark />
          <Link to="/" className="auth__back">
            <Icon name="chevronLeft" size={15} /> Back to site
          </Link>
        </header>
        <div className="auth__card">
          {mode && (
            <nav className="auth__tabs" aria-label="Account">
              <Link to="/login" aria-current={mode === 'login' ? 'page' : undefined}>
                Log in
              </Link>
              <Link to="/signup" aria-current={mode === 'signup' ? 'page' : undefined}>
                Create account
              </Link>
            </nav>
          )}
          {children}
        </div>
        <p className="auth__legal">Research and education only, not investment advice. Paper trades use virtual money.</p>
      </div>
      <aside className="auth__panel" aria-hidden="true">
        <div className="auth__panel-inner">
          <h2 className="auth__panel-title">
            Ask about any stock.
            <br />
            <span className="dim">Get the whole picture.</span>
          </h2>
          <ProductPreview tape={tape} compact />
          <dl className="auth__points">
            <div>
              <dt>Live data</dt>
              <dd>Prices, fundamentals and news, with sources</dd>
            </div>
            <div>
              <dt>$100,000</dt>
              <dd>A paper portfolio to test ideas</dd>
            </div>
            <div>
              <dt>Alerts</dt>
              <dd>Plus a screener and simulations</dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>
  )
}

// Wait a frame so React has painted the errors before moving focus.
const focusFirstError = (e) => {
  const form = e.currentTarget
  requestAnimationFrame(() => form.querySelector('[aria-invalid="true"], .check.has-error input')?.focus())
}

function FormError({ message }) {
  if (!message) return null
  return (
    <div className="form-banner">
      <Notice tone="error" compact>
        {message}
      </Notice>
    </div>
  )
}

export function LoginScreen() {
  const { login } = useAuth()
  const next = useQuery().get('next')
  const [form, setForm] = useState({ email: '', password: '', remember: true })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  // Set by the auth provider when an API call finds the session gone.
  const [expired] = useState(() => {
    try {
      const v = sessionStorage.getItem('stxck:expired') === '1'
      sessionStorage.removeItem('stxck:expired')
      return v
    } catch {
      return false
    }
  })

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Enter a valid email address'
    if (!form.password) errs.password = 'Enter your password'
    setErrors(errs)
    if (Object.keys(errs).length) return focusFirstError(e)
    setLoading(true)
    try {
      const user = await login(form)
      navigate(user.onboarded ? (next && next.startsWith('/app') ? next : '/app') : '/welcome', { replace: true })
    } catch (err) {
      // Shown in the password field's reserved line, not as a banner, so the form does not jump down.
      setErrors({ ...err.fields, password: err.fields?.password || err.message })
      setLoading(false)
    }
  }

  return (
    <AuthLayout mode="login">
      <h1 className="auth__title">Welcome back</h1>
      <p className="auth__sub">Log in to pick up where your research left off.</p>
      <form className="auth__form" onSubmit={submit} noValidate>
        {expired && (
          <div className="form-banner">
            <Notice tone="info" compact>
              Your session expired. Log in again to continue. Your chats and portfolio are still here.
            </Notice>
          </div>
        )}
        <TextField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoFocus
          value={form.email}
          error={errors.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <PasswordField
          name="password"
          autoComplete="current-password"
          value={form.password}
          error={errors.password}
          onChange={(e) => {
            setForm({ ...form, password: e.target.value })
            if (errors.password) setErrors({ ...errors, password: undefined })
          }}
          right={
            <Link to="/forgot" className="af__link">
              Forgot password?
            </Link>
          }
        />
        <label className="check">
          <input type="checkbox" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
          <span className="check__box" aria-hidden="true">
            <Icon name="check" size={12} />
          </span>
          Keep me signed in for 30 days
        </label>
        <SubmitButton loading={loading}>Log in</SubmitButton>
      </form>
    </AuthLayout>
  )
}

export function SignupScreen() {
  const { signup } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '', agree: false })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [loading, setLoading] = useState(false)

  const validate = (f) => {
    const errs = {}
    if (!f.name.trim()) errs.name = 'Tell us your name'
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Enter a valid email address'
    const pwError = passwordError(f.password)
    if (pwError) errs.password = pwError
    if (!f.agree) errs.agree = 'Please confirm to continue'
    return errs
  }
  const liveErrors = validate(form)
  const shown = (k) => (touched[k] ? errors[k] || liveErrors[k] : errors[k])

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate(form)
    setTouched({ name: true, email: true, password: true, agree: true })
    setErrors(errs)
    if (Object.keys(errs).length) return focusFirstError(e)
    setLoading(true)
    try {
      await signup({ name: form.name, email: form.email, password: form.password, remember: true })
      navigate('/welcome', { replace: true })
    } catch (err) {
      // Errors that belong to no field go in the reserved line above the button, so nothing moves.
      setErrors(Object.keys(err.fields).length ? err.fields : { form: err.message })
      setLoading(false)
    }
  }
  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value })
    if (errors[k]) setErrors({ ...errors, [k]: undefined })
  }
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }))
  const emailTaken = errors.email?.startsWith('Already')
  const submitError = errors.form || shown('agree')

  return (
    <AuthLayout mode="signup">
      <h1 className="auth__title">Create your account</h1>
      <p className="auth__sub">Free to start, with $100,000 in paper money to practise.</p>
      <form className="auth__form" onSubmit={submit} noValidate>
        <TextField label="Full name" name="name" autoComplete="name" autoFocus value={form.name} error={shown('name')} onChange={set('name')} onBlur={blur('name')} />
        <TextField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          value={form.email}
          error={
            emailTaken ? (
              <>
                Already registered. <Link to="/login">Log in instead →</Link>
              </>
            ) : (
              shown('email')
            )
          }
          onChange={set('email')}
          onBlur={blur('email')}
        />
        <PasswordField name="password" autoComplete="new-password" meter value={form.password} error={shown('password')} onChange={set('password')} onBlur={blur('password')} />
        <label className={`check check--msg ${shown('agree') ? 'has-error' : ''}`}>
          <input type="checkbox" checked={form.agree} onChange={(e) => setForm({ ...form, agree: e.target.checked })} aria-invalid={Boolean(shown('agree'))} />
          <span className="check__box" aria-hidden="true">
            <Icon name="check" size={12} />
          </span>
          I understand Stxck is for research and education, not financial advice.
        </label>
        <p className="af__error af__error--check" role={submitError ? 'alert' : undefined}>
          {submitError && (
            <>
              <Icon name="alert" size={13} /> {submitError}
            </>
          )}
        </p>
        <SubmitButton loading={loading}>Create account</SubmitButton>
      </form>
    </AuthLayout>
  )
}

export function ForgotScreen() {
  const { forgot } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) return setError('Enter a valid email address')
    setError('')
    setLoading(true)
    try {
      setSent(await forgot(email))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      {sent ? (
        <div className="auth__done">
          <span className="auth__done-icon">
            <Icon name="mail" size={22} />
          </span>
          <h1 className="auth__title">{sent.mail === false ? 'No email was sent' : 'Check your inbox'}</h1>
          <p className="auth__sub">
            {sent.mail === false ? (
              <>
                This server isn't set up to send email yet, so there is no reset link to wait for.
                {sent.devLink ? ' Use the development link below.' : ' Ask whoever runs this site to enable it, or create a new account.'}
              </>
            ) : (
              <>
                If an account exists for <b>{email}</b>, we've sent a link to reset your password. It expires in one hour.
              </>
            )}
          </p>
          {sent.devLink && (
            <Link to={sent.devLink.replace(/^https?:\/\/[^/]+/, '')} className="btn btn--ghost btn--block">
              Open reset link (development)
            </Link>
          )}
          <p className="auth__switch">
            <Link to="/login">Back to log in</Link>
          </p>
        </div>
      ) : (
        <>
          <h1 className="auth__title">Reset your password</h1>
          <p className="auth__sub">Enter the email you signed up with and we'll send you a reset link.</p>
          <form className="auth__form" onSubmit={submit} noValidate>
            <TextField label="Email" type="email" autoComplete="email" inputMode="email" autoFocus value={email} error={error} onChange={(e) => setEmail(e.target.value)} />
            <SubmitButton loading={loading}>Send reset link</SubmitButton>
          </form>
          <p className="auth__switch">
            Remembered it? <Link to="/login">Log in</Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}

export function ResetScreen() {
  const { reset } = useAuth()
  const token = useQuery().get('token') || ''
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    const pwError = passwordError(pw)
    if (pwError) errs.password = pwError
    if (confirm !== pw) errs.confirm = 'Passwords don’t match'
    setErrors(errs)
    if (Object.keys(errs).length || !token) return focusFirstError(e)
    setLoading(true)
    try {
      await reset(token, pw)
      navigate('/app', { replace: true })
    } catch (err) {
      setErrors({ ...err.fields, confirm: err.fields.password ? undefined : err.message })
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <h1 className="auth__title">Choose a new password</h1>
      <p className="auth__sub">You'll be signed in right after, and other devices will be signed out.</p>
      <form className="auth__form" onSubmit={submit} noValidate>
        <FormError message={token ? '' : 'This reset link is missing its token. Request a new one.'} />
        <PasswordField label="New password" autoComplete="new-password" autoFocus meter value={pw} error={errors.password} onChange={(e) => setPw(e.target.value)} />
        <PasswordField label="Confirm password" autoComplete="new-password" value={confirm} error={errors.confirm} onChange={(e) => setConfirm(e.target.value)} />
        <SubmitButton loading={loading}>Update password</SubmitButton>
      </form>
      <p className="auth__switch">
        Link expired? <Link to="/forgot">Request a new one</Link>
      </p>
    </AuthLayout>
  )
}
