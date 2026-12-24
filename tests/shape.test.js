import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanRows, sameShape } from '../src/lib/storage.js'
import { freshPortfolio } from '../src/lib/trading.js'

test('saved data of the wrong shape falls back instead of crashing', () => {
  for (const junk of [5, 'nope', null, { a: 1 }, true]) assert.deepEqual(sameShape(junk, []), [])
  assert.deepEqual(sameShape([1, null, 2], []), [1, 2])
  const fresh = freshPortfolio()
  for (const junk of ['nope', null, [], 7]) assert.equal(sameShape(junk, fresh), fresh)
  const half = sameShape({ cash: 'lots', positions: null }, fresh)
  assert.equal(half.cash, fresh.cash)
  assert.deepEqual(half.positions, {})
  assert.deepEqual(half.trades, [])
})

test('good saved data is left alone', () => {
  const p = { cash: 5, positions: { NVDA: { quantity: 1, avgCost: 2 } }, trades: [{ id: 't' }], createdAt: 1 }
  assert.deepEqual(sameShape(p, freshPortfolio()), p)
  const rows = [{ id: 'a' }]
  assert.equal(sameShape(rows, []), rows)
})

test('broken rows are dropped and good ones kept', () => {
  assert.deepEqual(cleanRows('watchlist', [1, {}, '', 'NVDA']), ['NVDA'])
  assert.deepEqual(cleanRows('alerts', [{}, { id: 'q', symbol: 'NVDA', price: 'x', direction: 'above' }]), [])
  const p = cleanRows('portfolio', { cash: 1, positions: { A: null, B: {}, C: { quantity: 1, avgCost: 2 } }, trades: [null, {}] })
  assert.deepEqual(Object.keys(p.positions), ['C'])
  assert.deepEqual(p.trades, [])
  const [chat] = cleanRows('chats', [{}, { id: 'z', messages: [null, {}, { role: 'assistant' }, { role: 'user', text: 'hi' }] }])
  assert.equal(chat.title, 'Untitled chat')
  assert.equal(chat.messages.length, 1)
})
