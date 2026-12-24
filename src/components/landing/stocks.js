// The four companies the landing page can preview. The server serves figures for these only.
export const COMPANIES = { NVDA: 'Nvidia', AAPL: 'Apple', GOOG: 'Alphabet', AMZN: 'Amazon' }
export const STOCKS = Object.keys(COMPANIES)

export function priceOf(tape, symbol) {
  return tape.find((t) => t.symbol === symbol || (symbol === 'GOOG' && t.symbol === 'GOOGL'))
}
