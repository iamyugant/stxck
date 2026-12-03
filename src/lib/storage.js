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

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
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
