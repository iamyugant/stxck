// Paper portfolio, price alerts, notifications and watchlist — all persisted locally.
import { useCallback, useEffect, useRef } from 'react'
import { api } from './api.js'
import { uid, usePersistentState } from './storage.js'
import { fmt } from './format.js'
import { applyTrade, firedAlerts, freshPortfolio } from './trading.js'
import { LIMITS } from './validate.js'
import { showSystemNotification } from './install.js'

export function useAccount({ notify }) {
  const [watchlist, setWatchlist] = usePersistentState('watchlist', ['GOOGL', 'AMZN', 'NVDA'])
  const [portfolio, setPortfolio] = usePersistentState('portfolio', freshPortfolio)
  const [alerts, setAlerts] = usePersistentState('alerts', [])
  const [equityHistory, setEquityHistory] = usePersistentState('equityHistory', [])
  const [notifications, setNotifications] = usePersistentState('notifications', () => [
    {
      id: uid('n'),
      title: 'Welcome to Stxck',
      body: 'You have $100,000 in paper money. Ask the analyst anything or open Portfolio to trade.',
      time: Date.now(),
      read: false,
    },
  ])

  const push = useCallback(
    (title, body = '') => {
      setNotifications((all) => [{ id: uid('n'), title, body, time: Date.now(), read: false }, ...all].slice(0, 50))
    },
    [setNotifications],
  )

  const toggleWatch = useCallback(
    (symbol, force) => {
      const has = watchlist.includes(symbol)
      const add = force ?? !has
      if (add === has) return
      if (add && watchlist.length >= LIMITS.maxWatchlist) return notify(`Your watchlist is full (${LIMITS.maxWatchlist}). Remove a ticker to add another`)
      setWatchlist((list) => (add ? [...list.filter((s) => s !== symbol), symbol] : list.filter((s) => s !== symbol)))
      notify(add ? `${symbol} added to watchlist` : `${symbol} removed from watchlist`)
    },
    [watchlist, setWatchlist, notify],
  )

  const executeTrade = useCallback(
    ({ symbol, side, quantity, price }) => {
      const res = applyTrade(portfolio, { symbol, side, quantity, price }, Date.now(), uid('t'))
      if (!res.ok) return res
      const qty = Number(quantity)
      setPortfolio(res.portfolio)
      push(`Paper ${side === 'buy' ? 'bought' : 'sold'} ${qty} ${symbol}`, `Filled at $${fmt(price)} · $${fmt(qty * price)}`)
      return { ok: true }
    },
    [portfolio, setPortfolio, push],
  )

  // One point per calendar day; the latest reading wins.
  const recordEquity = useCallback(
    (value) => {
      if (!(value > 0)) return
      const d = new Date().toLocaleDateString('en-CA')
      setEquityHistory((h) => {
        const last = h[h.length - 1]
        if (last?.d === d) return Math.abs(last.v - value) < 0.005 ? h : [...h.slice(0, -1), { d, v: +value.toFixed(2) }]
        return [...h, { d, v: +value.toFixed(2) }].slice(-730)
      })
    },
    [setEquityHistory],
  )

  const resetPortfolio = useCallback(() => {
    setEquityHistory([])
    setPortfolio(freshPortfolio())
    notify('Paper portfolio reset to $100,000')
  }, [setPortfolio, setEquityHistory, notify])

  const addAlert = useCallback(
    ({ symbol, direction, price }) => {
      if (!(Number(price) > 0) || Number(price) > LIMITS.maxPrice) return notify('That alert price is out of range')
      if (alerts.length >= LIMITS.maxAlerts) return notify(`You can keep ${LIMITS.maxAlerts} alerts. Delete one to add another`)
      // Checked against the latest list, so a double tap can't save the same alert twice.
      setAlerts((all) =>
        all.some((a) => !a.triggered && a.symbol === symbol && a.direction === direction && a.price === Number(price))
          ? all
          : [{ id: uid('a'), symbol, direction, price: Number(price), createdAt: Date.now(), triggered: false }, ...all],
      )
      notify(`Alert set: ${symbol} ${direction} $${fmt(price)}`)
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission().catch(() => {})
    },
    [alerts, setAlerts, notify],
  )
  const removeAlert = useCallback(
    (id) => {
      const gone = alerts.find((a) => a.id === id)
      if (!gone) return
      setAlerts((all) => all.filter((a) => a.id !== id))
      notify('Alert deleted', { label: 'Undo', run: () => setAlerts((all) => (all.some((a) => a.id === id) ? all : [gone, ...all])) })
    },
    [alerts, setAlerts, notify],
  )

  const alertsRef = useRef(alerts)
  useEffect(() => {
    alertsRef.current = alerts
  }, [alerts])
  // The icon's badge clears once the app is looked at.
  useEffect(() => {
    const clear = () => !document.hidden && navigator.clearAppBadge?.().catch(() => {})
    clear()
    document.addEventListener('visibilitychange', clear)
    return () => document.removeEventListener('visibilitychange', clear)
  }, [])

  useEffect(() => {
    const check = async () => {
      const active = alertsRef.current.filter((a) => !a.triggered)
      if (!active.length) return
      const symbols = [...new Set(active.map((a) => a.symbol))]
      let quotes
      try {
        quotes = await api.quotes(symbols)
      } catch {
        return
      }
      const fired = firedAlerts(active, quotes)
      if (!fired.length) return
      setAlerts((all) => all.map((a) => (fired.some((f) => f.id === a.id) ? { ...a, triggered: true, triggeredAt: Date.now() } : a)))
      for (const a of fired) {
        const p = quotes[a.symbol].price
        const title = `${a.symbol} is ${a.direction} $${fmt(a.price)}`
        push(title, `Now $${fmt(p)}`)
        notify(title)
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
          showSystemNotification(title, `Now $${fmt(p)}`, a.id)
          navigator.setAppBadge?.(fired.length).catch(() => {})
        }
      }
    }
    check()
    const id = setInterval(check, 60e3)
    return () => clearInterval(id)
  }, [setAlerts, push, notify])

  return {
    watchlist,
    toggleWatch,
    portfolio,
    executeTrade,
    resetPortfolio,
    equityHistory,
    recordEquity,
    alerts,
    addAlert,
    removeAlert,
    notifications,
    setNotifications,
  }
}
