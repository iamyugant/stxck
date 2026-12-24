import { useState } from 'react'
import Icon, { Trend } from '../Icon.jsx'
import { CompanyLogo } from '../Logos.jsx'
import Sparkline from '../Sparkline.jsx'
import { PROFILES, sparkSeries } from '../../lib/fallback.js'
import { fmt } from '../../lib/format.js'
import { STOCKS, priceOf } from './stocks.js'

function sides(p, price) {
  const pro = [`Earnings of $${fmt(p.stats.eps)} a share.`]
  const con = [`Priced at ${Math.round(p.stats.pe)} times earnings.`]
  const [y1, spy1] = p.returns.y1
  ;(y1 >= spy1 ? pro : con).unshift(`${fmt(y1)}% in a year, against ${fmt(spy1)}% for the S&P 500.`)
  const [y5, spy5] = p.returns.y5
  if (y5 < spy5) con.push(`${fmt(y5)}% in five years, against ${fmt(spy5)}% for the S&P 500.`)
  const off = (1 - price / p.snapshot.high52) * 100
  if (off > 1) con.push(`${off.toFixed(1)}% below its 52-week high.`)
  return { pro, con }
}

export default function StockStage({ tape }) {
  const [symbol, setSymbol] = useState('NVDA')
  // A choice made from the keyboard shows at once, without the replay.
  const [instant, setInstant] = useState(false)
  const p = PROFILES[symbol]
  const q = priceOf(tape, symbol)
  const up = q.changePct >= 0
  const { pro, con } = sides(p, q.price)

  return (
    <div className="stage">
      <div className="stage__picker" role="group" aria-label="Choose a company to preview">
        {STOCKS.map((s) => {
          const m = priceOf(tape, s)
          return (
            <button
              key={s}
              type="button"
              className="stage__chip"
              aria-pressed={s === symbol}
              onClick={(e) => {
                setInstant(e.detail === 0)
                setSymbol(s)
              }}
            >
              <CompanyLogo symbol={s} size={24} />
              <b>{PROFILES[s].short}</b>
              <span className={m.changePct >= 0 ? 'is-up' : 'is-down'}>
                <Trend up={m.changePct >= 0} /> {Math.abs(m.changePct).toFixed(2)}%
              </span>
            </button>
          )
        })}
      </div>

      <div key={symbol} className={`stage__panel ${instant ? 'is-instant' : ''}`}>
        <p className="stage__ask">
          <Icon name="chat" size={18} />
          How is {p.short} doing, and what could go wrong?
        </p>
        <div className="stage__grid">
          <div className="stage__chart">
            <p className="stage__name">{p.name}</p>
            <p className="stage__price">
              ${fmt(q.price)}
              <span className={up ? 'is-up' : 'is-down'}>
                <Trend up={up} /> {Math.abs(q.changePct).toFixed(2)}% today
              </span>
            </p>
            <div className="stage__plot">
              <Sparkline stretch values={sparkSeries(`${symbol}-preview`, up, 90)} width={640} height={200} color={up ? 'var(--up)' : 'var(--down)'} strokeWidth={2} area />
              <i className="stage__cover" />
            </div>
          </div>
          <div className="stage__case stage__case--pro">
            <h2>The case for</h2>
            <ul>
              {pro.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="stage__case stage__case--con">
            <h2>The case against</h2>
            <ul>
              {con.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="stage__sources">
          <Icon name="link" size={14} />
          Price from the Yahoo Finance feed. Chart and company figures are a sample, not current.
        </p>
      </div>
    </div>
  )
}
