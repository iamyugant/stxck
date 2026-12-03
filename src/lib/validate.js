// Input rules shared by every form, so the UI, the order logic and the tests agree on one set of limits.
// Pure functions only: each check returns { ok, error } and an empty error means "nothing to say yet".
import { fmt, fmtQty } from './format.js'

export const LIMITS = {
  name: 80,
  email: 254,
  password: 200, // the server rejects anything longer
  message: 12000, // the server truncates anything longer
  title: 80,
  search: 80,
  palette: 500,
  files: 6,
  maxShares: 1_000_000,
  minUsd: 1,
  maxUsd: 1_000_000_000, // the simulator's server-side ceiling
  maxPrice: 1_000_000,
  maxAlerts: 50,
  maxWatchlist: 50,
}

/**
 * Keep only a well-formed decimal while typing: digits and one dot, bounded integer and fraction length,
 * no leading zeros. "1.2.3" -> "1.2", "007" -> "7", "." -> "0.", pasted "1,234.5678" -> "1234.56".
 */
export function cleanDecimal(raw, { int = 9, dec = 2 } = {}) {
  const s = String(raw ?? '').replace(/[^\d.]/g, '')
  const dot = s.indexOf('.')
  const whole = (dot === -1 ? s : s.slice(0, dot)).replace(/^0+(?=\d)/, '').slice(0, int)
  if (dot === -1 || dec === 0) return whole
  return `${whole || '0'}.${s.slice(dot + 1).replace(/\./g, '').slice(0, dec)}`
}

const none = { ok: false, error: '' }
const bad = (error) => ({ ok: false, error })

/**
 * Check a market order as it is typed. `amount` is the raw field text, in shares or dollars.
 * Returns the resolved share count and total as well, so the ticket never recomputes them.
 */
export function checkOrder({ side, mode, amount, price, cash, held, symbol }) {
  const out = (r) => ({ shares: 0, total: 0, ...r })
  if (!amount || amount === '.' || amount === '0.') return out(none)
  const n = Number(amount)
  if (!Number.isFinite(n) || n < 0) return out(bad('Enter an amount greater than zero'))
  if (n === 0) return out(none) // "0", "0.0": the user is mid-way through typing, so stay quiet (the button is still disabled)
  if (mode === 'dollars' && n < LIMITS.minUsd) return out(bad(`The minimum order is $${LIMITS.minUsd}`))
  if (mode === 'dollars' && n > LIMITS.maxUsd) return out(bad(`Orders are limited to $${fmt(LIMITS.maxUsd, 0)}`))
  if (!price) return out(none) // the quote is still loading, which is not the user's mistake

  // A dollar amount buys the shares it can afford, rounded down, so the order never costs more than was typed.
  const shares = mode === 'shares' ? +n.toFixed(6) : Math.floor((n / price) * 1e6) / 1e6
  if (shares < 0.000001) return out(bad('That amount is too small to buy'))
  if (shares > LIMITS.maxShares) return out(bad(`Orders are limited to ${fmt(LIMITS.maxShares, 0)} shares`))
  const total = shares * price
  const base = { shares, total }

  if (side === 'buy' && total > cash + 1e-6) {
    return { ...base, ...bad(`Not enough buying power: this needs $${fmt(total)} and you have $${fmt(cash)}`) }
  }
  if (side === 'sell') {
    if (!(held > 1e-9)) return { ...base, ...bad(`You don't hold any ${symbol}`) }
    if (shares > held + 1e-9) return { ...base, ...bad(`You hold ${fmtQty(held)} ${symbol}`) }
  }
  return { ...base, ok: true, error: '' }
}

/** Check a price-alert level against the live price, the user's existing alerts and the alert cap. */
export function checkAlert({ raw, direction, price, symbol, alerts = [] }) {
  if (!raw || raw === '0.') return none
  const target = Number(raw)
  if (target === 0) return none // mid-typing, as in the order ticket: stay quiet while the button stays disabled
  if (!Number.isFinite(target) || target < 0) return bad('Enter a price above zero')
  if (target > LIMITS.maxPrice) return bad(`Prices go up to $${fmt(LIMITS.maxPrice, 0)}`)
  if (alerts.length >= LIMITS.maxAlerts) return bad(`You can keep ${LIMITS.maxAlerts} alerts. Delete one to add another`)
  if (price) {
    if (direction === 'above' && target <= price) return bad(`Pick a level above the current price ($${fmt(price)})`)
    if (direction === 'below' && target >= price) return bad(`Pick a level below the current price ($${fmt(price)})`)
  }
  if (alerts.some((a) => a.symbol === symbol && a.direction === direction && !a.triggered && a.price === target)) {
    return bad('You already have this alert')
  }
  return { ok: true, error: '' }
}

/** Check a simulator amount in dollars. */
export function checkSimAmount(raw) {
  if (!raw || raw === '0.') return bad('Enter an amount to invest')
  const n = Number(raw)
  if (!Number.isFinite(n) || n < LIMITS.minUsd) return bad(`The minimum is $${LIMITS.minUsd}`)
  if (n > LIMITS.maxUsd) return bad(`The maximum is $${fmt(LIMITS.maxUsd, 0)}`)
  return { ok: true, error: '' }
}

/** Check a display name or chat title: trimmed, non-empty, bounded, no control characters. */
export function checkText(raw, { max = LIMITS.name, label = 'a name' } = {}) {
  // eslint-disable-next-line no-control-regex
  const v = String(raw ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim()
  if (!v) return { ok: false, error: `Enter ${label}`, value: '' }
  if (v.length > max) return { ok: false, error: `Keep it to ${max} characters or fewer`, value: v }
  return { ok: true, error: '', value: v }
}

/** Validate a ticker typed by hand: letters, digits and . - ^ = only, up to 15 characters. */
export const isTicker = (s) => /^[\^A-Za-z0-9.=-]{1,15}$/.test(String(s).trim())
