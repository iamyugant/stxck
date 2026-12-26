<p align="center">
  <img src="docs/banner.svg" alt="Stxck, your stock analyst" width="100%" />
</p>

<p align="center">
  <b>An AI stock analyst you can talk to.</b><br />
  Ask about any company or the market. Stxck pulls live prices, fundamentals and news, explains what matters with sources,<br />
  and lets you act on it with a watchlist, price alerts, a simulator and a $100,000 paper portfolio.
</p>

<p align="center">
  <img alt="Node" src="https://img.shields.io/badge/node-%E2%89%A522.9-32c6b7?style=flat-square&labelColor=0c1522" />
  <img alt="React" src="https://img.shields.io/badge/react-19-0a84ff?style=flat-square&labelColor=0c1522" />
  <img alt="Vite" src="https://img.shields.io/badge/vite-8-ff6b35?style=flat-square&labelColor=0c1522" />
  <img alt="Express" src="https://img.shields.io/badge/express-5-f5f7fa?style=flat-square&labelColor=101828" />
  <img alt="Claude" src="https://img.shields.io/badge/AI-Claude%20Opus%205-0a84ff?style=flat-square&labelColor=0c1522" />
  <img alt="Tests" src="https://img.shields.io/badge/tests-43%20passing-32c6b7?style=flat-square&labelColor=0c1522" />
</p>

<p align="center">
  <a href="https://stxck.onrender.com"><b>▶ Open the live app at stxck.onrender.com</b></a>
  <br /><sub>Free hosting: the first visit after a quiet spell takes about 30 seconds to wake up.</sub>
  <br /><br />
  <a href="https://render.com/deploy?repo=https://github.com/iamyugant/stxck"><img src="https://render.com/images/deploy-to-render-button.svg" alt="Deploy to Render" /></a>
</p>

> **Research and education only, not investment advice.** Paper trades use virtual money; no brokerage is connected. Market data may be delayed.

---

## Contents

1. [Screenshots](#screenshots)
2. [Highlights](#highlights)
3. [Quick start](#quick-start)
4. [A two-minute tour](#a-two-minute-tour)
5. [Install on your phone](#install-on-your-phone)
6. [Configuration](#configuration)
7. [Feature reference](#feature-reference)
8. [Keyboard shortcuts](#keyboard-shortcuts)
9. [Tech stack](#tech-stack)
10. [Architecture](#architecture)
11. [The AI analyst](#the-ai-analyst)
12. [API reference](#api-reference)
13. [Data model and storage](#data-model-and-storage)
14. [Design system](#design-system)
15. [Security](#security)
16. [Testing](#testing)
17. [Deployment](#deployment)
18. [Troubleshooting](#troubleshooting)
19. [Project history (agile log)](#project-history-agile-log)
20. [Limitations and roadmap](#limitations-and-roadmap)
21. [Contributing](#contributing)

---

## Screenshots

The figures in these screenshots are sample data, not market data.

<table>
  <tr>
    <td colspan="2"><img src="docs/screenshots/landing.jpg" alt="Landing page with live ticker tape and animated product preview" /><br /><sub><b>Landing page</b>: live ticker tape, and real figures with the case for and against four companies.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/app-home.jpg" alt="App home with insight rail" /><br /><sub><b>Home</b>: ask box, indexes, paper portfolio, watchlist, sectors and alerts.</sub></td>
    <td width="50%"><img src="docs/screenshots/chat-analysis.jpg" alt="Stock analysis card with chart and summary rail" /><br /><sub><b>Analysis</b>: interactive price card, key stats and the Summary rail.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/chat-answer.jpg" alt="Streamed answer with sources, actions and follow-ups" /><br /><sub><b>Answer</b>: streamed text, sources, one-tap actions and “Ask next”.</sub></td>
    <td width="50%"><img src="docs/screenshots/command-palette.jpg" alt="Command palette" /><br /><sub><b>⌘K palette</b>: recent chats, pages, actions and live ticker search with analyze and trade shortcuts.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/screener.jpg" alt="Screener with preset views, sector filters and 52-week range bars" /><br /><sub><b>Screener</b>: 42 large caps, preset views, sector filters, sorting and comparison.</sub></td>
    <td width="50%"><img src="docs/screenshots/portfolio.jpg" alt="Paper portfolio" /><br /><sub><b>Paper portfolio</b>: equity, day P&amp;L, performance, positions and alerts.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/signup.jpg" alt="Sign up screen" /><br /><sub><b>Sign up</b>: inline validation, password rules that tick off as you type and a live brand panel.</sub></td>
    <td width="50%">
      <img src="docs/screenshots/mobile-landing.jpg" alt="Mobile landing" width="48%" />
      <img src="docs/screenshots/mobile-home.jpg" alt="Mobile app" width="48%" /><br />
      <sub><b>Mobile</b>: full-bleed layout, slide-out menu, bottom-sheet modals.</sub>
    </td>
  </tr>
</table>

---

## Highlights

- **Conversational research with receipts.** A Claude agent calls 11 market tools and shows every step, card and source it used.
- **Live market data everywhere.** Quotes, 8-timeframe charts, fundamentals, sector ETFs and a screener, all live.
- **Act on insight.** Watchlist, price alerts, a backtest simulator and paper trading, reachable from any answer.
- **Made for phones too.** Installs as an app, with sheets you can drag, a chat bar docked above the keyboard and layouts checked down to 320px.
- **Built like a product.** Accounts, onboarding, a ⌘K palette, a market-hours indicator, offline and session-expiry states, and designed loading, empty and error states.
- **Works without an AI key.** Demo mode keeps the whole UI and live data running on templated answers.
- **Secure by default.** scrypt passwords, signed HttpOnly cookies, strict CSP, rate limits and zod validation.

---

## Quick start

**Requirements:** Node.js 22.9+ (24 recommended) and npm.

```bash
git clone https://github.com/iamyugant/stxck.git
cd stxck
npm install
cp .env.example .env       # optional: add ANTHROPIC_API_KEY for full AI answers
npm run dev                # → http://localhost:5173
```

Create an account, choose your investing style and a starter watchlist, and ask your first question.

> **Demo mode.** Without `ANTHROPIC_API_KEY`, Stxck answers structured questions from templates: a company ("How did Nvidia do this week?"), comparisons ("Compare NVDA vs AMD"), simulations ("What if I invested $5,000 in MSFT"), market mood and diversification. It still uses live data. A **Demo mode** badge appears in the top bar. Add a key to `.env` at any time: the dev server picks it up within about a second, and the app switches over without a reload.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Express API + Vite with hot reload, on one port |
| `npm run build` | Production frontend build into `dist/` |
| `npm start` | Production server: serves `dist/` and the API |
| `npm run preview` | Build, then start the production server |
| `npm test` | Test suite (`node:test`), 43 tests |
| `npm run lint` | oxlint |

---

## A two-minute tour

1. **Sign up** at `/signup`. Onboarding asks how you invest (long-term, active, income or learning) and seeds your watchlist, then offers a first question. Or skip to **Home**: portfolio, watchlist, indexes, sectors, alerts and recent chats, with a three-step getting-started list.
2. **Ask** "How did Nvidia do this week?" A step appears ("Pulling NVDA price action…"), then a price card with chart and stats, a streamed explanation, its sources and action buttons.
3. **Act.** Tap **Add to Watchlist**, **Simulate** (backtest $10k), **Compare**, or **Buy Nvidia** to open a paper-trade ticket.
4. **Go deeper.** Pick one of the **Ask next** questions, or open the **NVDA Summary** rail for returns vs the S&P 500 and earnings trends.
5. **Explore.** Press **⌘K**, type "apple" and hit Enter for its stock page: chart, the case for and against, your position, fundamentals and news. Open **Screener** and pick the Gainers view, or **Portfolio** to see P&L and set price alerts.
6. **Pick up later.** **History** keeps every chat, grouped by date, filterable by company, pinnable and exportable as Markdown.

---

## Install on your phone

Stxck is a progressive web app, so it installs from the browser with no app store. It needs an HTTPS address (the Render deployment below, or your own).

- **iPhone or iPad:** open it in Safari, tap **Share**, then **Add to Home Screen**.
- **Android:** open it in Chrome and tap **Install** on the Home screen card, or in Settings.
- **Desktop:** use the install button in Chrome's or Edge's address bar.

Installed, it opens full screen and you can:

| Gesture | Does |
| --- | --- |
| Drag a sheet down by its header | Close it |
| Slide the button on an order | Place the paper trade |
| Pull down on Home or Screener | Reload market data |
| Swipe the side menu left | Close it |

The app keeps a fixed scale: pinching doesn't zoom it, and fields use 16px text so iOS doesn't zoom in when you type. To read it larger, use your device's screen magnifier.

Without a connection the app still opens. Prices and answers come back when you reconnect; nothing from `/api` is cached.

---

## Configuration

Environment variables are read from `.env` (loaded automatically; hot-reloaded in development).

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | For AI answers | — | Enables the Claude analyst. Without it, demo mode. |
| `STXCK_MODEL` | No | `claude-opus-5` | Claude model used by the analyst (`NERVE_MODEL` still honoured). |
| `SESSION_SECRET` | Production | auto-generated | HMAC secret for session cookies. Auto-generated into `DATA_DIR` if unset. |
| `DATA_DIR` | No | `./data` | Holds `users.json` and the generated secret. Mount a volume in production. |
| `APP_URL` | Production | Render's URL on Render | Public address used in password-reset links. Without it, production sends no reset links. |
| `CHAT_DAILY_PER_USER` | No | `100` | AI questions per user per day. |
| `CHAT_DAILY_TOTAL` | No | `1000` | AI questions per day across all users. |
| `RESEND_API_KEY` | No | — | Sends password-reset emails via Resend. |
| `MAIL_FROM` | With Resend | — | Sender, e.g. `Stxck <no-reply@yourdomain.com>`. |
| `PORT` | No | `5173` | HTTP port. |
| `NODE_ENV` | No | — | `production` enables static hosting, CSP, HSTS and secure cookies. |

Without an email provider, reset links are printed to the server log. In development they're also shown on the "Check your inbox" screen.

---

## Feature reference

### Conversation
| | |
| --- | --- |
| **Streaming answers** | Word-by-word text, a live tool timeline, cards inserted where results arrive, and a blinking caret while writing. |
| **Cards** | Price (8 timeframes, split up/down colouring, last-price label, tooltip), stats grid, comparison table, fundamentals, market overview, simulation. |
| **Sources** | A "N sources" pill expands into a numbered list of links. |
| **Ask next** | Three follow-up questions after stock answers. |
| **Actions** | Watchlist, Simulate, Compare, Buy (paper). The agent can also add to the watchlist, set alerts or open a trade ticket, but only when asked. |
| **Controls** | Stop, retry on error, copy, thumbs up/down, jump to latest. |
| **Modes** | Stxck 2o / mini / Reasoning (medium / low / high effort), Web search, Deep Research. |
| **Input** | Multi-line composer, image/PDF/CSV/TXT/JSON attachments, voice dictation. |

### Market
| | |
| --- | --- |
| **Insight rail** | Live watchlist with price-tick flashes, a 7-day trend card (least-squares fit, labelled as not a forecast), sector ETF YTD bars. |
| **Summary rail** | Appears after an analysis: YTD / 1Y / 5Y vs S&P 500, EPS actual vs estimate, revenue vs earnings. |
| **Screener** | Large US stocks with preset views (gainers, losers, near the 52-week high, watchlist), sector filters, year-to-date trend lines, a 52-week range bar and side-by-side comparison of up to four. |
| **Stock page** | `/app/stock/:symbol`. Chart, key stats, the case for and against (from fetched figures only), your position, fundamentals, news, and quick actions (ask, simulate, trade). |
| **Market status** | Pre-market / open / after hours / closed / holiday, with a countdown. |

### Portfolio and alerts
| | |
| --- | --- |
| **Paper trading** | Market orders at live quotes, in shares or dollars; average-cost basis; oversell and overdraft guards. |
| **Portfolio view** | Total equity, today's P&L, buying power, realized P&L, performance chart (daily equity), allocation bar, positions with a Today column, activity log. |
| **Price alerts** | Above/below targets with ±5/10% shortcuts. Checked every minute while open; in-app, bell and desktop notifications; manage everything in Portfolio. |
| **Simulator** | Lump-sum backtest (1 to 10 years): value path, CAGR, max drawdown, volatility, and a 10th to 90th percentile projection band. |

### Accounts
| | |
| --- | --- |
| **Auth** | Sign up, log in (remember me), forgot and reset password, session-expired notice. |
| **Onboarding** | Investing style → watchlist → summary; skippable. |
| **Settings** | A page of its own: install the app, name, password, log out, delete account; default web/deep modes; desktop notifications; export all data (JSON); erase local data. |
| **History** | Grouped by date, pinned chats, company filters, full-text search, rename, delete, export to Markdown. |

---

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `⌘K` / `Ctrl K` | Open the command palette |
| `/` | Focus the chat composer (from anywhere) |
| `Enter` · `Shift Enter` | Send · new line |
| `↑` `↓` `Enter` | Move and select in the palette, ticker search and menus |
| `Esc` | Close the palette, menus and modals |

---

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| UI | React 19, Vite 8, hand-written CSS on design tokens | Full control over the visual system; no CSS framework to fight. |
| Charts | Recharts + custom SVG charts | Interactive main charts; tiny, fast sparklines. |
| Icons | Phosphor (regular / bold / fill) | One consistent family with weight-based states. |
| PWA | Web app manifest + a small hand-written service worker | Installs from the browser and opens without a connection. |
| Server | Node + Express 5 | One process serves the API, the SSE stream and the SPA (Vite middleware in dev). |
| AI | Anthropic SDK, Claude Opus 5 | Adaptive thinking, tool use, web search, server-side refusal fallback. |
| Validation | zod | Tool inputs and auth payloads. |
| Markdown | marked + DOMPurify | Rich answers, safely sanitized. |
| Market data | Yahoo Finance public endpoints | Quotes, charts, search/news and fundamentals without a paid key. |

---

## Architecture

```
┌────────────────────────── Browser (React SPA) ───────────────────────────┐
│ Root router: / · /login · /signup · /forgot · /reset · /welcome · /app/…  │
│ App shell: TopBar · Nav · Home | Chat | Screener | Stock | Portfolio |    │
│            History | Settings · Insight/Summary rail · Sheets · ⌘K        │
│ State: useChat (SSE, per-frame batching) · useAccount (portfolio, alerts, │
│        watchlist, equity history) → localStorage, scoped per user          │
└──────────────┬──────────────────────────────────────────▲────────────────┘
               │ fetch / POST /api/chat                    │ text/event-stream
┌──────────────▼──────────────────── Express ─────────────┴────────────────┐
│ security headers · compression · attachUser · sameOrigin · rate limits    │
│ /api/auth/*  → auth.js (scrypt, HMAC cookies, reset tokens, users.json)   │
│ /api/*       → requireAuth → data routes → yahoo.js (cache, crumb)        │
│ /api/chat    → agent.js ⇄ Claude (stream) ⇄ tools.js ⇄ yahoo/simulate     │
└──────────────────────────────────────────────────────────────────────────┘
```

```
server/
  index.js      Middleware, auth gate, REST routes, screener universe, SSE chat, static hosting, .env hot reload
  auth.js       Users, scrypt, sessions, reset tokens, reset email (Resend or console), account routes
  agent.js      Agent loop, system prompt, context block, conversation memory
  tools.js      11 tool definitions + executors → { result, card, sources, action }
  yahoo.js      chart · quote · search/news · quoteSummary (crumb) · analytics · cache
  company.js    Real figures for the landing page (fixed symbol list)
  limits.js     Size bounds on client context, attachments and the daily AI budget
  simulate.js   Backtest + projection
src/
  Root.jsx · App.jsx · main.jsx
  lib/          api · auth · router · appRoutes · storage · hooks · useChat · useAccount · usePositions
                trading · validate · analyst (demo) · cases · market · marketHours · fallback (offline snapshot)
                motion · useDrag · useMedia · viewport · install · share · preloadable
                format · exportChat · tape · thin · avatarHue · brandMarks
  components/
                Icon · Logos (mark, loader, company logos) · States (Notice, EmptyState, Skeleton, Spinner)
                Live (Flash, MarketStatus, OfflineBanner) · Modal · Sparkline · SymbolSearch · ErrorBoundary
                InstallCard · PullToRefresh · SlideToConfirm
    shell/      TopBar · Nav (sidebar, account menu, drawer) · Composer · CommandPalette · PixelField
    chat/       Hero · Messages · AnalysisCard (with price chart) · Cards (compare, fundamentals, sim, market)
    rails/      InsightRail (with AI trend card) · SummaryRail · WatchlistCard · SectorList
    views/      Home · Stock · Screener · Portfolio · History · Settings
    modals/     TradeTicket · Simulate · Alert · Upgrade/Cookies
    landing/    Landing · StockStage · Bento · Brand (wordmark, tape)
    auth/       AuthScreens · Fields · Welcome (onboarding)
  styles/       tokens.css · base.css · app.css · site.css · landing.css · product.css
public/         manifest · service worker · icons
tests/          agent · auth · security (real server) · logic · company · motion · shape
docs/           banner.svg · screenshots/
```

---

## The AI analyst

**Loop** (`server/agent.js`). Each user turn streams from Claude with `thinking: adaptive` (summaries shown in the UI), an `effort` level from the chosen model mode, `fallbacks: "default"` (server-side refusal fallback) and a cached system prompt. Tool calls in a turn run **in parallel**; results go back as one `tool_result` message. The loop handles `pause_turn` and `max_tokens`, stops cleanly on refusals, and caps at 10 turns.

**Context.** A second system block carries today's date, your name, investing style, watchlist and paper portfolio, so answers can say "you hold 5 MSFT…".

**Memory.** Full message history, including thinking blocks, is kept on the server per user and conversation for 24 hours. If the server restarts, history is rebuilt from the visible transcript the client sends.

**Tools**

| Tool | Returns | UI |
| --- | --- | --- |
| `get_stock_snapshot` | Price, day/5-day change, ranges, volume, market cap, P/E, EPS, dividend, sector, analyst target, next earnings | Price card + stats |
| `get_price_history` | Return, high/low, max drawdown, annualized volatility for a range | — |
| `get_fundamentals` | Valuation, margins, growth, ROE, cash/debt, FCF, EPS and revenue history, summary | Fundamentals card |
| `compare_performance` | YTD / 1Y / 5Y returns + volatility for ≤4 tickers (+ S&P 500) | Comparison table |
| `get_market_overview` | Indexes + 11 sector ETFs (day and YTD) | Index cards + sector bars |
| `search_ticker` | Symbol matches | — |
| `get_news` | Recent headlines | Sources |
| `simulate_investment` | Backtest + projection | Simulation card |
| `add_to_watchlist` · `set_price_alert` · `propose_paper_trade` | Confirmation | Client action (trade needs user confirmation) |

**Stream protocol** (`POST /api/chat` → `text/event-stream`)

| Event | Payload |
| --- | --- |
| `status` | `{ text }`, e.g. "Thinking", "Searching the web" |
| `thinking` | `{ text }` summarized reasoning delta |
| `tool` | `{ id, name, label, state: start \| running \| done \| error }` |
| `card` | `{ id, card: { type: stock \| compare \| fundamentals \| market \| simulation, … } }` |
| `text` | `{ text }` answer delta |
| `sources` | `{ items: [{ title, url }] }` |
| `action` | `{ type: watch \| alert \| trade, … }` |
| `error` | `{ message }` |
| `done` | `{ usage }` |

Demo mode (`src/lib/analyst.js`) emits the same events in the browser, so both paths share every component.

---

## API reference

All routes are under `/api`. Everything except `health`, `public/*` and the auth entry points needs a session cookie. Errors are `{ "error": "message" }`; validation errors add `fields`.

### Auth

| Method | Route | Body | Notes |
| --- | --- | --- | --- |
| GET | `/auth/me` | — | `{ user \| null }`. Limited to 600 a minute; the other auth routes share 60 a minute. |
| POST | `/auth/signup` | `{ name, email, password, remember? }` | 201 + session cookie. 409 if the email exists. |
| POST | `/auth/login` | `{ email, password, remember? }` | Throttled to 8 failures per 15 minutes per email + IP. |
| POST | `/auth/logout` | `{}` | Clears the cookie. |
| POST | `/auth/forgot` | `{ email }` | Always `{ ok: true }`. Sends a 1-hour reset link. |
| POST | `/auth/reset` | `{ token, password }` | Single-use; signs out other sessions. |
| PATCH | `/auth/me` | `{ name?, onboarded?, interests? }` | Profile update. |
| POST | `/auth/password` | `{ current, next }` | Rotates sessions. |
| DELETE | `/auth/me` | `{ password }` | Deletes the account. |

### Market data

| Method | Route | Description |
| --- | --- | --- |
| GET | `/health` | `{ ok, ai, model }` (public) |
| GET | `/public/tape` | Ticker tape for the landing page (public) |
| GET | `/public/company/:symbol` | Landing page figures for `NVDA`, `AAPL`, `GOOG` or `AMZN` only (public) |
| GET | `/stock/:symbol` | Quote + intraday points + stats + profile + fundamentals |
| GET | `/series/:symbol?tf=1D` | `{ points: [{ t, v }], base, name }`, tf ∈ `1D 5D 1M 6M YTD 1Y 5Y All` |
| GET | `/fundamentals/:symbol` | Normalized quoteSummary |
| GET | `/quotes?symbols=A,B` | Map of quotes with sparklines (≤60) |
| GET | `/market` | `{ indexes, sectors }` |
| GET | `/compare?symbols=A,B&benchmark=1` | `{ rows }` |
| GET | `/search?q=` | `{ quotes, news }` |
| GET | `/screener` | `{ rows, asOf }` |
| POST | `/simulate` | `{ symbol, amount, years }` → backtest + projection |
| POST | `/chat` | `{ conversationId, text, files?, transcript?, context?, settings }` → SSE |

```bash
# Example: sign in and fetch a quote with curl
curl -c jar -H 'content-type: application/json' \
  -d '{"email":"you@example.com","password":"…"}' http://localhost:5173/api/auth/login
curl -b jar "http://localhost:5173/api/quotes?symbols=NVDA,AAPL"
```

---

## Data model and storage

**Server**: `DATA_DIR/users.json` (atomic writes):

```jsonc
{ "id": "uuid", "name": "Ada", "email": "ada@example.com",
  "password": "scrypt$<salt>$<hash>", "sessionVersion": 1,
  "onboarded": true, "interests": ["learning"], "createdAt": 1789791964023,
  "reset": { "hash": "<sha256>", "exp": 1789795564023 } }   // only while a reset is pending
```

**Browser**: `localStorage`, scoped per account as `nerve:u:<userId>:<key>`. The key prefix predates the Stxck rebrand and is kept so existing data carries over.

| Key | Contents |
| --- | --- |
| `chats` | Conversations with UI parts (text, cards, tools, sources) |
| `watchlist` | Ticker symbols |
| `portfolio` | `{ cash, positions: { SYM: { quantity, avgCost, openedAt } }, trades[] }` |
| `alerts` | `{ symbol, direction, price, triggered, triggeredAt }[]` |
| `equityHistory` | One `{ d: YYYY-MM-DD, v }` point per day |
| `notifications`, `prefs` | UI state |

---

## Design system

The brand kit lives in [`brand/`](brand/GUIDELINES.md): logo, palette, icons and usage rules, with the scripts that generate them.

**Brand.** The mark is the x in the name drawn as two price lines crossing: the blue line rises, the coral line falls, and blue passes over coral. It is the case for a stock and the case against it, meeting at one point, which is what Stxck shows. The loader plays the same idea: the two arms arrive from opposite corners, cross, hold and release. Below 32 px the mark switches to a heavier, gapless cut. The logo geometry is generated by `brand/source/build_logo.py` into `src/lib/brandMarks.js`, so the app and the kit stay identical.

| Token | Value | Use |
| --- | --- | --- |
| Electric Blue | `#0A84FF` | Action and selection. Fills carry near-black labels (5.14:1) |
| Action text | `#54A8FF` | Small blue text and icons on dark surfaces |
| Coral Orange | `#FF6B35` | Down, and the single highlight. Never a button |
| Teal | `#32C6B7` | Up |
| Charcoal Blue | `#1D2D44` | Overlays and elevated surfaces; the neutral ramp is built from its hue in OKLCH |
| Ivory / Charcoal Black | `#F5F7FA` / `#121212` | Text; labels on coloured fills |
| Radii | 4 · 6 · 8 · 12 · 16 | Chips → modals |
| Spacing | 4px grid | 4 … 64 |
| Type | Satoshi; 11 → 56px scale | Tabular figures for all numbers |
| Motion | 120 / 200 / 280ms, `cubic-bezier(.2,.8,.2,1)` | `prefers-reduced-motion` respected |

**Principles.** Cards are flat with thin borders; only overlays cast shadows. There's one icon family, and active states switch to the filled weight. Every async surface has a designed loading, empty and error state (`src/components/States.jsx`). On phones, gestures follow the finger, can be interrupted, and settle with springs (`src/lib/motion.js`).

---

## Security

- **Passwords:** scrypt (N=16384) with per-user salt and constant-time comparison; equal timing and message for unknown emails.
- **Sessions:** HMAC-SHA256 signed cookie, `HttpOnly` · `SameSite=Lax` · `Secure` in production. A per-user `sessionVersion` revokes sessions on password change or reset.
- **Reset tokens:** 32 random bytes, stored as SHA-256, 1-hour expiry, single use, generic responses.
- **CSRF:** SameSite cookies plus an Origin check; writes must be JSON.
- **Abuse:** per-user/IP rate limits, login throttling, sign-up throttling.
- **Input:** zod on tools and auth; allowlisted symbol format and timeframes; size caps on attachments, bodies and the context sent to the model; daily AI budgets.
- **Damaged data:** saved browser data of the wrong shape is dropped, and incomplete server replies are treated as failures, so neither can crash a screen.
- **Output:** DOMPurify-sanitized Markdown; external links `noopener noreferrer`.
- **Headers (production):** strict CSP, HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- **Secrets:** `.env` and `data/` are git-ignored.

---

## Testing

```bash
npm test
```

| Suite | Covers |
| --- | --- |
| `tests/agent.test.js` | Agent loop against a fake Claude stream: tool round-trip with `is_error`, request shape (adaptive thinking, effort, fallbacks, cache control, eager tool streaming), session reuse, refusal handling, transcript rebuild. |
| `tests/auth.test.js` | Boots the real server on a temp data dir: protected routes, sign-up validation, duplicates, cookie flags, log-in and log-out, identical errors for unknown emails, hashed-at-rest, cross-site block, reset-token reuse and session revocation, account deletion. |
| `tests/logic.test.js` | Paper-trading rules, series stats and returns, tool schema validation, name normalisation, demo intent parsing, NYSE market hours (weekends and holidays), Markdown export. |
| `tests/security.test.js` | Boots the real server: forged `Host` headers, large bodies, shared rate limits, bounded model context, chat budgets, the public company route. |
| `tests/company.test.js` | Landing page figures: fetched values only, nulls for anything missing, no short history passed off as five years. |
| `tests/motion.test.js` | Flick projection, rubber-banding and spring settling. |
| `tests/shape.test.js` | Damaged saved data: wrong types fall back, broken rows are dropped, good data is untouched. |

Lint with `npm run lint` (oxlint).

---

## Deployment

### Render (one click, free)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/iamyugant/stxck)

`render.yaml` builds the Dockerfile as a free web service with a generated `SESSION_SECRET`. Add `ANTHROPIC_API_KEY` under **Environment** to switch off demo mode. On the free plan the service sleeps after 15 idle minutes (the first request takes about 30 seconds to wake it) and has no persistent disk, so accounts reset on each redeploy. Attach a disk at `/app/data` on a paid plan to keep them.

### Deploy on every push

`.github/workflows/deploy.yml` lints, tests and builds each push to `main`, then asks Render to deploy it. Add `[skip ci]` to a commit message to skip both. Copy the **Deploy Hook** from the Render service's **Settings** and save it in this repository under **Settings → Secrets and variables → Actions** as `RENDER_DEPLOY_HOOK`. Turn Render's **Auto-Deploy** off so a push deploys once, and only after the checks pass.

### Docker

```bash
docker build -t stxck .
docker run -d -p 8080:8080 \
  -v stxck-data:/app/data \
  -e SESSION_SECRET=$(openssl rand -hex 32) \
  -e ANTHROPIC_API_KEY=sk-ant-... \
  stxck
```

The image is multi-stage, runs as the non-root `node` user, and includes a health check on `/api/health`.

### Any Node host

```bash
npm ci && npm run build
NODE_ENV=production APP_URL=https://your.domain SESSION_SECRET=… DATA_DIR=/var/lib/stxck npm start
```

Serve it behind HTTPS (cookies are `Secure` in production) and keep `DATA_DIR` on persistent storage. This is a single-instance design; see [Limitations](#limitations-and-roadmap).

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| "Demo mode" badge / templated answers | Add `ANTHROPIC_API_KEY` to `.env`. It's picked up without a restart in dev; restart in production. |
| Prices show a **Snapshot** tag | Yahoo was unreachable or rate-limited; the app is showing frozen fallback data. It recovers automatically. |
| `429 Too Many Requests` from Yahoo | Handled server-side by sending a minimal user agent. If it persists, wait a minute, since the API caches aggressively. |
| Reset email never arrives | Set `RESEND_API_KEY` and `MAIL_FROM`, or copy the link from the server log. |
| Signed out unexpectedly | Your password was changed or reset elsewhere, or the 24-hour session (without "Keep me signed in") expired. |
| Port already in use | `PORT=5174 npm run dev`. |

---

## Project history (agile log)

Built in short increments. Each sprint closed with tests, lint, a production build and a browser review at phone and desktop widths.

| Sprint | Goal | Delivered |
| --- | --- | --- |
| 0 | Prototype | Pixel-matched chat UI from the design frames and video; live market data |
| 1 | AI backend | Claude agent with market tools, SSE streaming, demo mode |
| 2 | Real functionality | Paper trading, simulator, alerts, screener, charts, history, settings |
| 3 | Launch hardening | Test suite, CSP and security headers, compression, error boundaries, Docker |
| 4 | Accounts | Landing page, auth flows, onboarding, full-screen responsive shell |
| 5 | Design system v2 | Tokens, Phosphor icons, flat cards, designed loading, empty and error states |
| 6A | Speed & navigation | ⌘K palette, `/` shortcut, jump-to-latest, History grouping and export, tab titles |
| 6B | Market awareness & trust | Market-hours pill, price flash, offline banner, session-expired notice, "Ask next" |
| 6C | Portfolio depth | Equity history, Today P&L, alerts manager |
| 6D | Brand | Rebrand to **Stxck**: mark, wordmark, loader, favicon, saved-preference migration |
| 7 | Developer experience | `.env` hot reload and live AI-status detection; README and screenshots |
| 8 | Redesign | New landing page with real company figures; Home, stock pages, answers, screener, auth, history, settings and pop-ups |
| 9 | Phone app | Installable PWA, draggable sheets, slide to confirm, pull to refresh; deploy from GitHub Actions |
| 10 | Hardening | Phone layout fixes; browser runs across screen sizes with long, empty, broken and offline data, plus input, double-tap, interrupted-dialog, keyboard and pinch cases |

**Bugs caught in sprint reviews:**
- a Yahoo 429 on full browser user-agents;
- a Node watch-mode restart loop;
- the production root route returning 404;
- menus layered under content;
- ticker order in comparisons;
- a React state race in paper trades;
- overlapping chart axis labels on phones;
- a false "today" loss on older positions;
- a double-tap race in onboarding;
- damaged saved data or an incomplete reply crashing whole screens;
- a double tap saving the same price alert twice;
- Escape doing nothing while a dialog's code was still loading;
- a rate-limited session check signing people out.

---

## Limitations and roadmap

**Known limitations**
- **Market data:** Yahoo Finance's public endpoints are unofficial and may be delayed, rate-limited or changed. Use a licensed provider for commercial use (swap `server/yahoo.js`).
- **Storage:** accounts are a JSON file (single instance); user data lives in the browser (no cross-device sync).
- **Alerts:** only run while the app is open.
- **Zoom:** pinch-to-zoom is turned off so the app holds its layout, which makes it harder to use for anyone who relies on zooming to read.
- **Phones:** the browser checks use simulated devices; try changes to gestures or the keyboard on a real one.
- **Pro plan:** billing isn't implemented; Upgrade collects a waitlist.

**Roadmap**
- [ ] Postgres for users, plus server-synced chats, portfolios and alerts
- [ ] Background alert worker with email/push delivery
- [ ] Portfolio benchmarking vs S&P 500 and dividend-adjusted returns
- [ ] Watchlist reordering and multiple lists
- [x] Installable PWA that opens offline
- [ ] Billing for Pro (Deep Research quotas, Reasoning model)

---

## Contributing

1. Fork and create a branch: `git checkout -b feat/your-idea`
2. Run `npm run dev`, make changes, and keep them consistent with the tokens and primitives in `src/styles/`.
3. `npm test && npm run lint && npm run build` must pass.
4. Open a pull request describing the change, with before/after screenshots for UI work.

---

<p align="center"><sub>Stxck · research and education only, not investment advice · © 2026</sub></p>
