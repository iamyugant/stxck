import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import { Wordmark } from '../Logos.jsx'
import { avatarHue } from '../../lib/avatarHue.js'
import { useDismiss } from '../../lib/hooks.js'
import { useDrag } from '../../lib/useDrag.js'
import { haptic, project, rubberband, spring } from '../../lib/motion.js'

const NAV_ITEMS = [
  { id: 'new', icon: 'pencil', label: 'New chat' },
  { id: 'home', icon: 'home', label: 'Home' },
  { id: 'chat', icon: 'chat', label: 'Ask' },
  { id: 'screener', icon: 'grid', label: 'Screener' },
  { id: 'portfolio', icon: 'briefcase', label: 'Portfolio' },
  { id: 'history', icon: 'clock', label: 'History' },
]

export function TabBar({ active, onSelect }) {
  return (
    <nav className="tabbar" aria-label="Primary">
      {NAV_ITEMS.filter((it) => it.id !== 'new').map((it) => (
        <button key={it.id} type="button" className={active === it.id ? 'is-active' : ''} aria-current={active === it.id ? 'page' : undefined} onClick={() => (haptic(8), onSelect(it.id))}>
          <Icon name={it.icon} size={22} weight={active === it.id ? 'fill' : 'regular'} />
          {it.label}
        </button>
      ))}
    </nav>
  )
}

function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || 'N'
}

export function Avatar({ user, size = 40 }) {
  const hue = avatarHue(user?.email || 'n', 40)
  return (
    <span className="user-avatar" style={{ width: size, height: size, '--hue': hue, fontSize: size * 0.36 }} aria-hidden="true">
      {initials(user?.name)}
    </span>
  )
}

export function AccountButton({ user, onSettings, onLogout, onUpgrade }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, close, ref)
  return (
    <div className="account-anchor" ref={ref}>
      <button className="avatar-btn" aria-label="Account menu" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)}>
        <Avatar user={user} />
      </button>
      {open && (
        <div className="popover account-pop" role="menu">
          <div className="account-pop__who">
            <Avatar user={user} size={36} />
            <span>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </span>
          </div>
          <button role="menuitem" className="popover__item popover__item--icon" onClick={() => (close(), onSettings())}>
            <span>
              <Icon name="settings" size={16} /> Settings
            </span>
          </button>
          <button role="menuitem" className="popover__item popover__item--icon" onClick={() => (close(), onUpgrade())}>
            <span>
              <Icon name="bolt" size={16} /> Upgrade to Pro
            </span>
          </button>
          <div className="popover__sep" />
          <button role="menuitem" className="popover__item popover__item--icon" onClick={onLogout}>
            <span>
              <Icon name="logout" size={16} /> Log out
            </span>
          </button>
        </div>
      )}
    </div>
  )
}

export function MobileDrawer({ open, onClose, user, active, onNav, chats, onOpenChat, onSettings, onLogout }) {
  const panelRef = useRef(null)
  const x = useRef(0)
  const stop = useRef(null)
  const place = (value) => {
    x.current = value
    const panel = panelRef.current
    panel.style.transition = 'none'
    panel.style.transform = `translateX(${value}px)`
  }
  // Put the styles back, so the stylesheet's own open and close take over again.
  const release = () => {
    panelRef.current.style.transition = ''
    panelRef.current.style.transform = ''
    x.current = 0
  }
  useDrag(panelRef, {
    axis: 'x',
    enabled: open,
    onStart: () => stop.current?.(),
    onMove: (d) => place(d > 0 ? rubberband(d, 120) : d),
    onEnd: (_, velocity) => {
      const width = panelRef.current.offsetWidth
      const away = x.current + project(velocity, 0.99) < -width * 0.5
      stop.current = spring({
        from: x.current,
        to: away ? -width : 0,
        velocity,
        response: 0.3,
        onUpdate: place,
        onDone: () => {
          if (away) onClose()
          requestAnimationFrame(release)
        },
      })
    },
  })
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    panelRef.current?.querySelector('button')?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const recent = [...chats].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8)
  return (
    <div className={`drawer ${open ? 'is-open' : ''}`} aria-hidden={!open} inert={!open}>
      <button className="drawer__scrim" aria-label="Close menu" tabIndex={-1} onClick={onClose} />
      <nav className="drawer__panel" ref={panelRef} aria-label="Main menu">
        <div className="drawer__head">
          <span className="brandmark">
            <Wordmark height={24} />
          </span>
          <button className="ghost-btn" aria-label="Close menu" onClick={onClose}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="drawer__nav">
          {NAV_ITEMS.map((it) => (
            <button
              key={it.id}
              className={`drawer__item ${active === it.id ? 'is-active' : ''}`}
              aria-current={active === it.id ? 'page' : undefined}
              onClick={() => (onClose(), onNav(it.id))}
            >
              <Icon name={it.icon} size={20} weight={active === it.id ? 'fill' : 'regular'} /> {it.label}
            </button>
          ))}
        </div>
        {recent.length > 0 && (
          <div className="drawer__recent">
            <span className="muted-label">Recent chats</span>
            {recent.map((c) => (
              <button key={c.id} className="drawer__chat" onClick={() => (onClose(), onOpenChat(c.id))}>
                {c.title}
              </button>
            ))}
          </div>
        )}
        <div className="drawer__foot">
          <div className="account-pop__who">
            <Avatar user={user} size={36} />
            <span>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </span>
          </div>
          <div className="drawer__foot-actions">
            <button className="btn btn--ghost btn--sm" onClick={() => (onClose(), onSettings())}>
              <Icon name="settings" size={14} /> Settings
            </button>
            <button className="btn btn--ghost btn--sm" onClick={onLogout}>
              <Icon name="logout" size={14} /> Log out
            </button>
          </div>
        </div>
      </nav>
    </div>
  )
}

export function IconRail({ active, onSelect, account }) {
  return (
    <nav className="icon-rail" aria-label="Primary">
      <div className="icon-rail__group">
        {NAV_ITEMS.map((it) => (
          <button
            key={it.id}
            className={`rail-btn ${active === it.id ? 'is-active' : ''}`}
            onClick={() => onSelect(it.id)}
            aria-label={it.label}
            aria-current={active === it.id ? 'page' : undefined}
            data-tip={it.label}
          >
            <Icon name={it.icon} size={20} weight={active === it.id ? 'fill' : 'regular'} />
            <span className="rail-btn__label">{it.label}</span>
          </button>
        ))}
      </div>
      <div className="icon-rail__group">
        <button
          className={`rail-btn ${active === 'settings' ? 'is-active' : ''}`}
          aria-label="Settings"
          aria-current={active === 'settings' ? 'page' : undefined}
          data-tip="Settings"
          onClick={() => onSelect('settings')}
        >
          <Icon name="settings" size={20} weight={active === 'settings' ? 'fill' : 'regular'} />
          <span className="rail-btn__label">Settings</span>
        </button>
        {account}
      </div>
    </nav>
  )
}
