import { useEffect, useState } from 'react'
import Icon from '../Icon.jsx'
import { CompanyLogo } from '../Logos.jsx'
import Sparkline from '../Sparkline.jsx'
import { api } from '../../lib/api.js'
import { pathFor, stockPath } from '../../lib/appRoutes.js'
import { Link, navigate, useQuery } from '../../lib/router.js'
import { fmt, fmtCompact, fmtPct } from '../../lib/format.js'
import { EmptyState, Notice, Skeleton } from '../States.jsx'

const MAX_COMPARE = 4

// Each view is a filter and the order that makes it useful.
const VIEWS = [
  { id: 'all', label: 'All', sort: { key: 'symbol', dir: 1 } },
  { id: 'gainers', label: 'Gainers', sort: { key: 'changePct', dir: -1 }, keep: (r) => r.changePct > 0 },
  { id: 'losers', label: 'Losers', sort: { key: 'changePct', dir: 1 }, keep: (r) => r.changePct < 0 },
  { id: 'high', label: 'Near 52-week high', sort: { key: 'offHighPct', dir: -1 }, keep: (r) => r.offHighPct != null && r.offHighPct >= -5 },
  { id: 'watchlist', label: 'Watchlist', sort: { key: 'changePct', dir: -1 }, keep: (r, watch) => watch.includes(r.symbol) },
]

const COLS = [
  ['symbol', 'Company', 'text'],
  ['price', 'Price', 'num'],
  ['changePct', 'Day', 'num'],
  ['ytdPct', 'Year to date', 'num'],
  ['rangePos', '52-week range', 'num'],
  ['volume', 'Volume', 'num'],
]

const rangePos = (r) => (r.high52 > r.low52 ? Math.min(1, Math.max(0, (r.price - r.low52) / (r.high52 - r.low52))) : null)

function Range({ row }) {
  if (row.rangePos == null) return '—'
  return (
    <span className="range52" role="img" aria-label={`$${fmt(row.price)}, between a 52-week low of $${fmt(row.low52)} and a high of $${fmt(row.high52)}`}>
      <small>{fmt(row.low52, 0)}</small>
      <i>
        <em style={{ left: `${row.rangePos * 100}%` }} />
      </i>
      <small>{fmt(row.high52, 0)}</small>
    </span>
  )
}

export default function ScreenerView({ watchlist, onToggleWatch, onAnalyze, onCompare, refreshKey }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [userSort, setUserSort] = useState(null)
  const [picked, setPicked] = useState([])
  const [reload, setReload] = useState(0)
  // The view and sector live in the address, so Back returns to the same list.
  const query = useQuery()
  const view = VIEWS.find((v) => v.id === query.get('view')) || VIEWS[0]
  const sector = query.get('sector') || 'All'
  const sort = userSort || view.sort

  const go = (next) => {
    const params = new URLSearchParams()
    const v = next.view ?? view.id
    const s = next.sector ?? sector
    if (v !== 'all') params.set('view', v)
    if (s !== 'All') params.set('sector', s)
    setUserSort(null)
    navigate(`${pathFor('screener')}${params.size ? `?${params}` : ''}`, { replace: true })
  }

  useEffect(() => {
    let alive = true
    api
      .screener()
      .then((r) => {
        if (!alive) return
        // Every quote failing comes back as an empty list, which is not the same as no matches.
        setRows(r.rows.length ? r.rows.map((row) => ({ ...row, rangePos: rangePos(row) })) : null)
        setError(r.rows.length ? '' : 'The market data source did not respond.')
      })
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [reload, refreshKey])

  const sectors = ['All', ...new Set((rows || []).map((r) => r.sector))]
  const needle = q.trim().toLowerCase()
  const shown = (rows || [])
    .filter((r) => !view.keep || view.keep(r, watchlist))
    .filter((r) => sector === 'All' || r.sector === sector)
    .filter((r) => !needle || r.symbol.toLowerCase().includes(needle) || r.name.toLowerCase().includes(needle))
    .sort((a, b) => {
      const x = a[sort.key]
      const y = b[sort.key]
      if (typeof x === 'string') return x.localeCompare(y) * sort.dir
      return ((x ?? -Infinity) - (y ?? -Infinity)) * sort.dir
    })

  const toggle = (symbol) => setPicked((list) => (list.includes(symbol) ? list.filter((s) => s !== symbol) : [...list, symbol].slice(0, MAX_COMPARE)))

  return (
    <div className="view screener">
      <header className="view__head">
        <div>
          <h1 className="view__title">Screener</h1>
          <p className="view__sub">{rows ? `${shown.length} of ${rows.length} large US stocks` : error ? 'Quotes are unavailable right now.' : 'Loading live quotes…'}</p>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={() => (setRows(null), setError(''), setReload((n) => n + 1))}>
          <Icon name="refresh" size={14} /> Refresh
        </button>
      </header>

      <div className="screener__views" role="group" aria-label="View">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" aria-pressed={v.id === view.id} onClick={() => go({ view: v.id })}>
            {v.label}
          </button>
        ))}
      </div>

      <div className="filters">
        <label className="screener__sort screener__sector">
          <span>Sector</span>
          <select value={sector} onChange={(e) => go({ sector: e.target.value })}>
            {sectors.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="screener__sort">
          <span>Sort by</span>
          <select value={sort.key} onChange={(e) => setUserSort({ key: e.target.value, dir: ['symbol'].includes(e.target.value) ? 1 : -1 })}>
            <option value="symbol">Company</option>
            <option value="price">Price</option>
            <option value="changePct">Day change</option>
            <option value="ytdPct">Year to date</option>
            <option value="volume">Volume</option>
          </select>
        </label>
        <div className="sym-search sym-search--compact">
          <Icon name="search" size={15} />
          <input
              type="search"
              enterKeyHint="search" value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name or ticker" aria-label="Filter" />
        </div>
        <div className="chip-row" role="group" aria-label="Sector">
          {sectors.map((s) => (
            <button key={s} type="button" aria-pressed={sector === s} className={`chip chip--btn ${sector === s ? 'is-active' : ''}`} onClick={() => go({ sector: s })}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <Notice
          tone="error"
          title="Couldn’t load live quotes"
          action={
            <button className="btn btn--ghost btn--sm" onClick={() => (setError(''), setReload((n) => n + 1))}>
              <Icon name="refresh" size={14} /> Try again
            </button>
          }
        >
          {error}
        </Notice>
      )}

      {!(error && !rows) && (
        <div className="data-card table-wrap">
          <table className="data-table screener__table">
            <thead>
              <tr>
                <th scope="col" className="screener__pick">
                  <span className="sr-only">Compare</span>
                </th>
                {COLS.map(([key, label, type]) => (
                  <th key={key} scope="col" className={type === 'num' ? 'num' : ''} aria-sort={sort.key === key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
                    <button className="sort-btn" onClick={() => setUserSort({ key, dir: sort.key === key ? -sort.dir : type === 'text' ? 1 : -1 })}>
                      {label}
                      {sort.key === key && <Icon name="chevronDown" size={12} style={{ transform: sort.dir > 0 ? 'rotate(180deg)' : 'none' }} />}
                    </button>
                  </th>
                ))}
                <th scope="col" className="num">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {!rows &&
                Array.from({ length: 8 }, (_, i) => (
                  <tr key={i} aria-hidden="true">
                    <td colSpan={8}>
                      <Skeleton h={28} />
                    </td>
                  </tr>
                ))}
              {shown.map((r) => (
                <tr key={r.symbol} className={`clickable ${picked.includes(r.symbol) ? 'is-picked' : ''}`} onClick={() => navigate(stockPath(r.symbol))}>
                  <td className="screener__pick" onClick={(e) => e.stopPropagation()}>
                    <label>
                      <input
                        type="checkbox"
                        checked={picked.includes(r.symbol)}
                        disabled={!picked.includes(r.symbol) && picked.length >= MAX_COMPARE}
                        onChange={() => toggle(r.symbol)}
                        aria-label={`Compare ${r.symbol}`}
                      />
                    </label>
                  </td>
                  <th scope="row">
                    <Link to={stockPath(r.symbol)} className="cell-id cell-id--link" onClick={(e) => e.stopPropagation()}>
                      <CompanyLogo symbol={r.symbol} size={28} />
                      <span>
                        <span className="cell-id__sym">{r.symbol}</span>
                        <span className="cell-id__name">{r.name}</span>
                      </span>
                    </Link>
                  </th>
                  <td className="num">${fmt(r.price)}</td>
                  <td className="num">
                    <span className={`pill ${r.changePct >= 0 ? 'is-up' : 'is-down'}`}>{fmtPct(r.changePct)}</span>
                  </td>
                  <td className="num">
                    <span className="screener__ytd">
                      {r.spark?.length > 1 && <Sparkline values={r.spark} width={64} height={24} color={r.ytdPct >= 0 ? 'var(--up)' : 'var(--down)'} />}
                      <span className={r.ytdPct >= 0 ? 'is-up' : 'is-down'}>{r.ytdPct == null ? '—' : fmtPct(r.ytdPct, 1)}</span>
                    </span>
                  </td>
                  <td className="num">
                    <Range row={r} />
                  </td>
                  <td className="num muted">{fmtCompact(r.volume)}</td>
                  <td className="num row-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      className={`star-btn ${watchlist.includes(r.symbol) ? 'is-on is-filled' : ''}`}
                      aria-label={watchlist.includes(r.symbol) ? `Remove ${r.symbol} from watchlist` : `Add ${r.symbol} to watchlist`}
                      onClick={() => onToggleWatch(r.symbol)}
                    >
                      <Icon name="star" size={15} />
                    </button>
                    <button className="ghost-btn" aria-label={`Ask Stxck about ${r.symbol}`} onClick={() => onAnalyze(r.symbol)}>
                      <Icon name="chat" size={15} />
                    </button>
                  </td>
                </tr>
              ))}
              {rows && shown.length === 0 && (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      size="sm"
                      icon={view.id === 'watchlist' ? 'star' : 'search'}
                      title={view.id === 'watchlist' && !watchlist.length ? 'Your watchlist is empty' : 'No matches'}
                      body="Try another view or sector, or clear the filter."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {picked.length > 0 && (
        <div className="compare-bar" role="region" aria-label="Compare">
          <span>
            <b>{picked.join(', ')}</b>
            <small>{picked.length < 2 ? 'Pick one more to compare' : picked.length === MAX_COMPARE ? `${MAX_COMPARE} is the most` : `${picked.length} selected`}</small>
          </span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPicked([])}>
            Clear
          </button>
          <button type="button" className="btn btn--primary btn--sm" disabled={picked.length < 2} onClick={() => onCompare(picked)}>
            Compare
          </button>
        </div>
      )}
    </div>
  )
}
