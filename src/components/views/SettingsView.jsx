import { useState } from 'react'
import Icon from '../Icon.jsx'
import { clearAll, load } from '../../lib/storage.js'
import { useAuth } from '../../lib/auth.jsx'
import { navigate } from '../../lib/router.js'
import { downloadFile } from '../../lib/exportChat.js'
import { Avatar } from '../shell/Nav.jsx'
import { PasswordField, TextField } from '../auth/Fields.jsx'
import { useInstall } from '../../lib/install.js'
import { checkText, LIMITS } from '../../lib/validate.js'

function Section({ id, title, children }) {
  return (
    <section className="set__sec" id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <div className="set__group">{children}</div>
    </section>
  )
}

function Row({ title, note, children }) {
  return (
    <div className="set__row">
      <div className="set__text">
        <strong>{title}</strong>
        {note && <span>{note}</span>}
      </div>
      {children}
    </div>
  )
}

function Toggle({ title, note, checked, onChange }) {
  return (
    <label className="toggle-row set__row">
      <span className="set__text">
        <strong>{title}</strong>
        <span>{note}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

function Profile({ user, onLogout, notify }) {
  const { update } = useAuth()
  const [name, setName] = useState(user.name)
  const [error, setError] = useState('')

  const saveName = async () => {
    const check = checkText(name, { max: LIMITS.name, label: 'your name' })
    if (!check.ok) return setError(check.error)
    setError('')
    setName(check.value)
    if (check.value === user.name) return
    try {
      await update({ name: check.value })
      notify('Name updated')
    } catch (err) {
      notify(err.message)
      setName(user.name)
    }
  }

  return (
    <Section id="profile" title="Profile">
      <div className="set__row">
        <Avatar user={user} size={44} />
        <div className="set__text">
          <strong>{user.name}</strong>
          <span>
            {user.email}, member since {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
          </span>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={onLogout}>
          <Icon name="logout" size={14} /> Log out
        </button>
      </div>
      <div className="set__form">
        <TextField label="Name" value={name} error={error} autoComplete="name" onChange={(e) => (setName(e.target.value), setError(''))} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </div>
    </Section>
  )
}

function Security({ notify }) {
  const { changePassword } = useAuth()
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const close = () => {
    setOpen(false)
    setPw({ current: '', next: '', confirm: '' })
    setErrors({})
  }
  const set = (k) => (e) => setPw({ ...pw, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (pw.next !== pw.confirm) return setErrors({ confirm: 'Passwords don’t match' })
    setBusy(true)
    try {
      await changePassword(pw.current, pw.next)
      notify('Password changed. Other devices were signed out.')
      close()
    } catch (err) {
      setErrors(Object.keys(err.fields).length ? { current: err.fields.current, next: err.fields.next } : { next: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section id="security" title="Security">
      <Row title="Password" note="Changing it signs out your other devices.">
        {!open && (
          <button className="btn btn--ghost btn--sm" onClick={() => setOpen(true)}>
            Change password
          </button>
        )}
      </Row>
      {open && (
        <form className="set__form" onSubmit={submit}>
          <PasswordField label="Current password" autoComplete="current-password" autoFocus value={pw.current} error={errors.current} onChange={set('current')} />
          <PasswordField label="New password" autoComplete="new-password" meter value={pw.next} error={errors.next} onChange={set('next')} />
          <PasswordField label="Confirm new password" autoComplete="new-password" value={pw.confirm} error={errors.confirm} onChange={set('confirm')} />
          <div className="btn-row">
            <button type="button" className="btn btn--ghost btn--sm" onClick={close}>
              Cancel
            </button>
            <button className="btn btn--primary btn--sm" disabled={busy}>
              Update password
            </button>
          </div>
        </form>
      )}
    </Section>
  )
}

function DeleteAccount() {
  const { deleteAccount } = useAuth()
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await deleteAccount(pw)
      clearAll()
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.fields.password || err.message)
      setBusy(false)
    }
  }

  return (
    <>
      <Row title="Delete account" note="Removes your account and the data on this device. This can't be undone.">
        {!open && (
          <button className="btn btn--danger btn--sm" onClick={() => setOpen(true)}>
            Delete account
          </button>
        )}
      </Row>
      {open && (
        <form className="set__form" onSubmit={submit}>
          <PasswordField label="Confirm with your password" autoComplete="current-password" autoFocus value={pw} error={error} onChange={(e) => (setPw(e.target.value), setError(''))} />
          <div className="btn-row">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => (setOpen(false), setPw(''), setError(''))}>
              Cancel
            </button>
            <button className="btn btn--danger btn--sm" disabled={busy || !pw}>
              Delete my account
            </button>
          </div>
        </form>
      )}
    </>
  )
}

function InstallSection() {
  const { standalone, ios, canPrompt, install } = useInstall()
  return (
    <Section id="app" title="App">
      <Row
        title={standalone ? 'Installed' : 'Install on this device'}
        note={
          standalone
            ? 'You are using the installed app.'
            : canPrompt
              ? 'Opens full screen from your home screen.'
              : ios
                ? 'In Safari, tap Share, then Add to Home Screen.'
                : 'Use your browser’s menu and choose Install or Add to Home Screen.'
        }
      >
        {!standalone && canPrompt && (
          <button className="btn btn--primary btn--sm" onClick={install}>
            Install
          </button>
        )}
      </Row>
    </Section>
  )
}

const SECTIONS = [
  ['profile', 'Profile'],
  ['security', 'Security'],
  ['app', 'App'],
  ['analyst', 'AI analyst'],
  ['notifications', 'Notifications'],
  ['data', 'Your data'],
  ['danger', 'Delete'],
]

export default function SettingsView({ user, onLogout, ai, prefs, setPrefs, onClearChats, onResetPortfolio, notify }) {
  const [confirm, setConfirm] = useState(null)
  const [perm, setPerm] = useState(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'))

  const exportData = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      chats: load('chats', []),
      watchlist: load('watchlist', []),
      portfolio: load('portfolio', null),
      alerts: load('alerts', []),
    }
    downloadFile(`stxck-export-${Date.now()}.json`, JSON.stringify(data, null, 2), 'application/json')
  }

  // Each destructive row asks again in place, next to what it will remove.
  const danger = (id, title, note, label, question, run) => (
    <Row title={title} note={confirm === id ? question : note}>
      {confirm === id ? (
        <div className="btn-row" role="alert">
          <button className="btn btn--ghost btn--sm" onClick={() => setConfirm(null)}>
            Cancel
          </button>
          <button
            className="btn btn--danger btn--sm"
            autoFocus
            onClick={() => {
              run()
              setConfirm(null)
            }}
          >
            Confirm
          </button>
        </div>
      ) : (
        <button className="btn btn--ghost btn--sm" onClick={() => setConfirm(id)}>
          {label}
        </button>
      )}
    </Row>
  )

  const jump = (id) => document.getElementById(id)?.scrollIntoView({ block: 'start' })

  return (
    <div className="view set">
      <header className="view__head">
        <div>
          <h1 className="view__title">Settings</h1>
          <p className="view__sub">Your account, the analyst and the data kept in this browser.</p>
        </div>
      </header>
      <div className="set__layout">
        <nav className="set__nav" aria-label="Settings sections">
          {SECTIONS.filter(([id]) => user || !['profile', 'security'].includes(id)).map(([id, label]) => (
            <button key={id} onClick={() => jump(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="set__body">
          {user && <Profile user={user} onLogout={onLogout} notify={notify} />}
          {user && <Security notify={notify} />}
          <InstallSection />

          <Section id="analyst" title="AI analyst">
            <Row
              title={ai == null ? 'Checking…' : ai.enabled ? 'Connected' : 'Demo mode'}
              note={
                ai == null ? null : ai.enabled ? (
                  ai.model
                ) : (
                  <>
                    Template answers only. Set <code>ANTHROPIC_API_KEY</code> in the server's <code>.env</code> file and restart for the full analyst.
                  </>
                )
              }
            />
            <Toggle title="Web search by default" note="Let the analyst search the web for recent news." checked={prefs.web} onChange={(web) => setPrefs({ ...prefs, web })} />
            <Toggle title="Deep Research by default" note="Slower, more thorough answers with more sources." checked={prefs.deep} onChange={(deep) => setPrefs({ ...prefs, deep })} />
          </Section>

          <Section id="notifications" title="Notifications">
            <Row title="Desktop alerts" note={perm === 'granted' ? 'On for price alerts.' : perm === 'denied' ? 'Blocked in your browser settings.' : perm === 'unsupported' ? 'This browser does not support them.' : 'Get a system notification when an alert fires.'}>
              {perm === 'default' && (
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() =>
                    Notification.requestPermission().then((p) => {
                      setPerm(p)
                      notify(p === 'granted' ? 'Desktop alerts enabled' : 'Desktop alerts not enabled')
                    })
                  }
                >
                  Enable
                </button>
              )}
            </Row>
          </Section>

          <Section id="data" title="Your data">
            <Row title="Export" note="Chats, watchlist, alerts and paper portfolio, as one JSON file.">
              <button className="btn btn--ghost btn--sm" onClick={exportData}>
                <Icon name="download" size={14} /> Export JSON
              </button>
            </Row>
            {danger('chats', 'Chats', 'Stored in this browser only.', 'Delete chats', 'Delete all chats?', onClearChats)}
            {danger('portfolio', 'Paper portfolio', 'Starts again with $100,000 in virtual cash.', 'Reset portfolio', 'Reset paper portfolio to $100,000?', onResetPortfolio)}
          </Section>

          <Section id="danger" title="Delete">
            {danger('all', 'Erase this device', 'Clears everything Stxck has saved in this browser.', 'Erase all', 'Erase everything on this device?', () => {
              clearAll()
              location.reload()
            })}
            {user && <DeleteAccount />}
          </Section>
          <p className="data-card__note">Stxck provides research and education, not investment advice. Market data from Yahoo Finance may be delayed.</p>
        </div>
      </div>
    </div>
  )
}
