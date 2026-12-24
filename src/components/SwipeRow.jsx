import { useRef } from 'react'
import Icon from './Icon.jsx'
import { useDrag } from '../lib/useDrag.js'
import { haptic, project, rubberband, spring } from '../lib/motion.js'

/** A list row that a finger can swipe left to delete. The row's own buttons do the same for everyone else. */
export default function SwipeRow({ className = '', onDelete, children }) {
  const ref = useRef(null)
  const x = useRef(0)
  const stop = useRef(null)
  const from = useRef(0)
  const past = useRef(false)
  const place = (value) => {
    x.current = value
    const el = ref.current
    if (!el) return
    el.style.setProperty('--swipe', `${value}px`)
    el.classList.toggle('is-swiping', value !== 0)
  }
  useDrag(ref, {
    axis: 'x',
    onStart: () => {
      stop.current?.()
      from.current = x.current
    },
    onMove: (d) => {
      const next = from.current + d
      place(next > 0 ? rubberband(next, 80) : next)
      const over = -x.current > ref.current.offsetWidth * 0.5
      if (over !== past.current) haptic()
      past.current = over
    },
    onEnd: (_, velocity) => {
      const width = ref.current.offsetWidth
      // Deletes when the row is past half way, or flicked hard enough to get there from well along.
      const away = -x.current > width * 0.25 && -(x.current + project(velocity, 0.99)) > width * 0.5
      stop.current = spring({ from: x.current, to: away ? -width : 0, velocity, response: 0.3, onUpdate: place, onDone: away ? onDelete : undefined })
    },
  })
  return (
    <li ref={ref} className={`swipe ${className}`}>
      <span className="swipe__under" aria-hidden="true">
        <Icon name="trash" size={18} /> Delete
      </span>
      {children}
    </li>
  )
}
