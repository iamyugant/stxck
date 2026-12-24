import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildCompany } from '../server/company.js'

const DAY = 86400e3
const history = (days, from, to) => ({ points: Array.from({ length: days }, (_, i) => ({ t: i * DAY, v: from + ((to - from) * i) / (days - 1) })) })
const source = {
  quote: async () => ({ quote: { name: 'Apple Inc.', price: 200, changePct: 1.5, high52: 220 } }),
  fundamentals: async () => ({ name: 'Apple Inc.', eps: 8, trailingPE: 25, dividendYield: 0.4 }),
  chart: async (_, tf) => (tf === '1Y' ? history(250, 150, 200) : history(1826, 100, 200)),
}

test('company card carries the fetched figures', async () => {
  const c = await buildCompany('AAPL', source)
  assert.equal(c.price, 200)
  assert.equal(c.pe, 25)
  assert.equal(Math.round(c.returns.y5), 100)
  assert.ok(c.series.length <= 91)
  assert.equal(c.series.at(-1), 200)
})

test('figures that cannot be fetched are null, never filled in', async () => {
  const down = async () => {
    throw new Error('down')
  }
  const c = await buildCompany('AAPL', { quote: source.quote, fundamentals: down, chart: down })
  assert.equal(c.eps, null)
  assert.equal(c.divYield, null)
  assert.equal(c.series, null)
  assert.deepEqual(c.returns, { y1: null, y5: null })
  await assert.rejects(buildCompany('AAPL', { ...source, quote: down }), { status: 503 })
})

test('a short history is not reported as a five-year return', async () => {
  const c = await buildCompany('AAPL', { ...source, chart: async () => history(500, 100, 200) })
  assert.equal(c.returns.y5, null)
  assert.notEqual(c.returns.y1, null)
})
