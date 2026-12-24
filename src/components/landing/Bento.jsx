import Icon, { Trend } from '../Icon.jsx'
import Sparkline from '../Sparkline.jsx'
import { fmt } from '../../lib/format.js'
import { priceOf } from './stocks.js'
import { useCompany } from './useCompany.js'

// One small working picture of each capability. They are illustrations, so screen readers skip them.
function Picture({ kind, tape, apple }) {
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
        {apple?.series && <Sparkline values={apple.series} width={480} height={120} color={apple.series.at(-1) >= apple.series[0] ? 'var(--up)' : 'var(--down)'} strokeWidth={2} area />}
        <div className="pic__frames">
          {['1D', '5D', '1M', '6M', 'YTD', '1Y', '5Y', 'All'].map((f) => (
            <span key={f} className={f === '1Y' ? 'is-on' : ''}>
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
          ['AAPL EPS', apple?.eps != null && `$${fmt(apple.eps)}`],
          ['AAPL P/E', apple?.pe != null && fmt(apple.pe)],
          ['AAPL yield', apple?.divYield != null && `${fmt(apple.divYield)}%`],
        ].map(([k, v]) => (
          <span key={k}>
            <b>{v || (apple === undefined ? '…' : 'n/a')}</b>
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
  if (kind === 'briefcase' && nvda)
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
  if (kind !== 'bell' || !nvda) return null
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
  const apple = useCompany('AAPL')
  return (
    <div className="bento">
      {items.map(([icon, title, body]) => (
        <article key={title} className={`bento__card bento__card--${icon}`}>
          <div aria-hidden="true" className="bento__art">
            <Picture kind={icon} tape={tape} apple={apple} />
          </div>
          <h3>{title}</h3>
          <p>{body}</p>
        </article>
      ))}
    </div>
  )
}
