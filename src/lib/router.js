// Tiny history router: usePath() + navigate() + <Link>. No dependency needed for a handful of routes.
import { createElement, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

const EVENT = 'nerve:navigate'

function subscribe(cb) {
  window.addEventListener('popstate', cb)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener('popstate', cb)
    window.removeEventListener(EVENT, cb)
  }
}

export function usePath() {
  return useSyncExternalStore(subscribe, () => location.pathname)
}

export function useQuery() {
  const search = useSyncExternalStore(subscribe, () => location.search)
  return new URLSearchParams(search)
}

// On touch screens a tap that changes screen is animated: deeper screens push in, the way back slides out,
// and switching tabs cross-fades. Browser back gestures are left alone, as the phone animates those itself.
const animates = () =>
  Boolean(document.startViewTransition) && matchMedia('(pointer: coarse)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches

const deep = (path) => path.startsWith('/app/stock/')

export function navigate(to, { replace = false } = {}) {
  if (to === location.pathname + location.search + location.hash) return
  const from = location.pathname
  const apply = () => {
    history[replace ? 'replaceState' : 'pushState'](null, '', to)
    window.dispatchEvent(new Event(EVENT))
    if (!to.includes('#')) window.scrollTo(0, 0)
  }
  if (replace || !animates() || !from.startsWith('/app') || !to.startsWith('/app')) return apply()
  document.documentElement.dataset.nav = deep(to) ? 'push' : deep(from) ? 'pop' : 'tab'
  document.startViewTransition(() => flushSync(apply))
}

/** The in-app Back button: the same as the browser's, but sliding the screen out. */
export function goBack() {
  if (!animates()) return history.back()
  document.documentElement.dataset.nav = 'pop'
  document.startViewTransition(
    () =>
      new Promise((resolve) => {
        const done = () => setTimeout(resolve, 0)
        window.addEventListener('popstate', done, { once: true })
        history.back()
      }),
  )
}

export function Link({ to, onClick, children, ...rest }) {
  return createElement(
    'a',
    {
      href: to,
      ...rest,
      onClick: (e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || rest.target) return
        e.preventDefault()
        navigate(to)
      },
    },
    children,
  )
}
