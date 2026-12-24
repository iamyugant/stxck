import { share } from '../../lib/share.js'
import { Link } from '../../lib/router.js'
import { stockPath } from '../../lib/appRoutes.js'
import { useEffect, memo, useMemo, useState } from 'react'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import Icon from '../Icon.jsx'
import AnalysisCard, { StatsGrid } from './AnalysisCard.jsx'
import { CompareCard, FundamentalsCard, MarketCard, SimulationCard } from './Cards.jsx'
import { textOf } from '../../lib/useChat.js'
import ErrorBoundary from '../ErrorBoundary.jsx'
import { LogoLoader } from '../Logos.jsx'
import { Notice, SkeletonText, Spinner } from '../States.jsx'

marked.setOptions({ gfm: true, breaks: false })

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer')
  }
})

// Safe to call on partially streamed text.
function renderMarkdown(text) {
  return DOMPurify.sanitize(marked.parse(text || ''), {
    ALLOWED_TAGS: ['p', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'code', 'pre', 'blockquote', 'h3', 'h4', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'br', 'hr', 'del'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  })
}

export function UserBubble({ msg }) {
  return (
    <div className={`msg-user ${msg.text.length > 140 ? 'is-long' : ''}`}>
      <div className="bubble">
        {msg.files?.length > 0 && (
          <div className="bubble__files">
            {msg.files.map((f) => (
              <span className="file-chip file-chip--static" key={f}>
                <Icon name="paperclip" size={12} />
                <span className="file-chip__name">{f}</span>
              </span>
            ))}
          </div>
        )}
        {msg.text}
      </div>
    </div>
  )
}

function Thinking({ line, thinking, hasTools }) {
  const detail = thinking?.split('\n').filter(Boolean).slice(-1)[0]
  return (
    <div className="thinking" aria-live="polite">
      {!hasTools && (
        <p className="thinking__status">
          <LogoLoader size={18} />
          <span>{line}</span>
        </p>
      )}
      {detail && <p className="thinking__detail">{detail}</p>}
      <div className="thinking__skeleton" aria-hidden="true">
        <SkeletonText lines={3} />
      </div>
    </div>
  )
}

function StepIcon({ state }) {
  if (state === 'done') return <Icon name="checkCircle" size={15} weight="fill" />
  if (state === 'error') return <Icon name="xCircle" size={15} weight="fill" />
  return <Spinner size={12} />
}

function ToolTrail({ tools, streaming }) {
  const [open, setOpen] = useState(false)
  if (!tools?.length) return null
  const failed = tools.filter((t) => t.state === 'error').length
  if (!streaming && !open) {
    return (
      <button className="tool-trail__toggle" onClick={() => setOpen(true)} aria-expanded="false">
        <Icon name={failed ? 'alert' : 'checkCircle'} size={13} weight="fill" style={failed ? { color: 'var(--warn)' } : undefined} />
        {tools.length} {tools.length === 1 ? 'step' : 'steps'}
        {failed ? ` · ${failed} unavailable` : ''}
        <Icon name="chevronDown" size={12} />
      </button>
    )
  }
  return (
    <ul className="tool-trail" aria-label="Analyst steps">
      {tools.map((t) => (
        <li key={t.id} className={`is-${t.state}`}>
          <span className="tool-trail__dot">
            <StepIcon state={t.state} />
          </span>
          {t.label}
          {t.state === 'error' && <span className="muted"> · unavailable</span>}
        </li>
      ))}
      {!streaming && (
        <li>
          <button className="link-btn" onClick={() => setOpen(false)}>
            Hide steps
          </button>
        </li>
      )}
    </ul>
  )
}

const Markdown = memo(function Markdown({ text, caret }) {
  const html = useMemo(() => renderMarkdown(text), [text])
  return <div className={`answer-text md ${caret ? 'has-caret' : ''}`} dangerouslySetInnerHTML={{ __html: html }} />
})

function CardPart({ card, ctx }) {
  if (card.type === 'stock') {
    const sym = card.quote.symbol
    return (
      <div className="reveal stock-part">
        <AnalysisCard
          data={card}
          starred={ctx.watchlist.includes(sym)}
          onStar={() => ctx.onToggleWatch(sym)}
          onAlert={() => ctx.onOpen('alert', { symbol: sym, price: card.quote.price })}
          showChart
        />
        <StatsGrid quote={card.quote} stats={card.stats} />
      </div>
    )
  }
  const body = {
    compare: () => <CompareCard rows={card.rows} />,
    fundamentals: () => <FundamentalsCard data={card.data} />,
    simulation: () => <SimulationCard data={card.data} />,
    market: () => <MarketCard card={card} />,
  }[card.type]
  return body ? <div className="reveal">{body()}</div> : null
}

const SOURCES_SHOWN = 3

function hostOf(url) {
  try {
    const u = new URL(url)
    return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, '') : null
  } catch {
    return null
  }
}

function Sources({ sources }) {
  const [all, setAll] = useState(false)
  const list = (sources || []).map((s) => ({ ...s, host: hostOf(s.url) })).filter((s) => s.host)
  if (!list.length) return null
  const shown = all ? list : list.slice(0, SOURCES_SHOWN)
  return (
    <section className="sources" aria-label="Sources">
      <ol>
        {shown.map((s, i) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              <span className="sources__title">{s.title || s.host}</span>
              <span className="sources__host">
                <b>{i + 1}</b> {s.publisher || s.host}
              </span>
            </a>
          </li>
        ))}
      </ol>
      {list.length > SOURCES_SHOWN && (
        <button type="button" className="link-btn" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer' : `All ${list.length} sources`}
        </button>
      )}
    </section>
  )
}

function Feedback({ text, notify }) {
  const [vote, setVote] = useState(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])
  return (
      <div className="feedback reveal">
        <div className="feedback__group">
          <button
            className="ghost-btn"
            aria-label={copied ? 'Copied' : 'Copy answer'}
            onClick={() =>
              navigator.clipboard?.writeText(text).then(
                () => setCopied(true),
                () => notify('Copy failed'),
              )
            }
          >
            <Icon name={copied ? 'check' : 'copy'} size={16} />
          </button>
          <button className="ghost-btn" aria-label="Share answer" onClick={() => share({ title: 'Stxck', text: text.replace(/\*\*/g, '') }, notify)}>
            <Icon name="share" size={16} />
          </button>
          <button
            className={`ghost-btn ${vote === 'up' ? 'is-on' : ''}`}
            aria-label="Good response"
            aria-pressed={vote === 'up'}
            onClick={() => {
              setVote(vote === 'up' ? null : 'up')
              if (vote !== 'up') notify('Thanks for the feedback')
            }}
          >
            <Icon name="thumbUp" size={16} />
          </button>
          <button
            className={`ghost-btn ${vote === 'down' ? 'is-on' : ''}`}
            aria-label="Bad response"
            aria-pressed={vote === 'down'}
            onClick={() => {
              setVote(vote === 'down' ? null : 'down')
              if (vote !== 'down') notify('Thanks, we’ll use this to improve')
            }}
          >
            <Icon name="thumbDown" size={16} />
          </button>
        </div>
      </div>
  )
}

function StockActions({ card, ctx }) {
  const sym = card.quote.symbol
  const short = card.profile.short || sym
  const starred = ctx.watchlist.includes(sym)
  return (
    <div className="action-row reveal" style={{ animationDelay: '80ms' }}>
      <button className="action-btn action-btn--buy" onClick={() => ctx.onOpen('trade', { symbol: sym, side: 'buy' })}>
        <Icon name="briefcase" size={16} />
        Buy {short}
      </button>
      <Link className="action-btn" to={stockPath(sym)}>
        <Icon name="chart" size={16} />
        Open {sym}
      </Link>
      <button className={`action-btn ${starred ? 'is-on' : ''}`} onClick={() => ctx.onToggleWatch(sym)} aria-pressed={starred}>
        <Icon name={starred ? 'check' : 'star'} size={16} />
        {starred ? 'In Watchlist' : 'Add to Watchlist'}
      </button>
      <button className="action-btn" onClick={() => ctx.onOpen('simulate', { symbol: sym })}>
        <Icon name="bars" size={16} />
        Simulate
      </button>
      <button className="action-btn" onClick={() => ctx.onSend(`Compare ${sym} with its closest competitors and the S&P 500`)} disabled={ctx.busy}>
        <Icon name="compare" size={16} />
        Compare
      </button>
    </div>
  )
}

// Follow-ups go deeper than the action row instead of repeating it.
function followUpsFor(card) {
  const sym = card.quote.symbol
  const name = card.profile.short || sym
  return [`What are the biggest risks for ${name} right now?`, `Break down ${name}'s financial health`, `How has ${sym} performed over the last 5 years?`]
}

export function AssistantMessage({ msg, ctx, isLast }) {
  const streaming = msg.status === 'streaming'
  const hasContent = msg.parts?.length > 0
  const stockCard = msg.parts?.find((p) => p.type === 'card' && p.card.type === 'stock')?.card
  const lastIdx = (msg.parts?.length || 0) - 1

  return (
    <div className="msg-ai">
      <Sources sources={msg.sources} />
      <ToolTrail tools={msg.tools} streaming={streaming} />
      {!hasContent && streaming && <Thinking line={msg.statusText || 'Thinking'} thinking={msg.thinking} hasTools={msg.tools?.length > 0} />}

      {msg.parts?.map((p, i) =>
        p.type === 'text' ? (
          <Markdown key={i} text={p.text} caret={streaming && i === lastIdx} />
        ) : (
          <ErrorBoundary inline key={p.id + i}>
            <CardPart card={p.card} ctx={ctx} />
          </ErrorBoundary>
        ),
      )}

      {streaming && hasContent && msg.parts[lastIdx].type === 'card' && (
        <p className="thinking__line thinking__line--inline">
          <LogoLoader size={14} />
          {msg.statusText || 'Writing'}
        </p>
      )}

      {msg.status === 'error' && (
        <Notice
          tone="error"
          title="Couldn’t finish this answer"
          action={
            isLast && (
              <button className="btn btn--ghost btn--sm" onClick={ctx.onRetry}>
                <Icon name="refresh" size={14} /> Try again
              </button>
            )
          }
        >
          {msg.error || 'Something went wrong.'}
        </Notice>
      )}
      {msg.status === 'stopped' && (
        <p className="stopped-note">
          <Icon name="stop" size={11} /> Stopped by you
        </p>
      )}

      {(msg.status === 'done' || msg.status === 'stopped') && hasContent && (
        <>
          {stockCard && <StockActions card={stockCard} ctx={ctx} />}
          <Feedback text={textOf(msg)} notify={ctx.notify} />
        </>
      )}
      {msg.status === 'done' && isLast && (msg.chips?.length > 0 || stockCard) && (
        <div className="followups reveal" style={{ animationDelay: '160ms' }}>
          <span className="muted-label">Ask next</span>
          {(msg.chips?.length ? msg.chips : followUpsFor(stockCard)).map((c) => (
            <button key={c} className="followup" onClick={() => ctx.onSend(c)} disabled={ctx.busy}>
              {c}
              <Icon name="arrowUpRight" size={14} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
