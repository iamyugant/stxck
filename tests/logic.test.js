import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyTrade, firedAlerts, freshPortfolio } from '../src/lib/trading.js'
import { SAMPLES, thin } from '../src/lib/thin.js'
import { parseIntent } from '../src/lib/analyst.js'
import { avatarHue } from '../src/lib/avatarHue.js'
import { checkAlert, checkOrder, checkSimAmount, checkText, cleanDecimal, isTicker, LIMITS } from '../src/lib/validate.js'
import { returnsFrom, seriesStats } from '../server/yahoo.js'
import { runTool, shortName, TOOLS } from '../server/tools.js'

test('paper trading: buy averages cost, sell realizes P&L, guards overdraft and oversell', () => {
  let p = freshPortfolio()
  let r = applyTrade(p, { symbol: 'NVDA', side: 'buy', quantity: 10, price: 100 }, 1)
  assert.ok(r.ok)
  p = r.portfolio
  r = applyTrade(p, { symbol: 'NVDA', side: 'buy', quantity: 10, price: 200 }, 2)
  p = r.portfolio
  assert.equal(p.positions.NVDA.quantity, 20)
  assert.equal(p.positions.NVDA.avgCost, 150)
  assert.equal(p.cash, 100000 - 3000)

  r = applyTrade(p, { symbol: 'NVDA', side: 'sell', quantity: 5, price: 170 }, 3)
  assert.ok(r.ok)
  assert.equal(r.portfolio.trades[0].realized, 100)
  assert.equal(r.portfolio.positions.NVDA.quantity, 15)

  assert.equal(applyTrade(p, { symbol: 'NVDA', side: 'sell', quantity: 50, price: 170 }).ok, false)
  assert.equal(applyTrade(p, { symbol: 'AAPL', side: 'buy', quantity: 1e6, price: 200 }).ok, false)
  assert.equal(applyTrade(p, { symbol: 'AAPL', side: 'buy', quantity: -1, price: 200 }).ok, false)

  r = applyTrade(p, { symbol: 'NVDA', side: 'sell', quantity: 20, price: 150 }, 4)
  assert.equal(r.portfolio.positions.NVDA, undefined)
  assert.equal(r.portfolio.cash, 100000)
})

test('demo intent parsing', () => {
  assert.deepEqual(parseIntent('Could you please help me share analysis for Nvidia this week?'), { kind: 'analysis', symbol: 'NVDA', period: 'week' })
  assert.equal(parseIntent("Break down Apple's financial health").kind, 'health')
  assert.deepEqual(parseIntent('Compare NVDA vs AMD').symbols, ['NVDA', 'AMD'])
  assert.equal(parseIntent("Analyze today's market sentiment").kind, 'sentiment')
  assert.equal(parseIntent('Suggest a better diversification strategy').kind, 'diversify')
  assert.equal(parseIntent('hello there').kind, 'unknown')
  assert.equal(parseIntent('What if I invested $5,000 in MSFT').amount, 5000)
})

test('series statistics: return, drawdown, volatility', () => {
  const day = 86400e3
  const pts = [100, 110, 90, 120].map((v, i) => ({ t: i * day, v }))
  const s = seriesStats(pts)
  assert.equal(s.returnPct, 20)
  assert.equal(s.high, 120)
  assert.equal(s.low, 90)
  assert.ok(Math.abs(s.maxDrawdownPct - ((90 - 110) / 110) * 100) < 1e-9)
  assert.ok(s.annualizedVolatilityPct > 0)
})

test('returnsFrom uses the last close before Jan 1 for YTD', () => {
  const pts = [
    { t: Date.UTC(2021, 5, 1), v: 50 },
    { t: Date.UTC(2025, 8, 1), v: 80 },
    { t: Date.UTC(2025, 11, 31), v: 100 },
    { t: Date.UTC(2026, 5, 1), v: 120 },
  ]
  const r = returnsFrom(pts)
  assert.equal(r.ytd, 20)
  assert.equal(r.y5, 140)
})

test('tool definitions are valid and sorted; bad input is rejected without network', async () => {
  const names = TOOLS.map((t) => t.name)
  assert.deepEqual(names, [...names].sort())
  for (const t of TOOLS) {
    assert.equal(t.input_schema.type, 'object')
    assert.ok(t.description.length > 20)
  }
  const bad = await runTool('get_stock_snapshot', { symbol: '<script>' })
  assert.equal(bad.isError, true)
  const unknown = await runTool('drop_tables', {})
  assert.equal(unknown.isError, true)
  const missing = await runTool('compare_performance', { symbols: [] })
  assert.equal(missing.isError, true)
})

test('shortName strips corporate suffixes', () => {
  assert.equal(shortName('NVIDIA Corporation'), 'Nvidia')
  assert.equal(shortName('Apple Inc.'), 'Apple')
  assert.equal(shortName('Microsoft Corporation'), 'Microsoft')
})

import { marketStatus } from '../src/lib/marketHours.js'
import { chatToMarkdown } from '../src/lib/exportChat.js'

test('market hours: sessions, weekends and holidays in New York time', () => {
  // 2026-09-18 is a Friday; EDT is UTC-4.
  const at = (iso) => marketStatus(new Date(iso))
  assert.equal(at('2026-09-18T14:00:00Z').state, 'open') // 10:00 ET
  assert.equal(at('2026-09-18T14:00:00Z').detail, 'Closes in 6h 0m')
  assert.equal(at('2026-09-18T12:00:00Z').state, 'pre') // 08:00 ET
  assert.equal(at('2026-09-18T21:30:00Z').state, 'after') // 17:30 ET
  assert.equal(at('2026-09-19T02:00:00Z').state, 'closed') // 22:00 ET Friday
  const sat = at('2026-09-19T15:00:00Z')
  assert.equal(sat.state, 'closed')
  assert.match(sat.detail, /Mon 9:30 AM/)
  const labor = at('2026-09-07T15:00:00Z') // Labor Day
  assert.equal(labor.label, 'Market holiday')
  assert.match(labor.detail, /tomorrow 9:30 AM/)
})

test('chat export renders messages, cards and sources as Markdown', () => {
  const md = chatToMarkdown({
    title: 'NVDA week',
    messages: [
      { role: 'user', text: 'How did Nvidia do?' },
      {
        role: 'assistant',
        parts: [
          { type: 'card', card: { type: 'stock', quote: { symbol: 'NVDA', price: 222.27, changePct: 1.34, low52: 164.27, high52: 236.54 } } },
          { type: 'text', text: 'Up on the week.' },
        ],
        sources: [{ title: 'Yahoo Finance', url: 'https://finance.yahoo.com/quote/NVDA' }],
      },
    ],
  })
  assert.match(md, /^# NVDA week/)
  assert.match(md, /\*\*You:\*\* How did Nvidia do\?/)
  assert.match(md, /\*\*NVDA\*\* \$222\.27 \(\+1\.34% today\)/)
  assert.match(md, /- \[Yahoo Finance\]\(https:\/\/finance\.yahoo\.com\/quote\/NVDA\)/)
})

test('price alerts fire once, on the right side of the level', () => {
  const above = { id: 'a1', symbol: 'NVDA', direction: 'above', price: 100, triggered: false }
  const below = { id: 'a2', symbol: 'AMD', direction: 'below', price: 50, triggered: false }
  const alerts = [above, below]

  assert.deepEqual(firedAlerts(alerts, { NVDA: { price: 99.99 }, AMD: { price: 50.01 } }), [])
  assert.deepEqual(firedAlerts(alerts, { NVDA: { price: 100 } }).map((a) => a.id), ['a1'], 'fires exactly at the level')
  assert.deepEqual(firedAlerts(alerts, { NVDA: { price: 120 }, AMD: { price: 10 } }).map((a) => a.id), ['a1', 'a2'])

  // A quote that failed to load must not fire anything.
  assert.deepEqual(firedAlerts(alerts, {}), [])
  assert.deepEqual(firedAlerts(alerts, { NVDA: { price: null } }), [])

  // Already-triggered alerts never fire again.
  assert.deepEqual(firedAlerts([{ ...above, triggered: true }], { NVDA: { price: 999 } }), [])
})

test('thin keeps the first and last point and leaves short series alone', () => {
  const short = Array.from({ length: SAMPLES }, (_, i) => ({ t: i, v: i }))
  assert.equal(thin(short), short, 'at or under the cap is returned as is')

  const long = Array.from({ length: 390 }, (_, i) => ({ t: i, v: 100 + i }))
  const out = thin(long)
  assert.equal(out.length, SAMPLES)
  assert.deepEqual(out[0], long[0])
  assert.deepEqual(out.at(-1), long.at(-1), 'the latest price survives')
  assert.ok(out.every((p, i) => i === 0 || p.t > out[i - 1].t), 'order is kept, no duplicates')

  assert.equal(thin(undefined), undefined)
  assert.deepEqual(thin({}), {}, 'a non-array is passed through, not expanded')
})

test('demo compare: a question about "competitors" for one company expands to its peers', () => {
  assert.deepEqual(parseIntent('How does NVDA compare to its closest competitors?').symbols, ['NVDA', 'AMD', 'AVGO', 'INTC'])
  assert.deepEqual(parseIntent('Compare NVDA vs AMD').symbols, ['NVDA', 'AMD'], 'named companies are never replaced')
  assert.deepEqual(parseIntent('Compare Zzzq to its peers').kind, 'unknown', 'no symbol, no compare')
})

test('cleanDecimal keeps one well-formed bounded number while typing', () => {
  assert.equal(cleanDecimal('1.2.'), '1.2', 'typing a second dot changes nothing')
  assert.equal(cleanDecimal('1.2.3'), '1.23', 'a pasted second dot is dropped and the digits are kept')
  assert.equal(cleanDecimal('007'), '7', 'leading zeros go')
  assert.equal(cleanDecimal('.'), '0.', 'a lone dot becomes 0.')
  assert.equal(cleanDecimal('$1,234.5678'), '1234.56', 'pasted money is cleaned and trimmed to cents')
  assert.equal(cleanDecimal('abc'), '')
  assert.equal(cleanDecimal('12345678901234567890', { int: 7 }), '1234567', 'the screenshot case: 40 digits cannot be typed')
  assert.equal(cleanDecimal('1.23456', { dec: 4 }), '1.2345')
  assert.equal(cleanDecimal('5.5', { dec: 0 }), '5', 'whole numbers only when dec is 0')
  assert.equal(cleanDecimal(null), '')
})

test('checkOrder: bounds, buying power and holdings are checked as the user types', () => {
  const base = { side: 'buy', mode: 'shares', price: 100, cash: 1000, held: 0, symbol: 'NVDA' }
  assert.deepEqual(checkOrder({ ...base, amount: '' }), { ok: false, error: '', shares: 0, total: 0 }, 'empty is quiet, not an error')
  assert.equal(checkOrder({ ...base, amount: '.' }).error, '')
  for (const typing of ['0', '0.', '0.0', '0.00']) {
    const r = checkOrder({ ...base, amount: typing })
    assert.ok(!r.ok && r.error === '', `"${typing}" is mid-typing: not allowed, but no error yet`)
  }
  assert.equal(checkOrder({ ...base, amount: '-5' }).error, 'Enter an amount greater than zero')
  assert.equal(checkOrder({ ...base, amount: '5' }).ok, true)
  assert.equal(checkOrder({ ...base, amount: '10' }).ok, true, 'exactly all the cash is allowed')
  assert.match(checkOrder({ ...base, amount: '11' }).error, /Not enough buying power/)
  assert.match(checkOrder({ ...base, amount: '9999999' }).error, /Orders are limited to 1,000,000 shares/)
  assert.equal(checkOrder({ ...base, amount: '5', price: undefined }).error, '', 'a loading quote is not the user’s mistake')

  const usd = { ...base, mode: 'dollars' }
  assert.equal(checkOrder({ ...usd, amount: '0.5' }).error, 'The minimum order is $1')
  const o = checkOrder({ ...usd, amount: '250' })
  assert.ok(o.ok && o.shares === 2.5 && o.total === 250)
  assert.match(checkOrder({ ...usd, amount: '2000' }).error, /Not enough buying power/)
  // Spending exactly all the cash at an awkward price must be accepted, not rejected by a rounding sliver.
  for (const px of [151.72, 33.33, 0.37, 1234.567]) {
    const all = checkOrder({ ...usd, price: px, cash: 100000, amount: '100000.00' })
    assert.ok(all.ok && all.total <= 100000, `all cash at $${px}: ${all.error}`)
  }

  const sell = { ...base, side: 'sell', held: 3 }
  assert.equal(checkOrder({ ...sell, amount: '3' }).ok, true)
  assert.equal(checkOrder({ ...sell, amount: '4' }).error, 'You hold 3 NVDA')
  assert.equal(checkOrder({ ...sell, held: 0, amount: '1' }).error, "You don't hold any NVDA")
})

test('trading refuses non-finite and oversized orders even if the UI is bypassed', () => {
  const p = freshPortfolio()
  assert.equal(applyTrade(p, { symbol: 'NVDA', side: 'buy', quantity: Infinity, price: 10 }).ok, false)
  assert.equal(applyTrade(p, { symbol: 'NVDA', side: 'buy', quantity: 1, price: NaN }).ok, false)
  assert.match(applyTrade(p, { symbol: 'NVDA', side: 'buy', quantity: 2e6, price: 0.01 }).error, /limited to 1,000,000/)
})

test('checkAlert: sensible level, right side of the price, no duplicates, capped', () => {
  const a = { raw: '110', direction: 'above', price: 100, symbol: 'NVDA', alerts: [] }
  assert.equal(checkAlert(a).ok, true)
  assert.equal(checkAlert({ ...a, raw: '' }).error, '', 'empty is quiet')
  assert.deepEqual(checkAlert({ ...a, raw: '0' }), { ok: false, error: '' }, 'zero is mid-typing: blocked, but quiet')
  assert.equal(checkAlert({ ...a, raw: '-3' }).error, 'Enter a price above zero')
  assert.match(checkAlert({ ...a, raw: '90' }).error, /above the current price/)
  assert.match(checkAlert({ ...a, direction: 'below', raw: '110' }).error, /below the current price/)
  assert.match(checkAlert({ ...a, raw: '99999999' }).error, /Prices go up to/)
  assert.equal(checkAlert({ ...a, alerts: [{ symbol: 'NVDA', direction: 'above', price: 110 }] }).error, 'You already have this alert')
  assert.equal(checkAlert({ ...a, alerts: [{ symbol: 'AAPL', direction: 'above', price: 110 }] }).ok, true, 'other tickers do not clash')
  assert.match(checkAlert({ ...a, alerts: Array.from({ length: LIMITS.maxAlerts }, (_, i) => ({ symbol: 'X', direction: 'above', price: i + 1 })) }).error, /keep 50 alerts/)
})

test('checkSimAmount and checkText bound what can be submitted', () => {
  assert.equal(checkSimAmount('').ok, false)
  assert.equal(checkSimAmount('0.5').error, 'The minimum is $1')
  assert.equal(checkSimAmount('10000').ok, true)
  assert.match(checkSimAmount('99999999999').error, /maximum/)
  assert.deepEqual(checkText('  Ada  '), { ok: true, error: '', value: 'Ada' })
  assert.equal(checkText('   ', { label: 'your name' }).error, 'Enter your name')
  assert.equal(checkText('x'.repeat(81)).ok, false)
  assert.equal(checkText('A\u0000da').value, 'Ada', 'control characters are stripped')
  assert.equal(isTicker('BRK-B'), true)
  assert.equal(isTicker('DROP TABLE'), false)
})

test('avatar hues stay in the blue range: not teal (price up), not purple', () => {
  for (const seed of ['NVDA', 'AAPL', 'a@b.co', 'Zz', 'MSFT', 'DIS', 'x']) {
    const h = avatarHue(seed)
    assert.ok(h >= 198 && h <= 230, `${seed} -> ${h}`)
  }
})
