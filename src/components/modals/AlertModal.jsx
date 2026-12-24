import { useState } from 'react'
import Modal from '../Modal.jsx'
import Icon from '../Icon.jsx'
import { fmt } from '../../lib/format.js'
import { checkAlert, cleanDecimal } from '../../lib/validate.js'

export default function AlertModal({ symbol, price, alerts, onAdd, onRemove, onClose }) {
  const [direction, setDirection] = useState('above')
  const [target, setTarget] = useState(price ? (price * 1.05).toFixed(2) : '')
  const mine = alerts.filter((a) => a.symbol === symbol)
  const check = checkAlert({ raw: target, direction, price, symbol, alerts })
  const gap = price && Number(target) > 0 ? (Number(target) / price - 1) * 100 : null

  return (
    <Modal
      title={`Price alert · ${symbol}`}
      subtitle={price ? `Now $${fmt(price)}. Checked every minute while Stxck is open.` : undefined}
      onClose={onClose}
      footer={(close) => (
        <>
          <button className="btn btn--ghost" onClick={close}>
            Done
          </button>
          <button
            className="btn btn--primary"
            disabled={!check.ok}
            onClick={(e) => {
              if (!check.ok) return
              onAdd({ symbol, direction, price: Number(target) })
              close(e)
            }}
          >
            Create alert
          </button>
        </>
      )}
    >
      <div className="seg seg--block seg--slide" role="group" aria-label="Condition" style={{ '--n': 2, '--i': direction === 'above' ? 0 : 1 }}>
        {[
          ['above', 'Rises above'],
          ['below', 'Falls below'],
        ].map(([d, label]) => (
          <button key={d} className={direction === d ? 'is-active' : ''} aria-pressed={direction === d} onClick={() => setDirection(d)}>
            {label}
          </button>
        ))}
      </div>
      <div className={`amount ${check.error ? 'has-error' : ''}`}>
        <div className="amount__value">
          <span aria-hidden="true">$</span>
          <input
            aria-label="Target price in US dollars"
            inputMode="decimal"
            autoComplete="off"
            maxLength={12}
            aria-invalid={Boolean(check.error)}
            value={target}
            placeholder="0"
            style={{ width: `${Math.max(1, target.length)}ch` }}
            onChange={(e) => setTarget(cleanDecimal(e.target.value, { int: 7, dec: 2 }))}
          />
        </div>
        <p className="amount__note">{gap == null ? 'Target price' : `${fmt(Math.abs(gap), 1)}% ${gap >= 0 ? 'above' : 'below'} the current price`}</p>
        <div className="quick-row">
          {[-10, -5, 5, 10].map((p) => (
            <button
              key={p}
              className="chip chip--btn"
              onClick={() => {
                setDirection(p > 0 ? 'above' : 'below')
                setTarget((price * (1 + p / 100)).toFixed(2))
              }}
              disabled={!price}
            >
              {p > 0 ? '+' : ''}
              {p}%
            </button>
          ))}
        </div>
      </div>
      <p className="field__error center" role={check.error ? 'alert' : undefined}>
        {check.error}
      </p>
      {mine.length > 0 && <h3 className="modal__label">Your {symbol} alerts</h3>}
      {mine.length > 0 && (
        <ul className="alert-list">
          {mine.map((a) => (
            <li key={a.id}>
              <span>
                {a.direction === 'above' ? 'Above' : 'Below'} ${fmt(a.price)} {a.triggered && <span className="chip">Triggered</span>}
              </span>
              <button className="ghost-btn" aria-label="Delete alert" onClick={() => onRemove(a.id)}>
                <Icon name="trash" size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
