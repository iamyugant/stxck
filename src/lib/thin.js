// Chart points dominate a stored chat and would fill the 5MB quota within a few dozen analyses.
// 48 evenly spaced samples, first and last kept, redraw the same shape at a third of the size.
export const SAMPLES = 48

export function thin(points) {
  if (!Array.isArray(points) || points.length <= SAMPLES) return points
  const step = (points.length - 1) / (SAMPLES - 1)
  return Array.from({ length: SAMPLES }, (_, i) => points[Math.round(i * step)])
}
