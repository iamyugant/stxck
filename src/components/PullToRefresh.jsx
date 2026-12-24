import { useEffect, useRef } from 'react'
import { haptic, rubberband, spring } from '../lib/motion.js'
import { Spinner } from './States.jsx'

const TRIGGER = 64

/** A scrolling screen that reloads when pulled down from the top, as installed apps have no reload button. */
export default function PullToRefresh({ onRefresh, children }) {
  const scroller = useRef(null)
  const mark = useRef(null)
  const refresh = useRef(onRefresh)
  useEffect(() => {
    refresh.current = onRefresh
  })
  useEffect(() => {
    const el = scroller.current
    let from = null
    let side = 0
    let pulled = 0
    let armed = false
    let stop = () => {}
    let timer = 0
    const place = (y) => {
      if (!mark.current) return
      pulled = y
      mark.current.style.transform = `translate(-50%, ${y}px)`
      mark.current.style.opacity = Math.min(1, y / TRIGGER)
    }
    const start = (e) => {
      stop()
      from = el.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null
      side = e.touches[0].clientX
      armed = false
    }
    const move = (e) => {
      if (from == null) return
      const d = e.touches[0].clientY - from
      if (d <= 0 || el.scrollTop > 0) return place(0)
      if (!pulled && (d < 8 || Math.abs(e.touches[0].clientX - side) > d)) return
      e.preventDefault()
      place(rubberband(d, 220))
      if (pulled >= TRIGGER !== armed) {
        armed = pulled >= TRIGGER
        if (armed) haptic()
      }
    }
    const end = () => {
      if (from == null) return
      from = null
      if (!pulled) return // a tap, not a pull
      const back = () => (stop = spring({ from: pulled, to: 0, onUpdate: place }))
      if (!armed) return back()
      mark.current.classList.add('is-loading')
      refresh.current()
      timer = setTimeout(() => {
        mark.current?.classList.remove('is-loading')
        back()
      }, 700)
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    return () => {
      stop()
      clearTimeout(timer)
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
    }
  }, [])
  return (
    <div className="view-scroll ptr" ref={scroller}>
      <span className="ptr__mark" ref={mark} aria-hidden="true">
        <Spinner size={18} />
      </span>
      {children}
    </div>
  )
}
