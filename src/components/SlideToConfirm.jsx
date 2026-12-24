import { useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { useDrag } from '../lib/useDrag.js'
import { haptic, project, rubberband, spring } from '../lib/motion.js'

/** Drag the knob to the end to commit, so an order is never sent by a stray tap. A keyboard or screen reader presses it. */
export default function SlideToConfirm({ label, hint, tone = 'up', disabled, onConfirm }) {
  const track = useRef(null)
  const x = useRef(0)
  const stop = useRef(null)
  const [done, setDone] = useState(false)
  const travel = () => track.current.clientWidth - 56
  const place = (value) => {
    if (!track.current) return
    x.current = value
    track.current.style.setProperty('--x', `${value}px`)
    track.current.style.setProperty('--p', Math.min(1, Math.max(0, value / travel())))
  }
  const settle = (to, velocity, after) => {
    stop.current = spring({ from: x.current, to, velocity, response: 0.3, onUpdate: place, onDone: after })
  }
  const confirm = () => {
    setDone(true)
    haptic(18)
    onConfirm()
  }
  const start = useRef(0)
  useDrag(track, {
    axis: 'x',
    mouse: true,
    enabled: !disabled && !done,
    onStart: () => {
      stop.current?.()
      start.current = x.current
    },
    onMove: (d) => {
      const max = travel()
      const next = start.current + d
      place(next < 0 ? -rubberband(-next, max) : next > max ? max + rubberband(next - max, 56) : next)
    },
    onEnd: (_, velocity) => {
      const max = travel()
      // A flick counts for where it was heading, but the knob must have covered real ground first.
      const commit = x.current > max * 0.4 && x.current + project(velocity, 0.99) >= max * 0.85
      settle(commit ? max : 0, velocity, commit ? confirm : undefined)
    },
  })

  return (
    <button ref={track} type="button" className={`slide slide--${tone}`} disabled={disabled || done} onClick={(e) => e.detail === 0 && confirm()} aria-label={disabled && hint ? hint : label}>
      <span className="slide__label" aria-hidden="true">
        {disabled && hint ? hint : `Slide to ${label}`}
      </span>
      <span className="slide__knob" aria-hidden="true">
        <Icon name="chevronRight" size={22} />
      </span>
    </button>
  )
}
