// Open positions valued at current quotes, shared by Home, Portfolio and the stock page.
import { useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import { STARTING_CASH } from './trading.js'

export function usePositions(portfolio) {
  const key = Object.keys(portfolio.positions).join(',')
  const [quotes, setQuotes] = useState({})
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!key) return
    let alive = true
    const load = () =>
      api
        .quotes(key.split(','))
        .then((q) => {
          if (!alive) return
          setQuotes(q)
          setFailed(Object.values(q).some((x) => x.error))
        })
        .catch(() => alive && setFailed(true))
    load()
    const id = setInterval(load, 30e3)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [key])

  return useMemo(() => {
    const rows = Object.entries(portfolio.positions).map(([symbol, pos]) => {
      const q = quotes[symbol]?.error ? null : quotes[symbol]
      const price = q?.price ?? pos.avgCost
      const value = pos.quantity * price
      // Older positions predate openedAt; fall back to the earliest buy on record.
      const opened = pos.openedAt || Math.min(...portfolio.trades.filter((t) => t.symbol === symbol && t.side === 'buy').map((t) => t.time), Infinity)
      const openedToday = Number.isFinite(opened) && new Date(opened).toDateString() === new Date().toDateString()
      const pnl = value - pos.quantity * pos.avgCost
      return {
        symbol,
        name: q?.name || symbol,
        ...pos,
        price,
        value,
        pnl,
        pnlPct: ((price - pos.avgCost) / pos.avgCost) * 100,
        // Positions opened today only count moves since the fill.
        dayPnl: openedToday ? pnl : q ? pos.quantity * q.change : 0,
        dayPct: q?.changePct ?? 0,
        live: Boolean(q),
      }
    })
    const equity = portfolio.cash + rows.reduce((s, r) => s + r.value, 0)
    return {
      rows,
      equity,
      totalPnl: equity - STARTING_CASH,
      dayPnl: rows.reduce((s, r) => s + r.dayPnl, 0),
      allLive: rows.every((r) => r.live),
      // Holdings with no quote are valued at cost, which looks like a flat day unless said.
      unpriced: failed && rows.some((r) => !r.live),
    }
  }, [portfolio, quotes, failed])
}
