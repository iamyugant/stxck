import { useEffect, useState } from 'react'
import { FALLBACK_TAPE } from '../../lib/tape.js'
import { CompanyLogo, Wordmark } from '../Logos.jsx'
import Icon, { Trend } from '../Icon.jsx'
import Sparkline from '../Sparkline.jsx'
import { Link } from '../../lib/router.js'
import { fmt, fmtPct } from '../../lib/format.js'
import { sparkSeries } from '../../lib/fallback.js'

export function BrandMark({ to = '/', size = 28 }) {
  return (
    <Link to={to} className="brandmark" aria-label="Stxck home">
      <Wordmark height={size} />
    </Link>
  )
}

export function TickerTape({ tape }) {
  // Moving content that runs past five seconds needs a way to stop it (WCAG 2.2.2). Hover also pauses.
  const [paused, setPaused] = useState(false)
  const row = tape.map((t) => (
    <span className="tape__item" key={t.symbol}>
      <b>{t.symbol.startsWith('^') ? t.name : t.symbol}</b>
      <span>{fmt(t.price)}</span>
      <span className={t.changePct >= 0 ? 'is-up' : 'is-down'}>{fmtPct(t.changePct)}</span>
    </span>
  ))
  return (
    <div className="tape-wrap">
      <div className={`tape ${paused ? 'is-paused' : ''}`} aria-label="Live market prices">
        <div className="tape__track">
          <div className="tape__row">{row}</div>
          <div className="tape__row" aria-hidden="true">
            {row}
          </div>
        </div>
      </div>
      <button className="tape__pause" aria-pressed={paused} aria-label={paused ? 'Resume ticker' : 'Pause ticker'} onClick={() => setPaused((p) => !p)}>
        <Icon name={paused ? 'play' : 'pause'} size={12} weight="fill" />
      </button>
    </div>
  )
}

const QUESTION = 'How did Nvidia do this week?'

export function ProductPreview({ tape, compact = false, bar = true }) {
  const nvda = tape.find((t) => t.symbol === 'NVDA') || FALLBACK_TAPE.find((t) => t.symbol === 'NVDA')
  const [reduce] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [step, setStep] = useState(reduce ? 4 : 0)
  const [typed, setTyped] = useState(reduce ? QUESTION.length : 0)

  useEffect(() => {
    if (reduce) return
    let cancelled = false
    const timers = []
    const run = () => {
      setStep(0)
      setTyped(0)
      for (let i = 1; i <= QUESTION.length; i++) timers.push(setTimeout(() => !cancelled && setTyped(i), 400 + i * 38))
      const t0 = 400 + QUESTION.length * 38
      timers.push(setTimeout(() => !cancelled && setStep(1), t0 + 300))
      timers.push(setTimeout(() => !cancelled && setStep(2), t0 + 1500))
      timers.push(setTimeout(() => !cancelled && setStep(3), t0 + 2300))
      timers.push(setTimeout(() => !cancelled && setStep(4), t0 + 3100))
      timers.push(setTimeout(() => !cancelled && run(), t0 + 11000))
    }
    run()
    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
    }
  }, [reduce])

  const up = nvda.changePct >= 0
  return (
    <div className={`preview ${compact ? 'preview--compact' : ''}`} aria-hidden="true">
      {bar && (
        <div className="preview__bar">
          <em>stxck.app</em>
        </div>
      )}
      <div className="preview__body">
        {!compact && (
          <div className="preview__rail">
            {['pencil', 'home', 'grid', 'bars', 'briefcase'].map((i, k) => (
              <span key={i} className={k === 1 ? 'is-on' : ''}>
                <Icon name={i} size={14} />
              </span>
            ))}
          </div>
        )}
        <div className="preview__chat">
          {/* Every stage stays mounted and only fades in, so the preview is always its final height and
              nothing beside it moves while the demo plays. The typed line reserves its full width the same way. */}
          <div className="preview__user">
            <span>{QUESTION.slice(0, typed)}</span>
            <span className="preview__ghost">{QUESTION.slice(typed)}</span>
            {typed < QUESTION.length && <i className="preview__caret" />}
          </div>
          <ul className={`tool-trail preview__tools preview__stage ${step >= 1 ? 'is-shown' : ''}`}>
            <li className={step >= 2 ? 'is-done' : ''}>
              <span className="tool-trail__dot">
                {step >= 2 ? <Icon name="checkCircle" size={15} weight="fill" /> : <span className="spin spinner--xs" />}
              </span>
              Pulling NVDA price action and fundamentals
            </li>
          </ul>
          <div className={`preview__card preview__stage ${step >= 2 ? 'is-shown' : ''}`}>
            <div className="preview__card-head">
              <CompanyLogo symbol="NVDA" size={26} />
              <div>
                <small>NVDA · NasdaqGS</small>
                <b>Nvidia Corporation</b>
              </div>
            </div>
            <div className="preview__price">
              {fmt(nvda.price)}
              <span className={up ? 'is-up' : 'is-down'}>
                <Trend up={up} /> {fmtPct(Math.abs(nvda.changePct)).replace('+', '')} today
              </span>
            </div>
            <Sparkline values={sparkSeries('NVDA-preview', up, 60)} width={320} height={64} color={up ? 'var(--up)' : 'var(--down)'} strokeWidth={1.6} />
          </div>
          <p className={`preview__text preview__stage ${step >= 3 ? 'is-shown' : ''}`}>
            Nvidia is trading at <b>${fmt(nvda.price)}</b>, {up ? 'up' : 'down'} {fmt(Math.abs(nvda.changePct))}% today. Data-center demand
            keeps driving revenue growth, while valuation leaves less room for a miss…
          </p>
          <div className={`preview__actions preview__stage ${step >= 4 ? 'is-shown' : ''}`}>
            <span>
              <Icon name="star" size={12} /> Watchlist
            </span>
            <span>
              <Icon name="bars" size={12} /> Simulate
            </span>
            <span className="is-buy">Buy Nvidia</span>
          </div>
        </div>
      </div>
    </div>
  )
}
