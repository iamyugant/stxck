import { useState } from 'react'
import Icon from './Icon.jsx'
import { useInstall } from '../lib/install.js'
import { load, save } from '../lib/storage.js'

/** Offered once on phones, on Home, until installed or dismissed. */
export default function InstallCard() {
  const { available, canPrompt, install } = useInstall()
  const [hidden, setHidden] = useState(() => load('installHidden', false))
  if (!available || hidden) return null
  return (
    <section className="install" aria-label="Install Stxck">
      <img src="/icon-192.png" alt="" width="40" height="40" />
      <div>
        <b>Add Stxck to your home screen</b>
        <span>{canPrompt ? 'Opens full screen, like any other app.' : 'Tap Share in your browser, then Add to Home Screen.'}</span>
      </div>
      {canPrompt && (
        <button type="button" className="btn btn--primary btn--sm" onClick={install}>
          Install
        </button>
      )}
      <button
        type="button"
        className="ghost-btn"
        aria-label="Dismiss"
        onClick={() => {
          save('installHidden', true)
          setHidden(true)
        }}
      >
        <Icon name="x" size={16} />
      </button>
    </section>
  )
}
