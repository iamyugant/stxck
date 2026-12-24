import { useState } from 'react'
import Icon, { Trend } from '../Icon.jsx'
import { CompanyLogo } from '../Logos.jsx'
import Sparkline from '../Sparkline.jsx'
import { fmt } from '../../lib/format.js'
import { COMPANIES, STOCKS, priceOf } from './stocks.js'
import { useCompany } from './useCompany.js'

// Each line is written only from a figure that was actually fetched.
function sides(c) {
  const pro = []
  const con = []
  for (const [key, span] of [['y1', 'in a year'], ['y5', 'in five years']]) {
    const own = c.returns[key]
    const spx = c.benchmark[key]
    if (own != null && spx != null) (own >= spx ? pro : con).push(`${fmt(own)}% ${span}, against ${fmt(spx)}% for the S&P 500.`)
  }
  if (c.eps != null) (c.eps > 0 ? pro : con).push(c.eps > 0 ? `Earnings of $${fmt(c.eps)} a share.` : `Lost $${fmt(-c.eps)} a share.`)
  if (c.pe != null) con.push(`Priced at ${Math.round(c.pe)} times earnings.`)
  const off = c.high52 ? (1 - c.price / c.high52) * 100 : 0
  if (off > 1) con.push(`${off.toFixed(1)}% below its 52-week high.`)
  return { pro, con }
}

function Case({ tone, title, lines, loading }) {
  return (
    <div className={`stage__case stage__case--${tone}`}>
      <h2>{title}</h2>
      <ul>
        {lines.map((t) => (
          <li key={t}>{t}</li>
        ))}
        {!lines.length && <li>{loading ? 'Fetching figures…' : 'Not enough figures right now.'}</li>}
      </ul>
    </div>
  )
}

export default function StockStage({ tape }) {
  const [symbol, setSymbol] = useState('NVDA')
  // A choice made from the keyboard shows at once, without the replay.
  const [instant, setInstant] = useState(false)
  const company = useCompany(symbol)
  const loading = company === undefined
  const up = company ? company.changePct >= 0 : true
  const { pro, con } = company ? sides(company) : { pro: [], con: [] }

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
              <b>{COMPANIES[s]}</b>
              {m && (
                <span className={m.changePct >= 0 ? 'is-up' : 'is-down'}>
                  <Trend up={m.changePct >= 0} /> {Math.abs(m.changePct).toFixed(2)}%
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div key={`${symbol}-${loading}`} className={`stage__panel ${instant ? 'is-instant' : ''}`}>
        <p className="stage__ask">
          <Icon name="chat" size={18} />
          How is {COMPANIES[symbol]} doing, and what could go wrong?
        </p>
        <div className="stage__grid">
          <div className="stage__chart">
            <p className="stage__name">{company?.name || COMPANIES[symbol]}</p>
            {company ? (
              <p className="stage__price">
                ${fmt(company.price)}
                <span className={up ? 'is-up' : 'is-down'}>
                  <Trend up={up} /> {Math.abs(company.changePct).toFixed(2)}% today
                </span>
              </p>
            ) : (
              <p className="stage__wait" role="status">
                {loading ? 'Fetching the latest price…' : 'Market data is unavailable right now.'}
              </p>
            )}
            {company?.series && (
              <div className="stage__plot">
                <Sparkline stretch values={company.series} width={640} height={200} color={company.series.at(-1) >= company.series[0] ? 'var(--up)' : 'var(--down)'} strokeWidth={2} area />
                <i className="stage__cover" />
              </div>
            )}
          </div>
          <Case tone="pro" title="The case for" lines={pro} loading={loading} />
          <Case tone="con" title="The case against" lines={con} loading={loading} />
        </div>
        <p className="stage__sources">
          <Icon name="link" size={14} />
          Price, past-year chart and company figures from Yahoo Finance. Quotes may be delayed.
        </p>
      </div>
    </div>
  )
}
