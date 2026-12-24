import { useEffect, useRef, useState } from 'react'

// Keys are scoped per signed-in user: nerve:u:<id>:<key>
let PREFIX = 'nerve:anon:'
// Set by clearAll so a pending debounced save or the unmount flush can't write erased data straight back.
let wiped = false

/** Point storage at a user. Pre-account data (from before sign-in existed) moves to the first user. */
export function setStorageScope(userId) {
  PREFIX = `nerve:u:${userId}:`
  wiped = false
  try {
    const legacy = Object.keys(localStorage).filter((k) => /^nerve:[a-zA-Z]+$/.test(k))
    const hasOwn = Object.keys(localStorage).some((k) => k.startsWith(PREFIX))
    if (legacy.length && !hasOwn) {
      for (const k of legacy) localStorage.setItem(PREFIX + k.slice(6), localStorage.getItem(k))
    }
    legacy.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* storage unavailable */
  }
}

const isObject = (v) => v != null && typeof v === 'object' && !Array.isArray(v)

/**
 * Saved data is only as good as whatever wrote it: an old version, a half-finished write, a hand edit.
 * A value of the wrong shape is dropped for the fallback, and broken rows are dropped from lists,
 * so one bad entry can't take down every screen on every reload.
 */
export function sameShape(value, fallback) {
  if (Array.isArray(fallback)) {
    if (!Array.isArray(value)) return fallback
    const rows = value.filter((v) => v != null)
    return rows.length === value.length ? value : rows
  }
  if (isObject(fallback)) {
    if (!isObject(value)) return fallback
    // Each known field has to keep its own shape too: a portfolio needs its positions and trades.
    const out = { ...fallback, ...value }
    for (const k of Object.keys(fallback)) out[k] = sameShape(out[k], fallback[k])
    return out
  }
  if (fallback == null) return value
  return typeof value === typeof fallback ? value : fallback
}

const str = (v) => typeof v === 'string' && v !== ''
const num = Number.isFinite
const rows = (list, ok) => (Array.isArray(list) ? list.filter(ok) : [])

// What each saved row needs before a screen can draw it.
const ROWS = {
  watchlist: (s) => str(s),
  alerts: (a) => isObject(a) && str(a.id) && str(a.symbol) && num(a.price) && str(a.direction),
  notifications: (n) => isObject(n) && str(n.id) && str(n.title) && num(n.time),
  equityHistory: (h) => isObject(h) && str(h.d) && num(h.v),
  chats: (c) => isObject(c) && str(c.id) && Array.isArray(c.messages),
}
const message = (m) => isObject(m) && (m.role === 'user' ? typeof m.text === 'string' : m.role === 'assistant' && Array.isArray(m.parts))

export function cleanRows(key, value) {
  if (key === 'portfolio' && value) {
    const held = Object.entries(value.positions || {}).filter(([, p]) => isObject(p) && num(p.quantity) && num(p.avgCost) && p.avgCost > 0)
    const trades = rows(value.trades, (t) => isObject(t) && str(t.symbol) && num(t.quantity) && num(t.price) && num(t.time))
    return { ...value, positions: Object.fromEntries(held), trades }
  }
  if (!ROWS[key] || !Array.isArray(value)) return value
  const kept = value.filter(ROWS[key])
  if (key !== 'chats') return kept
  return kept.map((c) => {
    const createdAt = num(c.createdAt) ? c.createdAt : num(c.updatedAt) ? c.updatedAt : Date.now()
    const title = typeof c.title === 'string' ? c.title : 'Untitled chat'
    return { ...c, title, createdAt, updatedAt: num(c.updatedAt) ? c.updatedAt : createdAt, messages: rows(c.messages, message) }
  })
}

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : cleanRows(key, sameShape(JSON.parse(raw), fallback))
  } catch {
    return fallback
  }
}

export function save(key, value) {
  if (wiped) return false
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch (err) {
    // Usually the 5MB quota. Silent here means chats stop persisting with nothing to show for it.
    console.warn(`[storage] could not save "${key}"`, err?.name || err)
    return false
  }
}

export function clearAll() {
  wiped = true
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    /* storage unavailable */
  }
}

/**
 * useState that survives reloads. Writes are debounced to keep streaming cheap.
 * `prepare` shrinks the value on its way to storage; it must be module-scoped to stay stable.
 */
export function usePersistentState(key, initial, delay = 250, prepare) {
  const [value, setValue] = useState(() => load(key, typeof initial === 'function' ? initial() : initial))
  const timer = useRef(0)
  const latest = useRef(value)
  useEffect(() => {
    latest.current = value
  }, [value])
  useEffect(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => save(key, prepare ? prepare(value) : value), delay)
    return () => clearTimeout(timer.current)
  }, [key, value, delay, prepare])
  // Without this the debounce drops the last change whenever the tab closes or the user signs out.
  useEffect(() => () => save(key, prepare ? prepare(latest.current) : latest.current), [key, prepare])
  return [value, setValue]
}

export const uid = (p = 'c') => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
