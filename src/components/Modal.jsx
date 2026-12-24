import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon.jsx'

export default function Modal({ title, subtitle, onClose, children, width = 440, footer }) {
  const ref = useRef(null)
  // While closing, holds what was on screen, so an action's own state change cannot flash during the fade.
  const [closing, setClosing] = useState(null)
  useEffect(() => {
    if (!closing) return
    const t = setTimeout(onClose, 150) // matches the exit transition in base.css
    return () => clearTimeout(t)
  }, [closing, onClose])
  useEffect(() => {
    const prev = document.activeElement
    const el = ref.current
    const first = el?.querySelector('input:not([type=checkbox]):not([disabled]), select, textarea') || el?.querySelector('button:not(.modal__close)')
    ;(first || el)?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && el) {
        const items = [...el.querySelectorAll('button, input, select, textarea, a[href]')].filter((n) => !n.disabled)
        if (!items.length) return
        const [a, b] = [items[0], items[items.length - 1]]
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault()
          b.focus()
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault()
          a.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [onClose])

  // A click event with detail 0 came from the keyboard, which closes at once, like Escape.
  const close = (e) => (e?.detail === 0 ? onClose() : setClosing({ children, footer: foot }))
  const foot = closing ? closing.footer : typeof footer === 'function' ? footer(close) : footer

  return createPortal(
    <div className={`modal-scrim ${closing ? 'is-closing' : ''}`} inert={Boolean(closing)} onMouseDown={(e) => e.target === e.currentTarget && setClosing({ children, footer: foot })}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1} style={{ maxWidth: width }}>
        <div className="modal__head">
          <div>
            <h2 className="modal__title">{title}</h2>
            {subtitle && <p className="modal__sub">{subtitle}</p>}
          </div>
          <button className="ghost-btn modal__close" aria-label="Close" onClick={close}>
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="modal__body">{closing ? closing.children : children}</div>
        {foot && <div className="modal__foot">{foot}</div>}
      </div>
    </div>,
    document.body,
  )
}
