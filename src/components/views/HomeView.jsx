import { useEffect, useState } from 'react'
import Icon, { Trend } from '../Icon.jsx'
import { CompanyLogo } from '../Logos.jsx'
import Sparkline from '../Sparkline.jsx'
import { Link } from '../../lib/router.js'
import { getMarket } from '../../lib/market.js'
import { pathFor, stockPath } from '../../lib/appRoutes.js'
import { load, save } from '../../lib/storage.js'
import { usePositions } from '../../lib/usePositions.js'
import { fmt, fmtPct, fmtUsdSigned, tone } from '../../lib/format.js'
import { Skeleton } from '../States.jsx'

const color = (up) => (up ? 'var(--up)' : 'var(--down)')

function Change({ pct }) {
  if (pct == null) return null
  return (
    <span className={`chg ${pct >= 0 ? 'is-up' : 'is-down'}`}>
      <Trend up={pct >= 0} /> {fmt(Math.abs(pct))}%
    </span>
  )
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

// The three things a new account has not tried yet. The finished list shows once, then is gone on the next visit.
function GettingStarted({ steps }) {
  // What had been done the last time this list was on screen.
  const [seen] = useState(() => load('startSteps', []))
  const flags = steps.map((s) => s.done)
  const done = flags.filter(Boolean).length
  const complete = done === steps.length
  const key = flags.join()
  useEffect(() => {
    save(
      'startSteps',
      key.split(',').map((f) => f === 'true'),
    )
  }, [key])
  if (seen.length === steps.length && seen.every(Boolean)) return null
  return (
    <section className={`panel start ${complete ? 'is-complete' : ''}`} aria-labelledby="start-h">
      <div className="panel__head">
        <h2 id="start-h">Get started</h2>
        <span className="muted" role="status">
          {complete ? 'All set' : `${done} of ${steps.length} done`}
        </span>
      </div>
      <div className="start__bar" aria-hidden="true">
        <i style={{ transform: `scaleX(${done / steps.length})` }} />
      </div>
      <div className="start__steps">
        {steps.map((s, i) => (
          <button key={s.label} type="button" className={`start__step ${s.done ? 'is-done' : ''} ${s.done && !seen[i] ? 'is-new' : ''}`} onClick={s.run} disabled={s.done}>
            <Icon name={s.done ? 'checkCircle' : s.icon} size={20} weight={s.done ? 'fill' : 'regular'} />
            <span>
              <b>{s.label}</b>
              <small>{s.note}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

export default function HomeView({ user, portfolio, alerts, chats, watchlist, watchItems, onAsk, onOpenChat, onOpen, onSearch, install, refreshKey }) {
  const [market, setMarket] = useState(null)
  const [text, setText] = useState('')
  const { rows, equity, totalPnl, dayPnl, unpriced } = usePositions(portfolio)

  useEffect(() => {
    let alive = true
    const load = () => getMarket().then((m) => alive && setMarket(m))
    load()
    const id = setInterval(load, 60e3)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [refreshKey])

  const first = (user?.name || '').split(' ')[0]
  const active = alerts.filter((a) => !a.triggered)
  const recent = [...chats].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3)
  const top = watchlist[0] || 'NVDA'
  const submit = (e) => {
    e.preventDefault()
    if (text.trim()) onAsk(text.trim())
  }

  return (
    <div className="view home">
      <header className="home__head">
        <h1 className="home__title">
          {greeting()}
          {first ? `, ${first}` : ''}
        </h1>
        <form className="home__ask" onSubmit={submit}>
          <Icon name="chat" size={20} />
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} enterKeyHint="send" placeholder="Ask about any stock" aria-label="Ask Stxck" />
          <button type="submit" className="btn btn--primary btn--sm" disabled={!text.trim()}>
            Ask
          </button>
        </form>
        <div className="home__prompts">
          {[`How is ${top} doing this week?`, 'Analyze today’s market sentiment', 'Suggest a better diversification strategy'].map((q) => (
            <button key={q} type="button" className="chip chip--btn" onClick={() => onAsk(q)}>
              {q}
            </button>
          ))}
        </div>
      </header>

      {install}
      <GettingStarted
        steps={[
          { label: 'Ask a question', note: 'See the sources behind an answer', icon: 'chat', done: chats.length > 0, run: () => onAsk(`How is ${top} doing this week?`) },
          { label: 'Make a paper trade', note: 'Virtual money, live prices', icon: 'briefcase', done: portfolio.trades.length > 0, run: () => onOpen('trade', { symbol: top, side: 'buy' }) },
          { label: 'Set a price alert', note: 'Hear when a level is crossed', icon: 'bell', done: alerts.length > 0, run: () => onOpen('alert', { symbol: top, price: watchItems[top]?.price }) },
        ]}
      />

      {market && !market.live && <p className="home__stale">Live market data is unavailable. These are saved example figures.</p>}
      {market && !market.indexes.length && !market.sectors.length && <p className="home__stale">Market indexes and sectors are unavailable right now.</p>}
      {(!market || market.indexes.length > 0) && (
      <section className="indexes" aria-label="Market indexes">
        {!market && [0, 1, 2].map((i) => <Skeleton key={i} h={96} r={12} />)}
        {market?.indexes.map((i) => (
          <Link key={i.symbol} to={stockPath(i.symbol)} className="index-card">
            <span className="index-card__name">{i.name}</span>
            <b>{fmt(i.price)}</b>
            <Change pct={i.changePct} />
            <Sparkline values={i.spark} width={120} height={40} color={color(i.changePct >= 0)} />
          </Link>
        ))}
      </section>
      )}

      <div className="home__grid">
        <section className="panel" aria-labelledby="pf-h">
          <div className="panel__head">
            <h2 id="pf-h">Paper portfolio</h2>
            <Link to={pathFor('portfolio')}>Open</Link>
          </div>
          <p className="home__equity">${fmt(equity)}</p>
          {unpriced && <p className="home__stale">Live prices are unavailable. Holdings are shown at what you paid.</p>}
          <p className="home__pnl">
            <span className={tone(dayPnl)}>{fmtUsdSigned(dayPnl)} today</span>
            <span className={tone(totalPnl)}>{fmtUsdSigned(totalPnl)} all time</span>
          </p>
          {rows.length ? (
            <ul className="rows">
              {rows.slice(0, 4).map((r) => (
                <li key={r.symbol}>
                  <Link to={stockPath(r.symbol)} className="row">
                    <CompanyLogo symbol={r.symbol} size={32} />
                    <span className="row__id">
                      <b>{r.symbol}</b>
                      <small>${fmt(r.value)}</small>
                    </span>
                    <span className={`row__end ${tone(r.pnl)}`}>{fmtPct(r.pnlPct)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="home__empty">
              <p>You have $100,000 of virtual cash and no positions yet.</p>
              <button type="button" className="btn btn--primary btn--sm" onClick={() => onOpen('trade', { symbol: top, side: 'buy' })}>
                Buy your first stock
              </button>
            </div>
          )}
        </section>

        <section className="panel" aria-labelledby="wl-h">
          <div className="panel__head">
            <h2 id="wl-h">Watchlist</h2>
            <button type="button" className="link-btn" onClick={onSearch}>
              Add a stock
            </button>
          </div>
          {!watchlist.length && <p className="home__empty">Search for a stock and star it to follow it here.</p>}
          <ul className="rows">
            {watchlist.map((s) => {
              const it = watchItems[s]
              return (
                <li key={s}>
                  <Link to={stockPath(s)} className="row">
                    <CompanyLogo symbol={s} size={32} />
                    <span className="row__id">
                      <b>{s}</b>
                      <small>{it?.name || ''}</small>
                    </span>
                    {it?.spark && <Sparkline values={it.spark} width={72} height={28} color={color(it.changePct >= 0)} />}
                    <span className="row__end">
                      <b>{it ? `$${fmt(it.price)}` : '…'}</b>
                      <Change pct={it?.changePct} />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        {(!market || market.sectors.length > 0) && (
        <section className="panel" aria-labelledby="sec-h">
          <div className="panel__head">
            <h2 id="sec-h">Sectors</h2>
            <Link to={pathFor('screener')}>Screener</Link>
          </div>
          {!market && <Skeleton h={180} />}
          <ul className="sectors">
            {market?.sectors.map((s) => (
              <li key={s.key}>
                <span>{s.name}</span>
                <i aria-hidden="true">
                  <em className={s.pct >= 0 ? 'is-up' : 'is-down'} style={{ transform: `scaleX(${Math.min(1, Math.abs(s.pct) / Math.max(1, ...market.sectors.map((x) => Math.abs(x.pct))))})` }} />
                </i>
                <span className={tone(s.pct)}>{fmtPct(s.pct)}</span>
              </li>
            ))}
          </ul>
        </section>
        )}

        <section className="panel" aria-labelledby="act-h">
          <div className="panel__head">
            <h2 id="act-h">Alerts and chats</h2>
            <Link to={pathFor('history')}>All chats</Link>
          </div>
          <ul className="rows">
            {active.slice(0, 3).map((a) => (
              <li key={a.id}>
                <Link to={stockPath(a.symbol)} className="row">
                  <Icon name="bell" size={20} />
                  <span className="row__id">
                    <b>{a.symbol}</b>
                    <small>
                      Alert {a.direction} ${fmt(a.price)}
                    </small>
                  </span>
                </Link>
              </li>
            ))}
            {recent.map((c) => (
              <li key={c.id}>
                <button type="button" className="row" onClick={() => onOpenChat(c.id)}>
                  <Icon name="chat" size={20} />
                  <span className="row__id">
                    <b>{c.title}</b>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {!active.length && !recent.length && <p className="home__empty">Your price alerts and recent questions will show up here.</p>}
        </section>
      </div>
    </div>
  )
}
