// Avatars and ticker monograms pick across the blue end of the palette. Nothing below 198 (teal means price up)
// or above 230 (reads purple).
const HUES = [198, 204, 210, 216, 222, 230]

export function avatarHue(text, seed = 7) {
  const hash = [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, seed)
  return HUES[hash % HUES.length]
}
