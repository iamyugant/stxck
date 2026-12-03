// Avatars and ticker monograms pick across the blue end of the palette, instead of any hue on the wheel.
const HUES = [200, 210, 220, 232, 245, 257]

export function avatarHue(text, seed = 7) {
  const hash = [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, seed)
  return HUES[hash % HUES.length]
}
