import { useEffect, useState } from 'react'
import Modal from '../Modal.jsx'
import Icon from '../Icon.jsx'
import { CompanyLogo } from '../Logos.jsx'
import SymbolSearch from '../SymbolSearch.jsx'
import { api } from '../../lib/api.js'
import { fmt, fmtQty } from '../../lib/format.js'
import { checkOrder, cleanDecimal } from '../../lib/validate.js'
import SlideToConfirm from '../SlideToConfirm.jsx'
import { useMedia } from '../../lib/useMedia.js'

export default function TradeTicket({ initial, portfolio, onExecute, onClose, onViewPortfolio }) {
  const [filled, setFilled] = useState(null)
  const [symbol, setSymbol] = useState(initial?.symbol || '')
  const [side, setSide] = useState(initial?.side || 'buy')
  const [mode, setMode] = useState('shares')
  const [amount, setAmount] = useState(initial?.quantity ? String(initial.quantity) : '')
  const [quote, setQuote] = useState(null)
  const [noQuote, setNoQuote] = useState('')
  const [error, setError] = useState('')
  const [tries, setTries] = useState(0)
  const touch = useMedia('(pointer: coarse)')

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

  // A preset fills the field: a share of the holding on a sell, a fixed size or all the cash on a buy.
  const floor = (n, dec) => Math.floor(n * 10 ** dec) / 10 ** dec
  const fillUnits = (units) => {
    setError('')
    setAmount(mode === 'shares' ? fmtField(floor(units, 4), 4) : fmtField(floor(units * price, 2), 2))
  }
  const fill = (value) => {
    setError('')
    setAmount(fmtField(value, mode === 'shares' ? 4 : 2))
  }
  // Selling everything goes by shares at full precision, so no fraction is left behind.
  const sellAll = () => {
    setError('')
    setMode('shares')
    setAmount(String(+held.toFixed(6)))
  }
  const max = { label: 'Max', off: !price, run: () => fillUnits(portfolio.cash / price) }
  const presets =
    side === 'sell'
      ? [
          ['25%', 0.25],
          ['50%', 0.5],
          ['All', 1],
        ].map(([label, part]) => ({ label, off: !price || !held, run: () => (part === 1 ? sellAll() : fillUnits(held * part)) }))
      : [...(mode === 'shares' ? [1, 5, 10] : [500, 1000, 5000]).map((n) => ({ label: mode === 'shares' ? String(n) : `$${fmt(n, 0)}`, off: false, run: () => fill(n) })), max]

  const changeMode = (m) => {
    setMode(m)
    setAmount('')
    setError('')
  }

  const submit = () => {
    if (!valid) return
    const res = onExecute({ symbol, side, quantity: shares, price })
    if (res.ok) setFilled({ side, shares, price, total })
    else {
      setError(res.error)
      setTries((n) => n + 1) // a fresh slider for the next attempt
    }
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
      footer={(close) =>
        touch ? (
          <SlideToConfirm
            key={`${side}-${tries}`}
            tone={side === 'buy' ? 'up' : 'down'}
            label={`${side === 'buy' ? 'buy' : 'sell'} ${valid ? fmtQty(shares) : ''} ${symbol}`.replace(/ +/g, ' ').trim()}
            hint={amount ? undefined : mode === 'shares' ? 'Enter a number of shares' : 'Enter an amount'}
            disabled={!valid}
            onConfirm={submit}
          />
        ) : (
          <>
            <button className="btn btn--ghost" onClick={close}>
              Cancel
            </button>
            <button className={`btn ${side === 'buy' ? 'btn--up' : 'btn--down'}`} disabled={!valid} onClick={submit}>
              {amount ? `${side === 'buy' ? 'Buy' : 'Sell'} ${valid ? fmtQty(shares) : ''} ${symbol}` : 'Enter an amount'}
            </button>
          </>
        )
      }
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

      <div className="seg seg--block seg--slide" role="group" aria-label="Side" style={{ '--n': 2, '--i': side === 'buy' ? 0 : 1 }} data-side={side}>
        {['buy', 'sell'].map((s) => (
          <button key={s} aria-pressed={side === s} className={side === s ? `is-active is-${s}` : ''} onClick={() => (setSide(s), setError(''))}>
            {s === 'buy' ? 'Buy' : 'Sell'}
          </button>
        ))}
      </div>

      <div className={`amount ${problem ? 'has-error' : ''}`}>
        <div className="amount__value">
          {mode === 'dollars' && <span aria-hidden="true">$</span>}
          <input
            aria-label={mode === 'shares' ? 'Number of shares' : 'Amount in US dollars'}
            inputMode="decimal"
            autoComplete="off"
            maxLength={14}
            aria-invalid={Boolean(problem)}
            value={amount}
            placeholder="0"
            style={{ width: `${Math.max(1, amount.length)}ch` }}
            onChange={(e) => {
              setError('')
              setAmount(cleanDecimal(e.target.value, mode === 'shares' ? { int: 7, dec: 4 } : { int: 10, dec: 2 }))
            }}
          />
        </div>
        <div className="seg seg--mini" role="group" aria-label="Unit">
          {['shares', 'dollars'].map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} className={mode === m ? 'is-active' : ''} onClick={() => changeMode(m)}>
              {m === 'shares' ? 'Shares' : 'USD'}
            </button>
          ))}
        </div>
        <div className="quick-row">
          {presets.map((p) => (
            <button key={p.label} type="button" className="chip chip--btn" disabled={p.off} onClick={p.run}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <p className="field__error center" role={problem ? 'alert' : undefined}>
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
