import { lazy, useState } from 'react'

/**
 * A lazy component that can be fetched ahead of time, and then renders on the spot.
 * Plain lazy() leaves a gap on the first open even when the file is already downloaded,
 * and a tap or Escape in that gap goes nowhere.
 */
export function preloadable(load) {
  let Ready = null
  const run = () =>
    load().then((m) => {
      Ready = m.default
      return m
    })
  const Lazy = lazy(run)
  function Preloadable(props) {
    // Chosen once per mount, so a file arriving later can't remount an open dialog.
    const [Component] = useState(() => Ready || Lazy)
    return <Component {...props} />
  }
  Preloadable.preload = () => run().catch(() => {})
  return Preloadable
}
