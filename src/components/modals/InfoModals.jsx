import { useState } from 'react'
import Modal from '../Modal.jsx'
import Icon from '../Icon.jsx'
import { load, save } from '../../lib/storage.js'

// What each plan includes: [feature, on Free, on Pro].
const FEATURES = [
  ['Live quotes and charts', true, true],
  ['AI analyst chat', true, true],
  ['Paper portfolio with $100k', true, true],
  ['Price alerts while open', true, true],
  ['Unlimited Deep Research', false, true],
  ['Stxck Reasoning model', false, true],
  ['Background alerts by email', false, true],
  ['Export reports', false, true],
]

const Mark = ({ on }) => (
  <>
    {on ? <Icon name="check" size={15} weight="bold" /> : <span aria-hidden="true">—</span>}
    <span className="sr-only">{on ? 'Included' : 'Not included'}</span>
  </>
)

export function UpgradeModal({ onClose, notify }) {
  const [joined, setJoined] = useState(() => load('waitlist', false))
  return (
    <Modal title="Upgrade to Stxck Pro" subtitle="Deeper research and faster answers." onClose={onClose} width={560}>
      <table className="plans">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Feature</span>
            </th>
            <th scope="col">
              Free<b>$0</b>
              <span>Your plan</span>
            </th>
            <th scope="col" className="plans__pro">
              Pro<b>$19</b>
              <span>a month</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {FEATURES.map(([name, free, pro]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>
                <Mark on={free} />
              </td>
              <td className="plans__pro">
                <Mark on={pro} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        className="btn btn--primary btn--block"
        disabled={joined}
        onClick={() => {
          save('waitlist', true)
          setJoined(true)
          notify('You’re on the Pro waitlist')
        }}
      >
        <Icon name="bolt" size={15} /> {joined ? 'You’re on the waitlist' : 'Join the Pro waitlist'}
      </button>
      <p className="data-card__note center">Billing isn't live yet. Joining the waitlist is free and doesn't need a card.</p>
    </Modal>
  )
}

export function CookieModal({ onClose, notify }) {
  const [prefs, setPrefs] = useState(() => load('cookies', { analytics: false }))
  return (
    <Modal
      title="Cookie preferences"
      onClose={onClose}
      footer={(close) => (
        <button
          className="btn btn--primary"
          onClick={(e) => {
            save('cookies', prefs)
            notify('Cookie preferences saved')
            close(e)
          }}
        >
          Save
        </button>
      )}
    >
      <div className="set__group">
      <label className="toggle-row set__row">
        <span className="set__text">
          <strong>Essential storage</strong>
          <span>Keeps your chats, watchlist, alerts and paper portfolio on this device. Always on.</span>
        </span>
        <input type="checkbox" checked disabled />
      </label>
      <label className="toggle-row set__row">
        <span className="set__text">
          <strong>Product analytics</strong>
          <span>Anonymous usage stats to improve Stxck. Stxck currently collects none.</span>
        </span>
        <input type="checkbox" checked={prefs.analytics} onChange={(e) => setPrefs({ ...prefs, analytics: e.target.checked })} />
      </label>
      </div>
    </Modal>
  )
}
