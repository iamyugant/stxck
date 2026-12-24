import { PROFILES } from '../../lib/fallback.js'

// The price is the live feed's. Everything else comes from the bundled sample data and says so.
export const STOCKS = ['NVDA', 'AAPL', 'GOOG', 'AMZN']

export function priceOf(tape, symbol) {
  const live = tape.find((t) => t.symbol === symbol || (symbol === 'GOOG' && t.symbol === 'GOOGL'))
  return live || { price: PROFILES[symbol].watch.price, changePct: PROFILES[symbol].watch.changePct }
}
