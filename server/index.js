import express from 'express'
import compression from 'compression'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import { aiEnabled, MODEL, resetClient, runAgent } from './agent.js'
import { PUBLIC_SYMBOLS, publicCompany } from './company.js'
import { chart, fundamentals, mapLimit, quote, RANGES, search } from './yahoo.js'
import { compareRows, marketOverview, shortName, spark, stockCard } from './tools.js'
import { simulate } from './simulate.js'
import { chatBudget, cleanContext, MAX_ATTACHED_TEXT } from './limits.js'
import { attachUser, authRouter, requireAuth, sameOrigin } from './auth.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const isProd = process.env.NODE_ENV === 'production'
const PORT = Number(process.env.PORT) || 5173

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1)
// SSE must not be buffered by compression.
app.use(compression({ filter: (req, res) => !/^\/api\/chat\/?$/i.test(req.path) && compression.filter(req, res) }))
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)')
  if (isProd) {
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://api.fontshare.com",
        "font-src 'self' https://api.fontshare.com https://cdn.fontshare.com data:",
        "img-src 'self' data: blob:",
        "connect-src 'self'",
        "worker-src 'self'",
        "manifest-src 'self'",
        "frame-ancestors 'self'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
    )
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }
  next()
})
// Only chat takes attachments. Its large parser sits on the route, behind the login check and rate limit.
const smallBody = express.json({ limit: '100kb' })
app.use('/api', (req, res, next) => (req.method === 'POST' && /^\/chat\/?$/i.test(req.path) ? next() : smallBody(req, res, next)))

const SYMBOL_RE = /^[\^A-Za-z0-9.=-]{1,15}$/
const sym = (s) => (SYMBOL_RE.test(s || '') ? s.toUpperCase() : null)
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    res.status(err.status && err.status < 500 ? err.status : 502).json({ error: err.message || 'Upstream error' })
  })
const bySymbol = (fn) =>
  wrap(async (req, res) => {
    const s = sym(req.params.symbol)
    if (!s) return res.status(400).json({ error: 'Invalid symbol' })
    res.json(await fn(s))
  })

const hits = new Map()
function rateLimit(limit, windowMs) {
  return (req, res, next) => {
    // Keyed on the route pattern, not the typed URL: /api/Chat and /api/chat/ are the same route.
    const key = `${req.user?.id || req.ip}:${limit}:${req.route?.path ?? req.baseUrl.toLowerCase()}`
    const now = Date.now()
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs)
    if (arr.length >= limit) {
      res.setHeader('Retry-After', Math.ceil((windowMs - (now - arr[0])) / 1000))
      return res.status(429).json({ error: 'Too many requests. Please wait a moment.' })
    }
    arr.push(now)
    hits.set(key, arr)
    next()
  }
}
setInterval(() => {
  const now = Date.now()
  for (const [k, v] of hits) if (!v.some((t) => now - t < 600e3)) hits.delete(k)
}, 60e3).unref()

app.use('/api', attachUser, sameOrigin)
app.get('/api/health', (req, res) => res.json({ ok: true, ai: aiEnabled(), model: aiEnabled() ? MODEL : null }))
// Every page load asks who is signed in, so that question has its own, looser limit than sign-in attempts.
const sessionLimit = rateLimit(600, 60e3)
const authLimit = rateLimit(60, 60e3)
app.use('/api/auth', (req, res, next) => (req.method === 'GET' && req.path === '/me' ? sessionLimit : authLimit)(req, res, next), authRouter)

// Public ticker tape for the landing page (fixed symbol list, cached upstream).
const TAPE = ['^GSPC', '^IXIC', '^DJI', 'NVDA', 'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'META', 'TSLA', 'AVGO', 'JPM']
app.get(
  '/api/public/tape',
  rateLimit(60, 60e3),
  wrap(async (req, res) => {
    const out = await mapLimit(TAPE, 6, async (s) => {
      const { quote: q } = await quote(s)
      const label = { '^GSPC': 'S&P 500', '^IXIC': 'Nasdaq', '^DJI': 'Dow' }[s]
      return { symbol: s, name: label || shortName(q.name), price: q.price, changePct: q.changePct }
    })
    res.setHeader('Cache-Control', 'public, max-age=30')
    res.json(out.filter((o) => !o.error))
  }),
)

app.get(
  '/api/public/company/:symbol',
  rateLimit(60, 60e3),
  wrap(async (req, res) => {
    const s = sym(req.params.symbol)
    if (!PUBLIC_SYMBOLS.includes(s)) return res.status(404).json({ error: 'Not found' })
    const card = await publicCompany(s)
    res.setHeader('Cache-Control', 'public, max-age=60')
    res.json(card)
  }),
)

app.use('/api', (req, res, next) => (req.path === '/' || req.path.startsWith('/public') ? next() : requireAuth(req, res, next)))

app.get(
  '/api/search',
  rateLimit(120, 60e3),
  wrap(async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 80)
    if (!q) return res.json({ quotes: [], news: [] })
    res.json(await search(q))
  }),
)

app.get('/api/stock/:symbol', rateLimit(120, 60e3), bySymbol(stockCard))
app.get('/api/fundamentals/:symbol', rateLimit(120, 60e3), bySymbol(fundamentals))

app.get(
  '/api/series/:symbol',
  rateLimit(240, 60e3),
  wrap(async (req, res) => {
    const s = sym(req.params.symbol)
    const tf = String(req.query.tf || '1D')
    if (!s || !RANGES[tf]) return res.status(400).json({ error: 'Invalid symbol or timeframe' })
    const { meta, points } = await chart(s, tf)
    const base = tf === '1D' ? (meta.chartPreviousClose ?? points[0].v) : points[0].v
    res.json({ points: points.map(({ t, v }) => ({ t, v })), base, name: meta.longName || meta.shortName || s })
  }),
)

app.get(
  '/api/quotes',
  rateLimit(120, 60e3),
  wrap(async (req, res) => {
    const list = String(req.query.symbols || '')
      .split(',')
      .map(sym)
      .filter(Boolean)
      .slice(0, 60)
    const out = await mapLimit(list, 6, async (s) => {
      const { quote: q, points } = await quote(s)
      return {
        symbol: s,
        name: shortName(q.name),
        fullName: q.name,
        price: q.price,
        change: q.change,
        changePct: q.changePct,
        volume: q.volume,
        spark: spark(points),
        live: true,
      }
    })
    res.json(Object.fromEntries(out.map((o, i) => [list[i], o])))
  }),
)

app.get('/api/market', rateLimit(60, 60e3), wrap(async (req, res) => res.json(await marketOverview())))

app.get(
  '/api/compare',
  rateLimit(60, 60e3),
  wrap(async (req, res) => {
    const list = String(req.query.symbols || '').split(',').map(sym).filter(Boolean).slice(0, 4)
    if (!list.length) return res.status(400).json({ error: 'No symbols' })
    res.json({ rows: await compareRows(list, req.query.benchmark !== '0') })
  }),
)

app.post(
  '/api/simulate',
  rateLimit(60, 60e3),
  wrap(async (req, res) => {
    const s = sym(req.body?.symbol)
    const amount = Number(req.body?.amount)
    const years = Math.round(Number(req.body?.years))
    if (!s || !(amount > 0 && amount <= 1e9) || !(years >= 1 && years <= 10)) {
      return res.status(400).json({ error: 'Invalid simulation input' })
    }
    res.json(await simulate({ symbol: s, amount, years }))
  }),
)

// Large caps with static, GICS-style sector labels.
const SCREENER_UNIVERSE = [
  ['AAPL', 'Apple', 'Technology'], ['MSFT', 'Microsoft', 'Technology'], ['NVDA', 'Nvidia', 'Technology'],
  ['AVGO', 'Broadcom', 'Technology'], ['ORCL', 'Oracle', 'Technology'], ['AMD', 'AMD', 'Technology'],
  ['CRM', 'Salesforce', 'Technology'], ['ADBE', 'Adobe', 'Technology'], ['INTC', 'Intel', 'Technology'],
  ['GOOGL', 'Alphabet', 'Communication'], ['META', 'Meta Platforms', 'Communication'], ['NFLX', 'Netflix', 'Communication'],
  ['DIS', 'Disney', 'Communication'], ['AMZN', 'Amazon', 'Consumer Disc.'], ['TSLA', 'Tesla', 'Consumer Disc.'],
  ['HD', 'Home Depot', 'Consumer Disc.'], ['MCD', "McDonald's", 'Consumer Disc.'], ['NKE', 'Nike', 'Consumer Disc.'],
  ['WMT', 'Walmart', 'Consumer Staples'], ['COST', 'Costco', 'Consumer Staples'], ['PG', 'Procter & Gamble', 'Consumer Staples'],
  ['KO', 'Coca-Cola', 'Consumer Staples'], ['JPM', 'JPMorgan Chase', 'Financial'], ['BAC', 'Bank of America', 'Financial'],
  ['V', 'Visa', 'Financial'], ['MA', 'Mastercard', 'Financial'], ['GS', 'Goldman Sachs', 'Financial'],
  ['BRK-B', 'Berkshire Hathaway', 'Financial'], ['LLY', 'Eli Lilly', 'Healthcare'], ['UNH', 'UnitedHealth', 'Healthcare'],
  ['JNJ', 'Johnson & Johnson', 'Healthcare'], ['ABBV', 'AbbVie', 'Healthcare'], ['MRK', 'Merck', 'Healthcare'],
  ['PFE', 'Pfizer', 'Healthcare'], ['XOM', 'Exxon Mobil', 'Energy'], ['CVX', 'Chevron', 'Energy'],
  ['CAT', 'Caterpillar', 'Industrials'], ['GE', 'GE Aerospace', 'Industrials'], ['BA', 'Boeing', 'Industrials'],
  ['NEE', 'NextEra Energy', 'Utilities'], ['PLD', 'Prologis', 'Real Estate'], ['LIN', 'Linde', 'Materials'],
].map(([symbol, name, sector]) => ({ symbol, name, sector }))

// Every visitor sees the same 42 rows, so build them once a minute and share the in-flight request.
// Without this each screener open costs ~84 Yahoo calls, and concurrent opens repeat them.
const SCREENER_TTL = 60e3
let screener = { at: 0, pending: null }

function loadScreener() {
  if (screener.pending && Date.now() - screener.at < SCREENER_TTL) return screener.pending
  const pending = buildScreener().catch((err) => {
    if (screener.pending === pending) screener = { at: 0, pending: null }
    throw err
  })
  screener = { at: Date.now(), pending }
  return pending
}

async function buildScreener() {
  const rows = await mapLimit(SCREENER_UNIVERSE, 8, async (u) => {
    const { quote: q } = await quote(u.symbol)
    const ytd = await chart(u.symbol, 'YTD').catch(() => null)
    const first = ytd?.points?.[0]?.v
    // About 30 points is enough for a row-sized trend line; the last one is always kept.
    const points = ytd?.points || []
    const step = Math.ceil(points.length / 30) || 1
    const spark = points.filter((_, i) => i % step === 0 || i === points.length - 1).map((p) => p.v)
    return {
      ...u,
      price: q.price,
      changePct: q.changePct,
      volume: q.volume,
      high52: q.high52,
      low52: q.low52,
      spark,
      ytdPct: first ? ((q.price - first) / first) * 100 : null,
      offHighPct: q.high52 ? ((q.price - q.high52) / q.high52) * 100 : null,
    }
  })
  return { rows: rows.filter((r) => !r.error), asOf: Date.now() }
}

app.get(
  '/api/screener',
  rateLimit(30, 60e3),
  wrap(async (req, res) => {
    res.json(await loadScreener())
  }),
)

const MAX_MESSAGE = 12000

/** Prior turns from the client: only well-formed user/assistant text, the latest 40, each bounded. */
function cleanTranscript(transcript) {
  if (!Array.isArray(transcript)) return []
  return transcript
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
    .slice(-40)
    .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_MESSAGE) }))
}

const ALLOWED_MEDIA = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf'])

function buildUserContent(text, files) {
  const blocks = []
  let textLeft = MAX_ATTACHED_TEXT
  for (const f of (Array.isArray(files) ? files : []).slice(0, 6)) {
    if (!f?.data || typeof f.data !== 'string') continue
    const name = String(f.name || 'file').slice(0, 120)
    if (f.kind === 'text') {
      const body = f.data.slice(0, textLeft)
      textLeft -= body.length
      blocks.push({ type: 'text', text: `Attached file "${name}":\n\n${body}` })
    } else if (ALLOWED_MEDIA.has(f.mediaType)) {
      blocks.push(
        f.mediaType === 'application/pdf'
          ? { type: 'document', title: name, source: { type: 'base64', media_type: f.mediaType, data: f.data } }
          : { type: 'image', source: { type: 'base64', media_type: f.mediaType, data: f.data } },
      )
    }
  }
  blocks.push({ type: 'text', text: String(text).slice(0, 12000) })
  return blocks
}

const budget = chatBudget()

app.post('/api/chat', rateLimit(20, 5 * 60e3), express.json({ limit: '25mb' }), async (req, res) => {
  if (!aiEnabled()) return res.status(503).json({ error: 'AI is not configured', demo: true })
  const { conversationId, text, files, transcript, context, settings } = req.body || {}
  if (!text || typeof text !== 'string' || !/^[\w-]{6,64}$/.test(conversationId || '')) {
    return res.status(400).json({ error: 'Invalid request' })
  }
  if (!text.trim()) return res.status(400).json({ error: 'Type a question first' })
  if (text.length > MAX_MESSAGE) return res.status(413).json({ error: `That message is too long. The limit is ${MAX_MESSAGE.toLocaleString('en-US')} characters.` })
  const history = cleanTranscript(transcript)
  const slot = budget.take(req.user.id)
  if (slot.error) return res.status(429).json({ error: slot.error })

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  const controller = new AbortController()
  res.on('close', () => controller.abort())
  const emit = (event, data) => {
    if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
  }
  const ping = setInterval(() => {
    if (!res.writableEnded) res.write(': ping\n\n')
  }, 15e3)

  try {
    await runAgent({
      conversationId: `${req.user.id}:${conversationId}`,
      userContent: buildUserContent(text, files),
      transcript: history,
      context: cleanContext(context),
      settings: {
        model: String(settings?.model || 'Stxck 2o'),
        deep: Boolean(settings?.deep),
        web: Boolean(settings?.web),
      },
      emit,
      signal: controller.signal,
    })
  } catch (err) {
    if (!controller.signal.aborted) {
      console.error('[chat]', err?.status || '', err?.message)
      const status = err?.status
      emit('error', {
        message:
          status === 401
            ? 'The AI key is invalid. Check ANTHROPIC_API_KEY on the server.'
            : status === 429
              ? 'Stxck is busy right now. Try again in a moment.'
              : status === 529 || status >= 500
                ? 'The AI service is temporarily overloaded. Try again shortly.'
                : 'Something went wrong while generating the answer.',
      })
    }
  } finally {
    clearInterval(ping)
    slot.release()
    res.end()
  }
})

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }))
app.use('/api', (err, req, res, next) => {
  if (res.headersSent) return next(err)
  const status = err.status || 500
  if (status >= 500) console.error('[api]', err.message)
  const error = status === 413 ? 'That request is too large. Try smaller or fewer attachments.' : status >= 500 ? 'Something went wrong. Try again.' : 'Invalid request'
  res.status(status).json({ error })
})

if (isProd) {
  const dist = path.join(root, 'dist')
  // Only the built files are named by their contents. The rest, the service worker above all, must be rechecked.
  app.use(
    express.static(dist, {
      index: false,
      setHeaders: (res, file) =>
        res.setHeader('Cache-Control', file.startsWith(path.join(dist, 'assets') + path.sep) ? 'public, max-age=31536000, immutable' : 'no-cache'),
    }),
  )
  app.get('/{*splat}', (req, res) => res.sendFile(path.join(dist, 'index.html'), { maxAge: 0 }))
  // A half-typed or truncated link ("%E0%A4%A") can't be decoded. Open the app rather than a bare error page.
  app.use((err, req, res, next) => {
    if (err instanceof URIError && req.method === 'GET' && !req.url.startsWith('/api')) return res.sendFile(path.join(dist, 'index.html'), { maxAge: 0 })
    next(err)
  })
} else {
  const { createServer } = await import('vite')
  const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'spa' })
  app.use(vite.middlewares)
}

process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err))

// Dev convenience: pick up edits to .env (e.g. a newly added API key) without a restart.
if (!isProd) {
  const envFile = path.join(root, '.env')
  let timer = 0
  const reload = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      let text = ''
      try {
        text = fs.readFileSync(envFile, 'utf8')
      } catch {
        return
      }
      const before = aiEnabled()
      for (const line of text.split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
        if (!m) continue
        const value = m[2].replace(/^(['"])(.*)\1$/, '$2')
        if (value) process.env[m[1]] = value
        else delete process.env[m[1]]
      }
      resetClient()
      if (aiEnabled() !== before) console.log(`[env] .env reloaded — AI ${aiEnabled() ? `enabled (${MODEL})` : 'disabled (demo mode)'}`)
    }, 150)
  }
  fs.watchFile(envFile, { interval: 1000 }, reload)
}

const server = app.listen(PORT, () => {
  console.log(`Stxck running on http://localhost:${PORT}  (AI: ${aiEnabled() ? MODEL : 'demo mode — set ANTHROPIC_API_KEY'})`)
})

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 5000).unref()
  })
}
