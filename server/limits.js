// Bounds on what one client can make the server hold or send to the model.

const SYMBOL_RE = /^[\^A-Za-z0-9.=-]{1,15}$/
const MAX_TICKERS = 100
export const MAX_ATTACHED_TEXT = 200_000

const isSymbol = (s) => typeof s === 'string' && SYMBOL_RE.test(s)
const finite = (n) => (Number.isFinite(n) ? n : 0)
const strings = (list, max, length) => (Array.isArray(list) ? list.filter((s) => typeof s === 'string').slice(0, max).map((s) => s.slice(0, length)) : [])

/** The client's context goes into the prompt, so every field is rebuilt with a fixed shape and size. */
export function cleanContext(context) {
  const c = context && typeof context === 'object' ? context : {}
  const positions = Array.isArray(c.portfolio?.positions) ? c.portfolio.positions : []
  return {
    name: typeof c.name === 'string' ? c.name.slice(0, 80) : '',
    interests: strings(c.interests, 20, 40),
    watchlist: (Array.isArray(c.watchlist) ? c.watchlist : []).filter(isSymbol).slice(0, MAX_TICKERS),
    portfolio: c.portfolio
      ? {
          cash: finite(c.portfolio.cash),
          positions: positions
            .filter((p) => isSymbol(p?.symbol))
            .slice(0, MAX_TICKERS)
            .map((p) => ({ symbol: p.symbol, quantity: finite(p.quantity), avgCost: finite(p.avgCost) })),
        }
      : undefined,
  }
}

const limit = (name, fallback) => {
  const n = Number(process.env[name])
  return Number.isInteger(n) && n >= 0 && process.env[name] !== '' ? n : fallback
}

/**
 * Caps on AI requests: per user per day, for the whole server per day, and in flight per user.
 * Held in memory, so a restart resets them; a provider spend limit is still the hard stop.
 */
export function chatBudget({
  perUser = limit('CHAT_DAILY_PER_USER', 100),
  total = limit('CHAT_DAILY_TOTAL', 1000),
  concurrent = 3,
  now = Date.now,
} = {}) {
  let day = ''
  let used = new Map()
  let all = 0
  const running = new Map()
  return {
    /** Returns { error } when over a limit, otherwise { release } to call when the reply ends. */
    take(userId) {
      const today = new Date(now()).toISOString().slice(0, 10)
      if (today !== day) {
        day = today
        used = new Map()
        all = 0
      }
      if ((running.get(userId) || 0) >= concurrent) return { error: 'Wait for your other answers to finish first.' }
      if ((used.get(userId) || 0) >= perUser) return { error: 'You’ve reached today’s question limit. It resets at midnight UTC.' }
      if (all >= total) return { error: 'Stxck has reached today’s question limit. It resets at midnight UTC.' }
      used.set(userId, (used.get(userId) || 0) + 1)
      all += 1
      running.set(userId, (running.get(userId) || 0) + 1)
      return {
        release() {
          const n = running.get(userId) - 1
          if (n > 0) running.set(userId, n)
          else running.delete(userId)
        },
      }
    },
  }
}
