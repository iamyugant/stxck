import Icon, { Trend } from '../Icon.jsx'
import Sparkline from '../Sparkline.jsx'
import { PROFILES, sparkSeries } from '../../lib/fallback.js'
import { fmt } from '../../lib/format.js'
import { priceOf } from './stocks.js'

// One small working picture of each capability. They are illustrations, so screen readers skip them.
function Picture({ kind, tape }) {
  const nvda = priceOf(tape, 'NVDA')
  if (kind === 'chat')
    return (
      <div className="pic pic--chat">
        <span>Why is Apple moving today?</span>
        <span>Here is the price action and the latest headlines.</span>
        <span>And compared with Amazon?</span>
      </div>
    )
  if (kind === 'chart')
    return (
      <div className="pic">
        <Sparkline values={sparkSeries('bento-chart', true, 70)} width={480} height={120} color="var(--up)" strokeWidth={2} area />
        <div className="pic__frames">
          {['1D', '5D', '1M', '6M', 'YTD', '1Y', '5Y', 'All'].map((f) => (
            <span key={f} className={f === '1M' ? 'is-on' : ''}>
              {f}
            </span>
          ))}
        </div>
      </div>
    )
  if (kind === 'landmark')
    return (
      <div className="pic pic--figures">
        {[
          ['EPS', `$${fmt(PROFILES.AAPL.stats.eps)}`],
          ['P/E', fmt(PROFILES.AAPL.stats.pe)],
          ['Yield', `${fmt(PROFILES.AAPL.stats.divYield)}%`],
        ].map(([k, v]) => (
          <span key={k}>
            <b>{v}</b>
            {k}
          </span>
        ))}
      </div>
    )
  if (kind === 'grid')
    return (
      <div className="pic pic--heat">
        {tape
          .filter((t) => !t.symbol.startsWith('^'))
          .slice(0, 8)
          .map((t) => (
            <span key={t.symbol} className={t.changePct >= 0 ? 'is-rise' : 'is-fall'}>
              <b>{t.symbol}</b>
              <Trend up={t.changePct >= 0} /> {Math.abs(t.changePct).toFixed(2)}%
            </span>
          ))}
      </div>
    )
  if (kind === 'briefcase')
    return (
      <div className="pic pic--order">
        <span>
          <b>Buy 10 NVDA</b>
          {`$${fmt(nvda.price * 10)}`}
        </span>
        <span>
          Cash left
          <b>{`$${fmt(100000 - nvda.price * 10)}`}</b>
        </span>
      </div>
    )
  return (
    <div className="pic pic--alert">
      <Icon name="bell" size={20} weight="fill" />
      <span>
        <b>NVDA alert set</b>
        Tell me when it crosses ${Math.ceil((nvda.price * 1.05) / 5) * 5}.
      </span>
    </div>
  )
}

export default function Bento({ items, tape }) {
  return (
    <div className="bento">
      {items.map(([icon, title, body]) => (
        <article key={title} className={`bento__card bento__card--${icon}`}>
          <div aria-hidden="true" className="bento__art">
            <Picture kind={icon} tape={tape} />
          </div>
          <h3>{title}</h3>
          <p>{body}</p>
        </article>
      ))}
    </div>
  )
}
