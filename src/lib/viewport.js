// The app behaves like an installed app on a phone: no pinch zoom, and the screen
// shrinks to sit above the keyboard instead of being pushed out of view.

export function lockViewport() {
  // iOS Safari ignores the viewport tag's zoom limits, so its gesture is stopped here.
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false })

  const view = window.visualViewport
  if (!view) return
  const root = document.documentElement
  const fit = () => {
    const typing = document.activeElement?.matches?.('input, textarea, select')
    const open = typing && window.innerHeight - view.height > 120
    root.classList.toggle('keyboard-open', Boolean(open))
    if (open) {
      root.style.setProperty('--app-height', `${Math.round(view.height)}px`)
      window.scrollTo(0, 0)
    } else root.style.removeProperty('--app-height')
  }
  view.addEventListener('resize', fit)
  view.addEventListener('scroll', fit)
  document.addEventListener('focusout', () => setTimeout(fit, 0))
}
