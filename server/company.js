// Real figures for the landing page's company picker. Public, so the symbol list is fixed.
// A figure that cannot be fetched is null; nothing is ever filled in with sample data.
import * as yahoo from './yahoo.js'

export const PUBLIC_SYMBOLS = ['NVDA', 'AAPL', 'GOOG', 'AMZN']
const BENCHMARK = '^GSPC'
const POINTS = 90

const ok = (p) => p.then((v) => v, () => null)
const num = (v) => (Number.isFinite(v) ? v : null)

function thin(points) {
  const step = Math.max(1, Math.ceil(points.length / POINTS))
  return points.filter((_, i) => i % step === 0 || i === points.length - 1).map((p) => p.v)
}

// Less than about five years of history would pass off a shorter return as a five-year one.
const coversFiveYears = (points) => points.at(-1).t - points[0].t > 4.8 * 365 * 86400e3

function returns(history) {
  if (!history?.points?.length) return { y1: null, y5: null }
  const r = yahoo.returnsFrom(history.points)
  const age = history.points.at(-1).t - history.points[0].t
  return { y1: age > 360 * 86400e3 ? num(r.y1) : null, y5: coversFiveYears(history.points) ? num(r.y5) : null }
}

export async function buildCompany(symbol, source = yahoo) {
  const [live, f, year, five, bench] = await Promise.all([
    ok(source.quote(symbol)),
    ok(source.fundamentals(symbol)),
    ok(source.chart(symbol, '1Y')),
    ok(source.chart(symbol, '5Y')),
    ok(source.chart(BENCHMARK, '5Y')),
  ])
  if (!live) throw Object.assign(new Error('Market data is unavailable right now'), { status: 503 })
  const q = live.quote
  return {
    symbol,
    name: f?.name || q.name,
    price: q.price,
    changePct: q.changePct,
    high52: num(q.high52),
    eps: num(f?.eps),
    pe: num(f?.trailingPE),
    divYield: f ? (num(f.dividendYield) ?? 0) : null,
    returns: returns(five),
    benchmark: returns(bench),
    series: year?.points?.length > 1 ? thin(year.points) : null,
  }
}

// One upstream round per symbol a minute, however many visitors there are. Failures wait it out too,
// so an outage does not turn every page view into five requests to the data source.
const recent = new Map()
export function publicCompany(symbol) {
  const hit = recent.get(symbol)
  if (hit && Date.now() - hit.at < 60e3) return hit.value
  const value = buildCompany(symbol)
  value.catch(() => {})
  recent.set(symbol, { at: Date.now(), value })
  return value
}
