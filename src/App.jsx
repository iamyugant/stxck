import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import TopBar from './components/shell/TopBar.jsx'
import { preloadable } from './lib/preloadable.jsx'
import Icon from './components/Icon.jsx'
import PullToRefresh from './components/PullToRefresh.jsx'
import InstallCard from './components/InstallCard.jsx'
import { api } from './lib/api.js'
import { haptic } from './lib/motion.js'
import { AccountButton, IconRail, MobileDrawer } from './components/shell/Nav.jsx'
import { useAuth } from './lib/auth.jsx'
import { LogoLoader } from './components/Logos.jsx'
import { OfflineBanner } from './components/Live.jsx'
import { navigate, usePath } from './lib/router.js'
import { parseRoute, pathFor, stockPath } from './lib/appRoutes.js'
import Composer from './components/shell/Composer.jsx'
import PixelField from './components/shell/PixelField.jsx'
import Hero from './components/chat/Hero.jsx'
import { AssistantMessage, UserBubble } from './components/chat/Messages.jsx'
import InsightRail from './components/rails/InsightRail.jsx'
import SummaryRail from './components/rails/SummaryRail.jsx'
import { useChat } from './lib/useChat.js'
import { useAccount } from './lib/useAccount.js'
import { getWatchItems } from './lib/market.js'
import { usePersistentState } from './lib/storage.js'

const ScreenerView = lazy(() => import('./components/views/ScreenerView.jsx'))
const HomeView = lazy(() => import('./components/views/HomeView.jsx'))
const StockView = lazy(() => import('./components/views/StockView.jsx'))
const PortfolioView = lazy(() => import('./components/views/PortfolioView.jsx'))
const HistoryView = lazy(() => import('./components/views/HistoryView.jsx'))
const TradeTicket = preloadable(() => import('./components/modals/TradeTicket.jsx'))
const SimulateModal = preloadable(() => import('./components/modals/SimulateModal.jsx'))
const AlertModal = preloadable(() => import('./components/modals/AlertModal.jsx'))
const SettingsView = lazy(() => import('./components/views/SettingsView.jsx'))
const UpgradeModal = preloadable(() => import('./components/modals/InfoModals.jsx').then((m) => ({ default: m.UpgradeModal })))
const CommandPalette = preloadable(() => import('./components/shell/CommandPalette.jsx'))
const CookieModal = preloadable(() => import('./components/modals/InfoModals.jsx').then((m) => ({ default: m.CookieModal })))
const OVERLAYS = [TradeTicket, SimulateModal, AlertModal, UpgradeModal, CommandPalette, CookieModal]

const prefetchScreens = () => {
  import('./components/views/ScreenerView.jsx')
  import('./components/views/PortfolioView.jsx')
  import('./components/views/HistoryView.jsx')
  import('./components/views/StockView.jsx')
  import('./components/views/SettingsView.jsx')
  import('./components/modals/TradeTicket.jsx')
}

const WIDE = '(min-width: 1200px)'
const MOD = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl'
const isTyping = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

export default function App() {
  const { user, logout } = useAuth()
  const [drawer, setDrawer] = useState(false)
  const [palette, setPalette] = useState(false)
  const [atBottom, setAtBottom] = useState(true)
  const [rawPrefs, setPrefs] = usePersistentState('prefs', { model: 'Stxck 2o', web: true, deep: false })
  // Preferences saved before the rebrand still say "Nerve 2o".
  const prefs = useMemo(() => ({ ...rawPrefs, model: String(rawPrefs.model || 'Stxck 2o').replace(/^Nerve/, 'Stxck') }), [rawPrefs])
  const path = usePath()
  const { view, symbol: pageSymbol } = parseRoute(path)
  const setView = useCallback((v) => navigate(pathFor(v)), [])
  const [railOpen, setRailOpen] = useState(() => window.matchMedia(WIDE).matches)
  const [railChoice, setRailChoice] = useState({ symbol: null, tab: 'insight' })
  const [watchItems, setWatchItems] = useState({})
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState(null)
  const [focusKey, setFocusKey] = useState(0)
  const toastTimer = useRef(0)

  const notify = useCallback((text, action) => {
    clearTimeout(toastTimer.current)
    const tone = /fail|couldn|error|not enough|unavailable|isn.t|blocked|denied/i.test(text)
      ? 'error'
      : /added|saved|bought|sold|set|copied|enabled|updated|changed|deleted|removed|reset|on the|thanks/i.test(text)
        ? 'success'
        : 'info'
    setToast({ text, tone, action, id: Date.now() })
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 2800)
  }, [])

  const [refreshKey, setRefreshKey] = useState(0)
  const refresh = useCallback(() => {
    api.forget()
    setRefreshKey((n) => n + 1)
  }, [])
  // Fetched once the first screen is up, so a sheet opens the moment it is asked for.
  useEffect(() => {
    const t = setTimeout(() => OVERLAYS.forEach((o) => o.preload()), 600)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const t = setTimeout(prefetchScreens, 1500)
    return () => clearTimeout(t)
  }, [])

  const account = useAccount({ notify })
  const { watchlist, portfolio, toggleWatch, addAlert } = account
  const openModal = useCallback((type, props = {}) => setModal({ type, props }), [])
  const closeModal = useCallback(() => setModal(null), [])

  const ctxRef = useRef(null)
  useEffect(() => {
    ctxRef.current = {
      name: user?.name,
      interests: user?.interests || [],
      watchlist,
      portfolio: {
        cash: portfolio.cash,
        positions: Object.entries(portfolio.positions).map(([symbol, p]) => ({ symbol, quantity: p.quantity, avgCost: +p.avgCost.toFixed(2) })),
      },
    }
  }, [watchlist, portfolio, user])
  const getContext = useCallback(() => ctxRef.current, [])

  const onAction = useCallback(
    (a) => {
      if (a.type === 'watch') toggleWatch(a.symbol, true)
      else if (a.type === 'alert') addAlert(a)
      else if (a.type === 'trade') openModal('trade', { symbol: a.symbol, side: a.side, quantity: a.quantity })
    },
    [toggleWatch, addAlert, openModal],
  )

  const settings = useMemo(() => ({ model: prefs.model, web: prefs.web, deep: prefs.deep }), [prefs])
  const chat = useChat({ getContext, onAction, settings })
  const { messages, busy, send } = chat

  const ask = useCallback(
    (text, options) => {
      if (busy) return notify('Wait for the current answer to finish')
      setView('chat')
      send(text, [], options)
      if (!window.matchMedia(WIDE).matches) setRailOpen(false)
    },
    [busy, send, notify, setView],
  )

  // A link can carry a question, such as the one picked at the end of setup.
  const askedRef = useRef(false)
  useEffect(() => {
    const question = new URLSearchParams(location.search).get('ask')
    if (!question || askedRef.current) return
    askedRef.current = true
    navigate(pathFor('chat'), { replace: true })
    send(question.slice(0, 500), [], { fresh: true })
  }, [send])
  const analyze = useCallback((symbol) => ask(`Could you please help me share analysis for ${symbol} this week?`), [ask])

  const newChat = () => {
    chat.newChat()
    setView('chat')
    setAtBottom(true)
    setFocusKey((k) => k + 1)
  }
  const newChatRef = useRef(newChat)
  useEffect(() => {
    newChatRef.current = newChat
  })

  const watchKey = watchlist.join(',')
  useEffect(() => {
    let alive = true
    const loadItems = () => getWatchItems(watchKey ? watchKey.split(',') : []).then((items) => alive && setWatchItems(items))
    loadItems()
    const id = setInterval(loadItems, 60e3)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [watchKey])

  const summary = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const card = messages[i].parts?.find((p) => p.type === 'card' && p.card.type === 'stock')?.card
      if (card) return card.profile
    }
    return null
  }, [messages])
  // A new analyzed ticker switches the rail to its Summary until the user picks a tab.
  const summarySymbol = summary?.symbol || null
  const railTab = railChoice.symbol === summarySymbol ? railChoice.tab : summarySymbol ? 'summary' : 'insight'
  const setRailTab = (tab) => setRailChoice({ symbol: summarySymbol, tab })

  const scrollRef = useRef(null)
  const innerRef = useRef(null)
  const stickRef = useRef(true)
  const hasThread = messages.length > 0 && view === 'chat'
  useLayoutEffect(() => {
    const inner = innerRef.current
    const outer = scrollRef.current
    if (!inner || !outer) return
    stickRef.current = true
    outer.scrollTop = outer.scrollHeight
    const ro = new ResizeObserver(() => {
      if (stickRef.current) outer.scrollTop = outer.scrollHeight
    })
    ro.observe(inner)
    return () => ro.disconnect()
  }, [hasThread, chat.active?.id])
  useEffect(() => {
    if (busy) stickRef.current = true
  }, [busy])

  const onScroll = (e) => {
    const el = e.currentTarget
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    stickRef.current = near
    if (near !== atBottom) setAtBottom(near)
  }
  const jumpToLatest = () => {
    const el = scrollRef.current
    if (!el) return
    stickRef.current = true
    setAtBottom(true)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' })
  }

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
      } else if (e.key === '/' && !isTyping(document.activeElement) && !modal) {
        e.preventDefault()
        setView('chat')
        setFocusKey((k) => k + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modal, setView])

  const activeTitle = chat.active?.title
  useEffect(() => {
    const names = { home: 'Home', screener: 'Screener', portfolio: 'Portfolio', history: 'History', stock: pageSymbol }
    document.title = view === 'chat' ? (activeTitle ? `${activeTitle} · Stxck` : 'Ask · Stxck') : `${names[view]} · Stxck`
  }, [view, activeTitle, pageSymbol])

  const paletteActions = useMemo(
    () => [
      { id: 'a-new', icon: 'pencil', label: 'New chat', run: () => newChatRef.current() },
      { id: 'a-home', icon: 'home', label: 'Home', run: () => setView('home') },
      { id: 'a-screener', icon: 'grid', label: 'Screener', run: () => setView('screener') },
      { id: 'a-portfolio', icon: 'briefcase', label: 'Paper portfolio', keywords: 'positions p&l', run: () => setView('portfolio') },
      { id: 'a-history', icon: 'clock', label: 'Chat history', run: () => setView('history') },
      { id: 'a-trade', icon: 'plus', label: 'New paper trade', keywords: 'buy sell order', run: () => openModal('trade', {}) },
      { id: 'a-sim', icon: 'chart', label: 'Investment simulator', keywords: 'backtest', run: () => openModal('simulate', {}) },
      { id: 'a-rail', icon: 'panel', label: 'Toggle insight panel', run: () => setRailOpen((o) => !o) },
      { id: 'a-settings', icon: 'settings', label: 'Settings', run: () => setView('settings') },
    ],
    [openModal, setView],
  )

  const msgCtx = {
    watchlist,
    onToggleWatch: toggleWatch,
    onOpen: openModal,
    onSend: ask,
    onRetry: chat.retry,
    notify,
    busy,
  }

  const signOut = async () => {
    chat.stop()
    await logout()
    navigate('/login', { replace: true })
  }
  const openChat = (id) => {
    chat.openChat(id)
    setView('chat')
  }
  const openChart = (symbol) => navigate(stockPath(symbol))
  const onNav = (id) => {
    if (id === 'new') newChat()
    else setView(id)
  }
  const navActive = view === 'stock' ? null : view
  // The side panel belongs to the conversation; other screens carry their own context.
  const railShown = railOpen && view === 'chat'
  const showSummary = railTab === 'summary' && summary

  return (
    <div className="page">
      <OfflineBanner />
      <PixelField className="pixel-field--page" />
      <div className={`app-window ${railShown ? 'rail-open' : 'rail-closed'}`}>
        <PixelField className="pixel-field--window" cell={10} intensity={0.55} />
        <TopBar
          model={prefs.model}
          onModel={(m) => {
            setPrefs({ ...prefs, model: m })
            notify(`Switched to ${m}`)
          }}
          ai={chat.ai}
          railOpen={railShown}
          onToggleRail={view === 'chat' ? () => setRailOpen((o) => !o) : undefined}
          onUpgrade={() => openModal('upgrade')}
          onHome={() => setView('home')}
          notifications={account.notifications}
          onReadAll={() => account.setNotifications((all) => all.map((n) => ({ ...n, read: true })))}
          onClearNotifications={() => account.setNotifications([])}
          onOpenSettings={() => setView('settings')}
          onOpenDrawer={() => setDrawer(true)}
          onOpenPalette={() => setPalette(true)}
          shortcut={`${MOD} K`}
        />
        <IconRail
          active={navActive}
          onSelect={onNav}
          account={<AccountButton user={user} onSettings={() => setView('settings')} onUpgrade={() => openModal('upgrade')} onLogout={signOut} />}
        />

        <main className="main" id="main">
          <Suspense fallback={<div className="view-loading"><LogoLoader size={24} label="Loading" /></div>}>
            {view === 'screener' && (
              <PullToRefresh onRefresh={refresh}>
                <ScreenerView
                  refreshKey={refreshKey}
                  watchlist={watchlist}
                  onToggleWatch={toggleWatch}
                  onAnalyze={analyze}
                  onCompare={(symbols) => ask(`Compare ${symbols.join(', ')} with the S&P 500`, { fresh: true })}
                />
              </PullToRefresh>
            )}
            {view === 'settings' && (
              <div className="view-scroll">
                <SettingsView
                  user={user}
                  onLogout={signOut}
                  ai={chat.ai}
                  prefs={prefs}
                  setPrefs={setPrefs}
                  onClearChats={() => {
                    chat.setChats([])
                    chat.newChat()
                    notify('All chats deleted')
                  }}
                  onResetPortfolio={account.resetPortfolio}
                  notify={notify}
                />
              </div>
            )}
            {view === 'home' && (
              <PullToRefresh onRefresh={refresh}>
                <HomeView
                  install={<InstallCard />}
                  refreshKey={refreshKey}
                  user={user}
                  portfolio={portfolio}
                  alerts={account.alerts}
                  chats={chat.chats}
                  watchlist={watchlist}
                  watchItems={watchItems}
                  onAsk={(q) => ask(q, { fresh: true })}
                  onOpenChat={openChat}
                  onOpen={openModal}
                  onSearch={() => setPalette(true)}
                />
              </PullToRefresh>
            )}
            {view === 'stock' && (
              <div className="view-scroll">
                <StockView
                  key={pageSymbol}
                  symbol={pageSymbol}
                  alerts={account.alerts}
                  onRemoveAlert={account.removeAlert}
                  portfolio={portfolio}
                  watchlist={watchlist}
                  onToggleWatch={toggleWatch}
                  onOpen={openModal}
                  onAnalyze={analyze}
                  onBack={() => (history.length > 1 ? history.back() : setView('home'))}
                  notify={notify}
                />
              </div>
            )}
            {view === 'portfolio' && (
              <div className="view-scroll">
                <PortfolioView
                  portfolio={portfolio}
                  onOpen={openModal}
                  onAnalyze={analyze}
                  onReset={account.resetPortfolio}
                  equityHistory={account.equityHistory}
                  onRecordEquity={account.recordEquity}
                  alerts={account.alerts}
                  onRemoveAlert={account.removeAlert}
                />
              </div>
            )}
            {view === 'history' && (
              <div className="view-scroll">
                <HistoryView
                  chats={chat.chats}
                  activeId={chat.active?.id}
                  onOpen={openChat}
                  onDelete={(id) => {
                    const gone = chat.chats.find((c) => c.id === id)
                    chat.deleteChat(id)
                    haptic()
                    notify('Conversation deleted', gone && { label: 'Undo', run: () => chat.setChats((all) => [gone, ...all.filter((c) => c.id !== id)]) })
                  }}
                  onRename={chat.renameChat}
                  onPin={chat.togglePin}
                  onNew={newChat}
                />
              </div>
            )}
          </Suspense>

          {view === 'chat' &&
            (messages.length === 0 ? (
              <div className="main__home">
                <Hero onPrompt={ask} />
              </div>
            ) : (
              <div className="thread" ref={scrollRef} onScroll={onScroll}>
                <div className="thread__inner" ref={innerRef} aria-live="polite">
                  {messages.map((m, i) =>
                    m.role === 'user' ? (
                      <UserBubble key={m.id} msg={m} />
                    ) : (
                      <AssistantMessage key={m.id} msg={m} ctx={msgCtx} isLast={i === messages.length - 1} />
                    ),
                  )}
                </div>
              </div>
            ))}
          {view === 'chat' && messages.length > 0 && !atBottom && (
            <div className="jump-anchor">
              <button className="jump-latest" onClick={jumpToLatest}>
                <Icon name="chevronDown" size={14} /> {busy ? 'Streaming' : 'Latest'}
              </button>
            </div>
          )}
          {view === 'chat' && (
            <Composer
              onSend={(text, files) => {
                stickRef.current = true
                send(text, files)
              }}
              onStop={chat.stop}
              busy={busy}
              deep={prefs.deep}
              onDeep={() => {
                setPrefs({ ...prefs, deep: !prefs.deep })
                notify(prefs.deep ? 'Deep Research off' : 'Deep Research on: slower, more thorough answers')
              }}
              web={prefs.web}
              onWeb={() => {
                setPrefs({ ...prefs, web: !prefs.web })
                notify(prefs.web ? 'Web search off' : 'Web search on')
              }}
              notify={notify}
              onCookies={() => openModal('cookies')}
              focusKey={focusKey}
            />
          )}
        </main>

        <aside className={`rail ${railShown ? 'is-open' : ''}`} aria-label="Insights" inert={!railShown}>
          <div className="rail__panel" key={showSummary ? `s-${summary.symbol}` : 'insight'}>
            {summary && (
              <div className="rail-tabs" role="tablist">
                <button role="tab" aria-selected={railTab === 'summary'} className={railTab === 'summary' ? 'is-active' : ''} onClick={() => setRailTab('summary')}>
                  {summary.symbol} Summary
                </button>
                <button role="tab" aria-selected={railTab === 'insight'} className={railTab === 'insight' ? 'is-active' : ''} onClick={() => setRailTab('insight')}>
                  Insight
                </button>
              </div>
            )}
            {showSummary ? (
              <SummaryRail profile={summary} onClose={() => setRailOpen(false)} onViewMore={() => ask(`Break down ${summary.short || summary.symbol}'s financial health`)} />
            ) : (
              <InsightRail
                symbols={watchlist}
                items={watchItems}
                onRemove={toggleWatch}
                onOpen={analyze}
                onAdd={(s) => toggleWatch(s, true)}
                onAnalyze={analyze}
                onClose={() => setRailOpen(false)}
              />
            )}
          </div>
        </aside>
        {railShown && <button className="rail-scrim" aria-label="Close panel" onClick={() => setRailOpen(false)} />}
      </div>

      <MobileDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        user={user}
        active={navActive}
        onNav={onNav}
        chats={chat.chats}
        onOpenChat={openChat}
        onSettings={() => setView('settings')}
        onLogout={signOut}
      />

      <Suspense fallback={null}>
        {palette && (
          <CommandPalette
            onClose={() => setPalette(false)}
            actions={paletteActions}
            chats={chat.chats}
            onAsk={ask}
            onTicker={openChart}
            onTrade={(symbol) => openModal('trade', { symbol })}
            onOpenChat={openChat}
          />
        )}
        {modal?.type === 'trade' && (
          <TradeTicket initial={modal.props} portfolio={portfolio} onExecute={account.executeTrade} onClose={closeModal} onViewPortfolio={() => setView('portfolio')} />
        )}
        {modal?.type === 'simulate' && (
          <SimulateModal
            initialSymbol={modal.props.symbol}
            onClose={closeModal}
            onAsk={(t) => {
              closeModal()
              ask(t)
            }}
          />
        )}
        {modal?.type === 'alert' && (
          <AlertModal
            symbol={modal.props.symbol}
            price={modal.props.price}
            alerts={account.alerts}
            onAdd={addAlert}
            onRemove={account.removeAlert}
            onClose={closeModal}
          />
        )}
        {modal?.type === 'upgrade' && <UpgradeModal onClose={closeModal} notify={notify} />}
        {modal?.type === 'cookies' && <CookieModal onClose={closeModal} notify={notify} />}
      </Suspense>

      {toast && (
        <div className={`toast toast--${toast.tone} ${toast.action ? 'toast--action' : ''}`} role="status" key={toast.id}>
          <Icon name={toast.tone === 'error' ? 'xCircle' : toast.tone === 'success' ? 'checkCircle' : 'info'} size={17} weight="fill" />
          {toast.text}
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action.run()
                setToast(null)
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
