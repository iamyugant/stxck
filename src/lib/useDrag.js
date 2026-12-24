import { useEffect, useRef } from 'react'

const SLOP = 10

/**
 * One-finger drag along an axis. It commits to the gesture only after 10px in that direction,
 * so scrolling and tapping keep working, and reports the release velocity in px/s.
 */
export function useDrag(ref, { axis = 'y', enabled = true, mouse = false, onStart, onMove, onEnd }) {
  const handlers = useRef({})
  useEffect(() => {
    handlers.current = { onStart, onMove, onEnd }
  })
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let drag = null
    const along = (e) => (axis === 'y' ? e.clientY : e.clientX)
    const across = (e) => (axis === 'y' ? e.clientX : e.clientY)
    const down = (e) => {
      if (!e.isPrimary || (!mouse && e.pointerType === 'mouse')) return
      drag = { id: e.pointerId, from: along(e), side: across(e), active: false, samples: [] }
    }
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const d = along(e) - drag.from
      if (!drag.active) {
        const other = Math.abs(across(e) - drag.side)
        if (other > SLOP && other > Math.abs(d)) return (drag = null)
        if (Math.abs(d) < SLOP) return
        drag.active = true
        drag.from = along(e)
        el.setPointerCapture?.(drag.id)
        handlers.current.onStart?.()
        return
      }
      drag.samples.push({ d, t: e.timeStamp })
      while (drag.samples.length > 1 && e.timeStamp - drag.samples[0].t > 100) drag.samples.shift()
      handlers.current.onMove?.(d)
    }
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const { active, samples, from } = drag
      drag = null
      if (!active) return
      const [a, b] = [samples[0], samples.at(-1)]
      const still = !b || e.timeStamp - b.t > 100
      const velocity = still || b.t === a.t ? 0 : ((b.d - a.d) / (b.t - a.t)) * 1000
      handlers.current.onEnd?.(e.type === 'pointercancel' ? 0 : along(e) - from, e.type === 'pointercancel' ? 0 : velocity)
      // The click that follows a drag is not a tap on whatever is under the finger.
      const swallow = (c) => (c.stopPropagation(), c.preventDefault())
      el.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => el.removeEventListener('click', swallow, { capture: true }), 50)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [ref, axis, enabled, mouse])
}
