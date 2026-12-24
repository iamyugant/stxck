import { useEffect, useState } from 'react'
import Modal from '../Modal.jsx'
import SymbolSearch from '../SymbolSearch.jsx'
import { CompanyLogo } from '../Logos.jsx'
import { fmt } from '../../lib/format.js'
import { SimulationCard } from '../chat/Cards.jsx'
import { api } from '../../lib/api.js'
import { checkSimAmount, cleanDecimal } from '../../lib/validate.js'
import { EmptyState, Notice, Skeleton } from '../States.jsx'

export default function SimulateModal({ initialSymbol, onClose, onAsk }) {
  const [symbol, setSymbol] = useState(initialSymbol || '')
  const [amount, setAmount] = useState('10000')
  const [years, setYears] = useState(5)
  const [result, setResult] = useState(null)
  const [state, setState] = useState('idle')
  const amountCheck = checkSimAmount(amount)

  useEffect(() => {
    const amt = Number(amount)
    if (!symbol || !checkSimAmount(amount).ok) return
    let alive = true
    const t = setTimeout(async () => {
      setState('loading')
      try {
        const r = await api.simulate({ symbol, amount: amt, years })
        if (alive) {
          setResult(r)
          setState('ready')
        }
      } catch (err) {
        if (alive) setState(err.message || 'error')
      }
    }, 300)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [symbol, amount, years])

  return (
    <Modal title="Investment simulator" subtitle="Backtest a lump sum, then see a volatility-based range ahead." onClose={onClose} width={560}>
      <div className="sim-form">
        {symbol ? (
          <div className="ticket-head">
            <CompanyLogo symbol={symbol} size={32} />
            <div className="ticket-head__sym">{symbol}</div>
            <button className="link-btn" onClick={() => setSymbol('')}>
              Change
            </button>
          </div>
        ) : (
          <SymbolSearch autoFocus onPick={setSymbol} />
        )}
        <div className="sim-form__row">
          <label htmlFor="sim-amount">Invest</label>
          <input
            id="sim-amount"
            className={`input ${amountCheck.error ? 'input--error' : ''}`}
            inputMode="decimal"
            autoComplete="off"
            maxLength={14}
            aria-invalid={Boolean(amountCheck.error)}
            value={amount}
            onChange={(e) => setAmount(cleanDecimal(e.target.value, { int: 10, dec: 2 }))}
          />
          <div className="quick-row">
            {['1000', '10000', '50000'].map((n) => (
              <button key={n} type="button" className={`chip chip--btn ${amount === n ? 'is-active' : ''}`} aria-pressed={amount === n} onClick={() => setAmount(n)}>
                ${fmt(Number(n), 0)}
              </button>
            ))}
          </div>
        </div>
        <div className="sim-form__row">
          <span id="sim-years">Years</span>
          <div className="seg seg--block seg--slide" role="group" aria-labelledby="sim-years" style={{ '--n': 6, '--i': [1, 2, 3, 5, 7, 10].indexOf(years) }}>
            {[1, 2, 3, 5, 7, 10].map((n) => (
              <button key={n} type="button" className={years === n ? 'is-active' : ''} aria-pressed={years === n} onClick={() => setYears(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="field__error" role={amountCheck.error ? 'alert' : undefined}>
        {amountCheck.error}
      </p>
      {state === 'loading' && !result && <Skeleton h={300} r={12} />}
      {state !== 'loading' && state !== 'ready' && state !== 'idle' && (
        <Notice tone="error" title="Simulation unavailable">
          {state}
        </Notice>
      )}
      {!symbol && state === 'idle' && <EmptyState size="sm" icon="chart" title="Pick a ticker" body="Choose a stock or ETF to backtest a lump-sum investment." />}
      {result && (
        <div className={state === 'loading' || !amountCheck.ok ? 'is-dim' : ''}>
          <SimulationCard data={result} />
          <button className="btn btn--ghost btn--block" disabled={!amountCheck.ok} onClick={() => onAsk(`Simulate investing $${amount} in ${symbol} over ${years} years and explain the risks`)}>
            Ask Stxck to explain this
          </button>
        </div>
      )}
    </Modal>
  )
}
