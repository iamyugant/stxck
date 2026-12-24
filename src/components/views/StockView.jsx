import { share } from '../../lib/share.js'
import { useEffect, useState } from 'react'
import Icon from '../Icon.jsx'
import AnalysisCard, { StatsGrid } from '../chat/AnalysisCard.jsx'
import { FundamentalsCard } from '../chat/Cards.jsx'
import { api } from '../../lib/api.js'
import { getReturns, getStockCard } from '../../lib/market.js'
import { caseFor } from '../../lib/cases.js'
import { usePositions } from '../../lib/usePositions.js'
import { fmt, fmtPct, fmtQty, fmtUsdSigned, tone } from '../../lib/format.js'
import { EmptyState, StockCardSkeleton } from '../States.jsx'

const safeLink = (url) => /^https?:\/\//i.test(url || '')

function Position({ portfolio, symbol, onOpen }) {
  const row = usePositions(portfolio).rows.find((r) => r.symbol === symbol)
  if (!row) return null
  return (
    <section className="panel" aria-labelledby="pos-h">
      <div className="panel__head">
        <h2 id="pos-h">Your position</h2>
        <button type="button" className="link-btn" onClick={() => onOpen('trade', { symbol, side: 'sell' })}>
          Sell
        </button>
      </div>
      <dl className="figures">
        <div>
          <dt>Value</dt>
          <dd>${fmt(row.value)}</dd>
        </div>
        <div>
          <dt>Shares</dt>
          <dd>{fmtQty(row.quantity)}</dd>
        </div>
        <div>
          <dt>Average cost</dt>
          <dd>${fmt(row.avgCost)}</dd>
        </div>
        <div>
          <dt>Gain or loss</dt>
          <dd className={tone(row.pnl)}>
            {fmtUsdSigned(row.pnl)} ({fmtPct(row.pnlPct)})
          </dd>
        </div>
      </dl>
    </section>
  )
}

function Cases({ card, fundamentals, returns }) {
  // Saved example data is never argued from.
  if (!card.quote.live || !returns) return null
  const pick = (i) => (returns.live ? { y1: returns.y1[i], y5: returns.y5[i] } : {})
  const { pro, con } = caseFor({
    price: card.quote.price,
    high52: card.quote.high52,
    eps: fundamentals?.eps ?? null,
    pe: fundamentals?.trailingPE ?? null,
    returns: pick(0),
    benchmark: pick(1),
  })
  if (!pro.length && !con.length) return null
  return (
    <div className="cases">
      {[
        ['pro', 'The case for', pro],
        ['con', 'The case against', con],
      ].map(([side, title, lines]) => (
        <section key={side} className={`panel cases__side cases__side--${side}`}>
          <h2>{title}</h2>
          <ul>
            {lines.map((t) => (
              <li key={t}>{t}</li>
            ))}
            {!lines.length && <li>Nothing in the figures we have.</li>}
          </ul>
        </section>
      ))}
    </div>
  )
}

function Alerts({ alerts, onRemove }) {
  if (!alerts.length) return null
  return (
    <section className="panel" aria-labelledby="al-h">
      <div className="panel__head">
        <h2 id="al-h">Your alerts</h2>
      </div>
      <ul className="rows">
        {alerts.map((a) => (
          <li key={a.id} className="row">
            <Icon name="bell" size={18} />
            <span className="row__id">
              <b>
                {a.direction === 'above' ? 'Above' : 'Below'} ${fmt(a.price)}
              </b>
              <small>{a.triggered ? 'Triggered' : 'Active'}</small>
            </span>
            <button type="button" className="ghost-btn" aria-label={`Delete alert ${a.direction} $${fmt(a.price)}`} onClick={() => onRemove(a.id)}>
              <Icon name="trash" size={15} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function StockView({ symbol, alerts, onRemoveAlert, portfolio, watchlist, onToggleWatch, onOpen, onAnalyze, onBack, notify }) {
  // Keyed by symbol in the parent, so every piece of state starts fresh for a new stock.
  const [card, setCard] = useState(undefined)
  const [fund, setFund] = useState(null)
  const [returns, setReturns] = useState(null)
  const [news, setNews] = useState([])

  useEffect(() => {
    let alive = true
    getStockCard(symbol).then((c) => alive && setCard(c))
    api
      .fundamentals(symbol)
      .then((f) => alive && setFund(f))
      .catch(() => {})
    getReturns(symbol).then((r) => alive && setReturns(r))
    api
      .search(symbol)
      .then((r) => alive && setNews((r.news || []).filter((n) => safeLink(n.link)).slice(0, 5)))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [symbol])

  return (
    <div className="view stock">
      <button type="button" className="stock__back" onClick={onBack}>
        <Icon name="chevronLeft" size={16} /> Back
      </button>
      <h1 className="sr-only">{symbol}</h1>
      {card === undefined && <StockCardSkeleton />}
      {card === null && <EmptyState icon="search" title={`No data for ${symbol}`} body="Check the ticker symbol, or search by company name." />}
      {card && (
        <>
          <AnalysisCard
            data={card}
            showChart
            starred={watchlist.includes(card.quote.symbol)}
            onStar={() => onToggleWatch(card.quote.symbol)}
            onAlert={() => onOpen('alert', { symbol: card.quote.symbol, price: card.quote.price })}
          />
          <div className="stock__actions">
            <button type="button" className="btn btn--primary btn--lg" onClick={() => onOpen('trade', { symbol, side: 'buy' })}>
              Paper trade
            </button>
            <button type="button" className="btn btn--ghost btn--lg" onClick={() => onAnalyze(symbol)}>
              <Icon name="chat" size={16} /> Ask about {symbol}
            </button>
            <button type="button" className="btn btn--ghost btn--lg" onClick={() => onOpen('simulate', { symbol })}>
              <Icon name="bars" size={16} /> Simulate
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--lg"
              onClick={() => share({ title: `${symbol} on Stxck`, url: location.href }, notify)}
            >
              <Icon name="share" size={16} /> Share
            </button>
          </div>
          <Position portfolio={portfolio} symbol={symbol} onOpen={onOpen} />
          <Alerts alerts={alerts.filter((a) => a.symbol === card.quote.symbol)} onRemove={onRemoveAlert} />
          <Cases card={card} fundamentals={fund} returns={returns} />
          <StatsGrid quote={card.quote} stats={card.stats} />
          {fund && <FundamentalsCard data={fund} />}
          {news.length > 0 && (
            <section className="panel" aria-labelledby="news-h">
              <div className="panel__head">
                <h2 id="news-h">In the news</h2>
              </div>
              <ul className="rows">
                {news.map((n) => (
                  <li key={n.link}>
                    <a className="row" href={n.link} target="_blank" rel="noreferrer noopener">
                      <span className="row__id row__id--wrap">
                        <b>{n.title}</b>
                        <small>{n.publisher}</small>
                      </span>
                      <Icon name="external" size={16} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
