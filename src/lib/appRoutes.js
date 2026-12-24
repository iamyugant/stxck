// Every screen in the app has its own address, so Back, refresh and shared links work.
const VIEWS = { chat: '/app/chat', screener: '/app/discover', portfolio: '/app/portfolio', history: '/app/history', settings: '/app/settings', home: '/app' }
const SYMBOL_RE = /^[\^A-Za-z0-9.=-]{1,15}$/

export const stockPath = (symbol) => `/app/stock/${encodeURIComponent(symbol)}`
export const pathFor = (view) => VIEWS[view] || '/app'

export function parseRoute(path) {
  const stock = path.match(/^\/app\/stock\/([^/]+)\/?$/)
  if (stock) {
    let symbol = ''
    try {
      symbol = decodeURIComponent(stock[1])
    } catch {
      /* a malformed address falls through to Home */
    }
    if (SYMBOL_RE.test(symbol)) return { view: 'stock', symbol: symbol.toUpperCase() }
  }
  const clean = path.replace(/\/$/, '')
  const view = Object.keys(VIEWS).find((v) => VIEWS[v] === clean)
  return { view: view || 'home', symbol: null }
}
