import { useEffect, useState } from 'react'
import Icon, { Trend } from '../Icon.jsx'
import PixelField from '../shell/PixelField.jsx'
import { CompanyLogo } from '../Logos.jsx'
import Sparkline from '../Sparkline.jsx'
import { BrandMark, ProductPreview, TickerTape } from './Brand.jsx'
import { useTape } from '../../lib/tape.js'
import { Link } from '../../lib/router.js'
import { useAuth } from '../../lib/auth.jsx'
import { fmt, fmtPct } from '../../lib/format.js'

const NAV = [
  ['#product', 'Product'],
  ['#how', 'How it works'],
  ['#pricing', 'Pricing'],
  ['#faq', 'FAQ'],
]

const CAPABILITIES = [
  ['chat', 'Conversational research', 'Ask in plain English about a company, a sector or the market. Follow up like you would with an analyst.'],
  ['chart', 'Live price cards', 'Every answer about a stock comes with an interactive chart across eight timeframes and the stats that matter.'],
  ['landmark', 'Fundamentals, decoded', 'Margins, growth, cash and debt, EPS surprises and analyst targets, summarized, not dumped.'],
  ['grid', 'Screener', 'Scan large caps by day move, year-to-date and distance from highs. Filter by sector in one tap.'],
  ['briefcase', 'Paper portfolio', '$100,000 in virtual cash, filled at live prices. See how an idea would have played out.'],
  ['bell', 'Alerts and simulations', 'Get notified when a price crosses your level, or backtest a position in seconds.'],
]

const FAQ = [
  ['Is Stxck financial advice?', 'No. Stxck is a research and education tool. It explains data and trade-offs so you can decide for yourself, and it won’t tell you what you personally should buy or sell.'],
  ['Where does the market data come from?', 'Quotes, charts and fundamentals come from public market-data sources and may be delayed. Every answer lists the tools and sources it used.'],
  ['Do paper trades use real money?', 'Never. Your paper portfolio starts with $100,000 of virtual cash and fills market orders at live prices. No brokerage is connected.'],
  ['What does Deep Research do?', 'It lets the analyst search more sources and think longer before answering. It’s slower, and best for multi-company or “why is this moving” questions.'],
  ['How is my data handled?', 'Chats, watchlist and portfolio are stored on your device and tied to your account. Passwords are salted and hashed; we never store them in plain text.'],
]

function Nav() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const cta = user ? (
    <Link to="/app" className="btn btn--primary btn--sm">
      Open Stxck
    </Link>
  ) : (
    <>
      <Link to="/login" className="btn btn--quiet btn--sm">
        Log in
      </Link>
      <Link to="/signup" className="btn btn--primary btn--sm">
        Sign up
      </Link>
    </>
  )
  return (
    <header className={`site-nav ${scrolled || open ? 'is-scrolled' : ''}`}>
      <div className="site-nav__inner">
        <BrandMark />
        <nav className="site-nav__links" aria-label="Sections">
          {NAV.map(([href, label]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <div className="site-nav__cta">{cta}</div>
        <button className="icon-btn site-nav__burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <Icon name={open ? 'x' : 'menu'} size={18} />
        </button>
      </div>
      {open && (
        <div className="site-nav__sheet" onClick={() => setOpen(false)}>
          {NAV.map(([href, label]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
          <div className="site-nav__sheet-cta">{cta}</div>
        </div>
      )}
    </header>
  )
}

const TRAIL = ['Pulling NVDA and AMD price action', 'Reading NVDA financial statements', 'Scanning headlines for NVDA']
const SOURCES = ['Yahoo Finance', 'Nvidia IR', 'Reuters']

const ALLOC = [
  [34, 'var(--blue)'],
  [22, 'var(--action-text)'],
  [18, 'var(--up)'],
]

function Holdings({ tape }) {
  const rows = ['NVDA', 'AAPL', 'MSFT'].map((s) => tape.find((t) => t.symbol === s)).filter(Boolean)
  return (
    <div className="lp-portfolio">
      <p className="lp-portfolio__label">Paper portfolio</p>
      <p className="lp-portfolio__big">$100,000.00</p>
      <div className="alloc-bar">
        {rows.map((r, i) => (
          <span key={r.symbol} style={{ width: `${ALLOC[i][0]}%`, background: ALLOC[i][1] }} />
        ))}
        {/* What is left is cash. */}
        <span style={{ width: `${100 - ALLOC.slice(0, rows.length).reduce((n, [w]) => n + w, 0)}%`, background: 'var(--gray-600)' }} />
      </div>
      <div>
        {rows.map((r) => (
          <div key={r.symbol} className="lp-holding">
            <CompanyLogo symbol={r.symbol} size={32} />
            <b>{r.symbol}</b>
            <Sparkline values={[3, 4, 3.5, 5, 4.6, 5.4, 5.1, 6, 5.7, 6.4].map((v) => (r.changePct >= 0 ? v : 7 - v))} width={96} height={28} color={r.changePct >= 0 ? 'var(--up)' : 'var(--down)'} />
            <span>${fmt(r.price)}</span>
            <span className={r.changePct >= 0 ? 'is-up' : 'is-down'}>
              <Trend up={r.changePct >= 0} /> {fmtPct(Math.abs(r.changePct)).replace('+', '')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Landing() {
  const { user } = useAuth()
  const tape = useTape()
  const primary = user ? { to: '/app', label: 'Open Stxck' } : { to: '/signup', label: 'Create free account' }
  return (
    <div className="site">
      <Nav />
      <TickerTape tape={tape} />
      <main className="lp">
        <section className="lp-wrap lp-hero">
          <div>
            <h1>
              Ask about any stock.
              <br />
              See every source.
            </h1>
            <p className="lp-lead">Live prices, fundamentals and news, with the case for and against.</p>
            <div className="lp-actions">
              <Link to={primary.to} className="btn btn--primary btn--xl">
                {primary.label}
              </Link>
              {!user && (
                <Link to="/login" className="btn btn--ghost btn--xl">
                  Log in
                </Link>
              )}
            </div>
            <p className="lp-fine">Free to start. No card required.</p>
          </div>
          <ProductPreview tape={tape} bar={false} />
        </section>

        <section className="lp-band">
          <div className="lp-wrap lp-split">
            <div>
              <h2>Answers that show their work.</h2>
              <p className="lp-intro">Every response lists the data tools it called and the sources it read, so you can check the numbers behind the narrative.</p>
            </div>
            <div className="lp-answer">
              <p className="lp-answer__q">Why did Nvidia outperform AMD this quarter?</p>
              <ol className="lp-trail">
                {TRAIL.map((step) => (
                  <li key={step}>
                    <Icon name="checkCircle" size={18} weight="fill" />
                    {step}
                  </li>
                ))}
              </ol>
              <ul className="lp-sources">
                <li>
                  <Icon name="link" size={14} /> <b>6 sources</b>
                </li>
                {SOURCES.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="product" className="lp-wrap lp-section">
          <h2>Research, charts and practice trading in one place.</h2>
          <div className="lp-rows">
            {CAPABILITIES.map(([icon, title, body]) => (
              <article key={title} className="lp-row">
                <h3>
                  <Icon name={icon} size={24} />
                  {title}
                </h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="lp-band">
          <div className="lp-wrap lp-split">
            <div>
              <h2>Practice without the risk.</h2>
              <p className="lp-intro">Turn any answer into a paper trade. Track positions, P&L and allocation at live prices before you put real money anywhere.</p>
            </div>
            <Holdings tape={tape} />
          </div>
        </section>

        <section id="how" className="lp-wrap lp-section">
          <h2>Three steps. No spreadsheets.</h2>
          <ol className="lp-steps">
            {[
              ['Ask', 'Type or dictate a question about a stock, a sector or the whole market.'],
              ['Review', 'Stxck pulls live data and the latest headlines, then explains what matters and why.'],
              ['Act', 'Add it to your watchlist, set an alert, run a simulation or place a paper trade.'],
            ].map(([t, b]) => (
              <li key={t}>
                <h3>{t}</h3>
                <p>{b}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="pricing" className="lp-wrap lp-section">
          <h2>Start free. Upgrade when you need more depth.</h2>
          <div className="lp-plans">
            <div className="lp-plan">
              <h3>Free</h3>
              <p className="lp-plan__price">
                $0<span> / month</span>
              </p>
              <p className="lp-intro">Research and practise with live data.</p>
              <ul>
                {['AI analyst chat', 'Live quotes, charts and fundamentals', 'Screener and sector view', '$100k paper portfolio', 'Price alerts'].map((f) => (
                  <li key={f}>
                    <Icon name="check" size={16} /> {f}
                  </li>
                ))}
              </ul>
              <Link to={user ? '/app' : '/signup'} className="btn btn--primary btn--lg btn--block">
                {user ? 'Open Stxck' : 'Create free account'}
              </Link>
            </div>
            <div className="lp-plan">
              <h3>
                Pro <span className="badge badge--soon">Coming soon</span>
              </h3>
              <p className="lp-plan__price">
                $19<span> / month</span>
              </p>
              <p className="lp-intro">For deeper, longer research sessions.</p>
              <ul>
                {['Everything in Free', 'Unlimited Deep Research', 'Stxck Reasoning model', 'Email alerts in the background', 'Report exports'].map((f) => (
                  <li key={f}>
                    <Icon name="check" size={16} /> {f}
                  </li>
                ))}
              </ul>
              <Link to={user ? '/app' : '/signup'} className="btn btn--ghost btn--lg btn--block">
                Join the waitlist
              </Link>
            </div>
          </div>
        </section>

        <section id="faq" className="lp-wrap lp-section lp-split">
          <h2>Questions, answered.</h2>
          <div className="faq">
            {FAQ.map(([q, a]) => (
              <details key={q} className="faq__item">
                <summary>
                  {q}
                  <Icon name="plus" size={16} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="cta-band">
          <PixelField className="cta-band__pixels" cell={10} intensity={0.6} />
          <div className="lp-wrap cta-band__inner">
            <div>
            <h2>Your next idea deserves a second opinion.</h2>
            <p className="lp-intro">Create a free account and ask Stxck your first question in under a minute.</p>
            </div>
            <div className="lp-actions">
              <Link to={primary.to} className="btn btn--primary btn--xl">
                {primary.label}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-foot">
        <div className="site-foot__inner">
          <div className="site-foot__brand">
            <BrandMark />
            <p>AI stock research with live market data.</p>
          </div>
          <nav aria-label="Footer" className="site-foot__cols">
            <div>
              <p className="muted-label">Product</p>
              <a href="#product">Features</a>
              <a href="#pricing">Pricing</a>
              <a href="#faq">FAQ</a>
            </div>
            <div>
              <p className="muted-label">Account</p>
              <Link to="/login">Log in</Link>
              <Link to="/signup">Sign up</Link>
              <Link to="/forgot">Reset password</Link>
            </div>
          </nav>
        </div>
        <p className="site-foot__legal">
          © {new Date().getFullYear()} Stxck. Stxck provides research and educational content, not investment advice. Market data may be
          delayed. Paper trading uses virtual money.
        </p>
      </footer>
    </div>
  )
}
