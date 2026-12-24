// Physics for gesture-driven motion: a spring that starts from the finger's velocity,
// Apple's projection of where a flick would land, and resistance past an edge.

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Distance a flick would still travel, from its release velocity in px/s. */
export const project = (velocity, rate = 0.998) => ((velocity / 1000) * rate) / (1 - rate)

/** Follow less the further past the boundary the finger goes. */
export const rubberband = (over, size, c = 0.55) => (over * size * c) / (size + c * Math.abs(over))

/** One step of a damped spring. `response` is seconds to reach the target, `damping` 1 has no overshoot. */
export function springStep({ x, v }, to, dt, response = 0.35, damping = 1) {
  const stiffness = ((2 * Math.PI) / response) ** 2
  const friction = (4 * Math.PI * damping) / response
  const nv = v + (-stiffness * (x - to) - friction * v) * dt
  return { x: x + nv * dt, v: nv }
}

/** Animate a number to `to`. Returns a function that stops it where it is, so it can be grabbed again. */
export function spring({ from, to, velocity = 0, response, damping, onUpdate, onDone }) {
  if (reducedMotion()) {
    onUpdate(to)
    onDone?.()
    return () => {}
  }
  let state = { x: from, v: velocity }
  let last = performance.now()
  let frame = requestAnimationFrame(function tick(now) {
    let left = Math.min(0.064, Math.max(0, (now - last) / 1000))
    last = now
    while (left > 0) {
      const dt = Math.min(0.004, left)
      state = springStep(state, to, dt, response, damping)
      left -= dt
    }
    if (Math.abs(state.x - to) < 0.5 && Math.abs(state.v) < 20) {
      onUpdate(to)
      onDone?.()
      return
    }
    onUpdate(state.x)
    frame = requestAnimationFrame(tick)
  })
  return () => cancelAnimationFrame(frame)
}

/** A short tick where the phone supports it. iOS Safari has no vibration, so this does nothing there. */
export const haptic = (ms = 10) => navigator.vibrate?.(ms)
