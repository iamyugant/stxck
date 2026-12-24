import { useEffect, useState } from 'react'
import Modal from '../Modal.jsx'
import Icon from '../Icon.jsx'
import { CompanyLogo } from '../Logos.jsx'
import SymbolSearch from '../SymbolSearch.jsx'
import { api } from '../../lib/api.js'
import { fmt, fmtQty } from '../../lib/format.js'
import { checkOrder, cleanDecimal } from '../../lib/validate.js'

export default function TradeTicket({ initial, portfolio, onExecute, onClose, onViewPortfolio }) {
  const [filled, setFilled] = useState(null)
  const [symbol, setSymbol] = useState(initial?.symbol || '')
  const [side, setSide] = useState(initial?.side || 'buy')
  const [mode, setMode] = useState('shares')
  const [amount, setAmount] = useState(initial?.quantity ? String(initial.quantity) : '')
  const [quote, setQuote] = useState(null)
  const [noQuote, setNoQuote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!symbol) return
    let alive = true
    const load = () =>
      api
        .quotes([symbol])
        .then((q) => {
          if (!alive) return
          const found = q[symbol] && !q[symbol].error ? q[symbol] : null
          setQuote(found)
          setNoQuote(found ? '' : symbol)
        })
        .catch(() => alive && (setQuote(null), setNoQuote(symbol)))
    load()
    const id = setInterval(load, 15e3)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [symbol])

  const price = quote?.price
  const held = portfolio.positions[symbol]?.quantity || 0
  const check = checkOrder({ side, mode, amount, price, cash: portfolio.cash, held, symbol })
  const { shares, total } = check
  const valid = Boolean(symbol && price && check.ok)
  const unpriced = !price && noQuote === symbol
  const problem = unpriced ? `There is no live price for ${symbol} right now, so the order can’t be filled. Try again shortly.` : check.error || error
  // Whole share counts read "2", not "2.0000"; dollar amounts keep their cents.
  const fmtField = (n, dec) => cleanDecimal(mode === 'shares' ? String(+n.toFixed(dec)) : n.toFixed(dec), mode === 'shares' ? { int: 7, dec } : { int: 10, dec })

  // Fill the field with the largest order the account allows: every share on a sell, all the cash on a buy.
  const fillMax = () => {
    if (!price) return
    setError('')
    const units = side === 'sell' ? held : portfolio.cash / price
    const floor = (n, dec) => Math.floor(n * 10 ** dec) / 10 ** dec
    setAmount(mode === 'shares' ? fmtField(floor(units, 4), 4) : fmtField(floor(units * price, 2), 2))
  }

  const changeMode = (m) => {
    setMode(m)
    setAmount('')
    setError('')
  }

  const submit = () => {
    if (!valid) return
    const res = onExecute({ symbol, side, quantity: shares, price })
    if (res.ok) setFilled({ side, shares, price, total })
    else setError(res.error)
  }

  if (filled)
    return (
      <Modal
        title="Order filled"
        onClose={onClose}
        footer={(close) => (
          <>
            <button className="btn btn--ghost" onClick={close}>
              Done
            </button>
            <button
              className="btn btn--primary"
              onClick={(e) => {
                close(e)
                onViewPortfolio?.()
              }}
            >
              View portfolio
            </button>
          </>
        )}
      >
        <div className="filled" role="status">
          <Icon name="checkCircle" size={56} weight="fill" className="filled__mark" />
          <b>
            {filled.side === 'buy' ? 'Bought' : 'Sold'} {fmtQty(filled.shares)} {symbol}
          </b>
          <p>
            At ${fmt(filled.price)} a share, ${fmt(filled.total)} in total. Virtual money only.
          </p>
        </div>
      </Modal>
    )

  return (
    <Modal
      title="Paper trade"
      subtitle="Simulated order with virtual money. Nothing is sent to a broker."
      onClose={onClose}
      footer={(close) => (
        <>
          <button className="btn btn--ghost" onClick={close}>
            Cancel
          </button>
          <button className={`btn ${side === 'buy' ? 'btn--up' : 'btn--down'}`} disabled={!valid} onClick={submit}>
            {side === 'buy' ? 'Buy' : 'Sell'} {valid ? fmtQty(shares) : ''} {symbol}
          </button>
        </>
      )}
    >
      {!symbol ? (
        <SymbolSearch autoFocus onPick={(s) => setSymbol(s)} />
      ) : (
        <div className="ticket-head">
          <CompanyLogo symbol={symbol} size={36} />
          <div>
            <div className="ticket-head__sym">{symbol}</div>
            <div className="ticket-head__name">{quote?.fullName || quote?.name || (unpriced ? 'Price unavailable' : 'Loading…')}</div>
          </div>
          <div className="ticket-head__price">
            {price ? `$${fmt(price)}` : '—'}
            {quote && (
              <span className={quote.changePct >= 0 ? 'is-up' : 'is-down'}>
                {quote.changePct >= 0 ? '+' : ''}
                {fmt(quote.changePct)}%
              </span>
            )}
          </div>
          {!initial?.symbol && (
            <button className="link-btn" onClick={() => setSymbol('')}>
              Change
            </button>
          )}
        </div>
      )}

      <div className="seg" role="tablist" aria-label="Side">
        {['buy', 'sell'].map((s) => (
          <button key={s} role="tab" aria-selected={side === s} className={side === s ? `is-active is-${s}` : ''} onClick={() => (setSide(s), setError(''))}>
            {s === 'buy' ? 'Buy' : 'Sell'}
          </button>
        ))}
      </div>

      <label className="field">
        <span className="field__label">
          Amount
          <span className="seg seg--mini">
            {['shares', 'dollars'].map((m) => (
              <button key={m} type="button" className={mode === m ? 'is-active' : ''} onClick={() => changeMode(m)}>
                {m === 'shares' ? 'Shares' : 'USD'}
              </button>
            ))}
          </span>
        </span>
        <span className="field__input-wrap">
          <input
            className={`input ${problem ? 'input--error' : ''}`}
            inputMode="decimal"
            autoComplete="off"
            maxLength={14}
            aria-invalid={Boolean(problem)}
            value={amount}
            placeholder={mode === 'shares' ? '0' : '$0.00'}
            onChange={(e) => {
              setError('')
              setAmount(cleanDecimal(e.target.value, mode === 'shares' ? { int: 7, dec: 4 } : { int: 10, dec: 2 }))
            }}
          />
          <button type="button" className="link-btn field__max" onClick={fillMax} disabled={!price}>
            Max
          </button>
        </span>
      </label>
      <p className="field__error" role={problem ? 'alert' : undefined}>
        {problem}
      </p>

      <dl className="ticket-summary">
        <div>
          <dt>Order type</dt>
          <dd>Market</dd>
        </div>
        <div>
          <dt>Est. {mode === 'dollars' ? 'shares' : 'total'}</dt>
          <dd>{!shares ? '—' : mode === 'dollars' ? fmt(shares, 4) : `$${fmt(total)}`}</dd>
        </div>
        <div>
          <dt>Buying power</dt>
          <dd>${fmt(portfolio.cash)}</dd>
        </div>
        <div>
          <dt>You hold</dt>
          <dd>
            {fmt(held, held % 1 ? 4 : 0)} {symbol}
          </dd>
        </div>
      </dl>
    </Modal>
  )
}
