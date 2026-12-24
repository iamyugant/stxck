// The case for and against a stock. Each line is written only from a figure that was fetched.
import { fmt } from './format.js'

export function caseFor(c) {
  const pro = []
  const con = []
  for (const [key, span] of [['y1', 'in a year'], ['y5', 'in five years']]) {
    const own = c.returns[key]
    const spx = c.benchmark[key]
    if (own != null && spx != null) (own >= spx ? pro : con).push(`${fmt(own)}% ${span}, against ${fmt(spx)}% for the S&P 500.`)
  }
  if (c.eps != null) (c.eps > 0 ? pro : con).push(c.eps > 0 ? `Earnings of $${fmt(c.eps)} a share.` : `Lost $${fmt(-c.eps)} a share.`)
  if (c.pe != null) con.push(`Priced at ${Math.round(c.pe)} times earnings.`)
  const off = c.high52 ? (1 - c.price / c.high52) * 100 : 0
  if (off > 1) con.push(`${off.toFixed(1)}% below its 52-week high.`)
  return { pro, con }
}
