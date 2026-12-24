import { Fragment, useMemo, useState } from 'react'
import Icon from '../Icon.jsx'
import { textOf } from '../../lib/useChat.js'
import { downloadChat } from '../../lib/exportChat.js'
import { EmptyState } from '../States.jsx'
import { CompanyLogo } from '../Logos.jsx'
import SwipeRow from '../SwipeRow.jsx'

// The companies a conversation actually showed figures for, taken from its cards.
function symbolsOf(chat) {
  const found = chat.messages.flatMap((m) =>
    (m.parts || []).flatMap(({ card }) => {
      if (!card) return []
      return [card.quote?.symbol, card.data?.symbol, ...(card.rows || []).map((r) => r.symbol)]
    }),
  )
  return [...new Set(found.filter((s) => s && !s.startsWith('^')))]
}

function bucket(ts) {
  const day = 86400e3
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  if (ts >= start.getTime()) return 'Today'
  if (ts >= start.getTime() - day) return 'Yesterday'
  if (ts >= start.getTime() - 7 * day) return 'Previous 7 days'
  if (ts >= start.getTime() - 30 * day) return 'Previous 30 days'
  return 'Older'
}

function when(ts) {
  const d = new Date(ts)
  const days = Math.floor((Date.now() - ts) / 86400e3)
  if (days < 1 && d.getDate() === new Date().getDate()) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  if (days < 7) return d.toLocaleDateString('en-US', { weekday: 'short' })
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function HistoryView({ chats, activeId, onOpen, onDelete, onRename, onNew, onPin }) {
  const [q, setQ] = useState('')
  const [ticker, setTicker] = useState(null)
  const [editing, setEditing] = useState(null)
  const [leaving, setLeaving] = useState([])
  // The row fades before it goes. A click with detail 0 came from the keyboard, which deletes at once.
  const remove = (e, id) => {
    if (e.detail === 0) return onDelete(id)
    setLeaving((all) => [...all, id])
    setTimeout(() => onDelete(id), 150) // matches the row transition in product.css
  }
  const symbols = useMemo(() => new Map(chats.map((c) => [c.id, symbolsOf(c)])), [chats])
  // The most discussed companies become filters.
  const tickers = useMemo(() => {
    const count = new Map()
    for (const list of symbols.values()) for (const s of list) count.set(s, (count.get(s) || 0) + 1)
    return [...count].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s]) => s)
  }, [symbols])
  // A filter whose last conversation was deleted stops applying.
  const picked = tickers.includes(ticker) ? ticker : null
  const needle = q.trim().toLowerCase()
  const list = chats
    .filter((c) => !picked || symbols.get(c.id).includes(picked))
    .filter((c) => !needle || c.title.toLowerCase().includes(needle) || c.messages.some((m) => textOf(m).toLowerCase().includes(needle)))
    .sort((a, b) => Boolean(b.pinned) - Boolean(a.pinned) || b.updatedAt - a.updatedAt)
  const groupOf = (c) => (c.pinned ? 'Pinned' : bucket(c.updatedAt))

  return (
    <div className="view history">
      <header className="view__head">
        <div>
          <h1 className="view__title">Chat history</h1>
          <p className="view__sub">{chats.length} {chats.length === 1 ? 'conversation' : 'conversations'} saved on this device.</p>
        </div>
        <button className="btn btn--primary btn--sm" onClick={onNew}>
          <Icon name="pencil" size={14} /> New chat
        </button>
      </header>
      <div className="sym-search sym-search--compact">
        <Icon name="search" size={15} />
        <input value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} type="search" enterKeyHint="search" placeholder="Search conversations" aria-label="Search conversations" />
      </div>
      {tickers.length > 1 && (
        <div className="history__filters" role="group" aria-label="Filter by company">
          {[null, ...tickers].map((s) => (
            <button key={s || 'all'} className={`chip chip--btn ${picked === s ? 'is-active' : ''}`} aria-pressed={picked === s} onClick={() => setTicker(s)}>
              {s || 'All'}
            </button>
          ))}
        </div>
      )}
      {list.length === 0 &&
        (chats.length ? (
          <EmptyState size="sm" icon="search" title="No matches" body="Try a different word from the question or answer." />
        ) : (
          <EmptyState
            icon="chat"
            title="No conversations yet"
            body="Your chats are saved here automatically."
            action={
              <button className="btn btn--primary btn--sm" onClick={onNew}>
                Start a chat
              </button>
            }
          />
        ))}
      <ul className="history-list">
        {list.map((c, i) => {
          const last = [...c.messages].reverse().find((m) => m.role === 'assistant')
          const group = groupOf(c)
          const showGroup = i === 0 || groupOf(list[i - 1]) !== group
          const about = symbols.get(c.id)
          return (
            <Fragment key={c.id}>
              {showGroup && (
                <li className="history-list__group" aria-hidden="true">
                  {group}
                </li>
              )}
              <SwipeRow className={`${c.id === activeId ? 'is-active' : ''} ${leaving.includes(c.id) ? 'is-leaving' : ''}`} onDelete={() => onDelete(c.id)}>
                {editing === c.id ? (
                  <form
                    className="history-list__edit"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const v = new FormData(e.currentTarget).get('title').trim()
                      if (v) onRename(c.id, v)
                      setEditing(null)
                    }}
                  >
                    <input name="title" defaultValue={c.title} maxLength={80} autoFocus className="input" onBlur={(e) => e.currentTarget.form.requestSubmit()} />
                  </form>
                ) : (
                  <button className="history-list__open" onClick={() => onOpen(c.id)}>
                    <span className="history-list__logos" aria-hidden="true">
                      {about.length ? about.slice(0, 2).map((s) => <CompanyLogo key={s} symbol={s} size={28} />) : <Icon name="chat" size={16} />}
                    </span>
                    <span className="history-list__title">{c.title}</span>
                    <span className="history-list__preview">{last ? textOf(last).replace(/[*#_`>|-]/g, '').slice(0, 140) : ''}</span>
                  </button>
                )}
                <span className="history-list__meta">{when(c.updatedAt)}</span>
                <span className="history-list__actions">
                  <button className={`ghost-btn ${c.pinned ? 'is-on' : ''}`} aria-label={c.pinned ? 'Unpin' : 'Pin'} aria-pressed={Boolean(c.pinned)} data-tip={c.pinned ? 'Unpin' : 'Pin'} onClick={() => onPin(c.id)}>
                    <Icon name="star" size={15} weight={c.pinned ? 'fill' : 'regular'} />
                  </button>
                  <button className="ghost-btn" aria-label="Rename" onClick={() => setEditing(c.id)}>
                    <Icon name="pencil" size={14} />
                  </button>
                  <button className="ghost-btn" aria-label="Export as Markdown" data-tip="Export" onClick={() => downloadChat(c)}>
                    <Icon name="download" size={15} />
                  </button>
                  <button className="ghost-btn" aria-label="Delete conversation" onClick={(e) => remove(e, c.id)}>
                    <Icon name="trash" size={15} />
                  </button>
                </span>
              </SwipeRow>
            </Fragment>
          )
        })}
      </ul>
    </div>
  )
}
