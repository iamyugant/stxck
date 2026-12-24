import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { chatBudget, cleanContext } from '../server/limits.js'

const PORT = 5900 + Math.floor(Math.random() * 500)
const BASE = `http://localhost:${PORT}`
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stxck-sec-'))
let proc
let logs = ''
let cookie = ''

const post = (p, body, headers = {}) =>
  fetch(BASE + p, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })

before(async () => {
  proc = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, NODE_ENV: 'production', APP_URL: 'https://stxck.example/', ANTHROPIC_API_KEY: '', ANTHROPIC_AUTH_TOKEN: '', RESEND_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  proc.stdout.on('data', (d) => (logs += d))
  proc.stderr.on('data', (d) => (logs += d))
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) break
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 100))
  }
  const res = await post('/api/auth/signup', { name: 'Sec', email: 'sec@example.com', password: 'password 1234' })
  cookie = res.headers.get('set-cookie').split(';')[0]
})

after(() => {
  proc?.kill()
  fs.rmSync(dataDir, { recursive: true, force: true })
})

test('reset links ignore a forged Host header', async () => {
  // fetch will not send a custom Host, so this goes through node:http.
  await new Promise((resolve, reject) => {
    const req = http.request(
      { port: PORT, path: '/api/auth/forgot', method: 'POST', headers: { host: 'attacker.example', 'content-type': 'application/json' } },
      (res) => res.resume().on('end', resolve),
    )
    req.on('error', reject)
    req.end(JSON.stringify({ email: 'sec@example.com' }))
  })
  for (let i = 0; i < 50 && !logs.includes('/reset?token='); i++) await new Promise((r) => setTimeout(r, 50))
  assert.match(logs, /https:\/\/stxck\.example\/reset\?token=/)
  assert.doesNotMatch(logs, /attacker\.example/)
})

test('only signed-in chat accepts a large body', async () => {
  const big = { email: 'x'.repeat(200_000) }
  assert.equal((await post('/api/auth/login', big)).status, 413)
  assert.equal((await post('/api/chat', big)).status, 401)
  // 503 is demo mode: the body was accepted and reached the handler.
  assert.equal((await post('/api/chat', big, { cookie })).status, 503)
})

test('every spelling of the chat URL shares one rate limit', async () => {
  const paths = ['/api/chat', '/api/Chat', '/api/CHAT/', '/API/chat']
  const statuses = []
  for (let i = 0; i < 24; i++) statuses.push((await post(paths[i % 4], {}, { cookie })).status)
  // One request was used by the test above.
  assert.equal(statuses.filter((s) => s !== 429).length, 19)
})

test('context sent to the model is bounded', () => {
  const c = cleanContext({
    name: 'n'.repeat(1000),
    watchlist: [...Array(500).fill('NVDA'), 'x'.repeat(10_000), { a: 1 }],
    interests: 'not a list',
    portfolio: { cash: 'lots', positions: Array(500).fill({ symbol: 'AAPL', quantity: 1, avgCost: 'y'.repeat(9999) }) },
  })
  assert.equal(c.name.length, 80)
  assert.equal(c.watchlist.length, 100)
  assert.deepEqual(c.interests, [])
  assert.equal(c.portfolio.positions.length, 100)
  assert.ok(JSON.stringify(c).length < 10_000)
})

test('chat budget caps each user, the server and parallel replies', () => {
  let time = Date.parse('2026-01-01T12:00:00Z')
  const budget = chatBudget({ perUser: 2, total: 3, concurrent: 1, now: () => time })
  const first = budget.take('a')
  assert.ok(budget.take('a').error, 'one reply at a time')
  first.release()
  budget.take('a').release()
  assert.ok(budget.take('a').error, 'daily user cap')
  budget.take('b').release()
  assert.ok(budget.take('c').error, 'daily server cap')
  time += 86400e3
  assert.ok(budget.take('a').release)
})

test('the public company route serves only its fixed symbols', async () => {
  for (const s of ['MSFT', 'aapl%2F..', '%5EGSPC']) assert.equal((await fetch(`${BASE}/api/public/company/${s}`)).status, 404)
})
