import { test } from 'node:test'
import assert from 'node:assert/strict'
import { project, rubberband, springStep } from '../src/lib/motion.js'

test('a flick projects further the faster it is, in its own direction', () => {
  assert.equal(project(0), 0)
  assert.ok(project(1000) > project(500))
  assert.ok(project(-800) < 0)
})

test('rubber-banding follows less than the finger and never passes the size', () => {
  assert.ok(rubberband(100, 400) < 100)
  assert.ok(rubberband(300, 400) - rubberband(200, 400) < rubberband(100, 400))
  assert.ok(rubberband(1e6, 400) < 400)
})

test('a critically damped spring settles without overshooting', () => {
  let s = { x: 0, v: 0 }
  let max = 0
  for (let i = 0; i < 250; i++) {
    s = springStep(s, 100, 0.004)
    max = Math.max(max, s.x)
  }
  assert.ok(Math.abs(s.x - 100) < 0.5)
  assert.ok(max <= 100.001)
})
