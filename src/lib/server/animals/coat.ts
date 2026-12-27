import sharp from 'sharp'
import type { Coat } from '../../coat'

// Best effort for centred portraits. Compare the centre with the surroundings
// so e.g. orange paving doesn't count as ginger fur. Ignore transparent pixels.
export async function estimateCoat(image: Uint8Array): Promise<Coat | undefined> {
  const pixels = await sharp(image, { limitInputPixels: 30000000 })
    .rotate()
    .resize(64, 64)
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer()
  function sample(centre: boolean) {
    let black = 0,
      dark = 0,
      white = 0,
      grey = 0,
      orange = 0,
      brown = 0,
      total = 0
    for (let i = 0; i < 4096; i++) {
      const radius = Math.max(Math.abs((i % 64) - 32), Math.abs(Math.floor(i / 64) - 32))
      if ((centre ? radius >= 13 : radius < 22) || pixels[i * 4 + 3] < 180) continue
      const r = pixels[i * 4],
        g = pixels[i * 4 + 1],
        b = pixels[i * 4 + 2]
      const spread = Math.max(r, g, b) - Math.min(r, g, b)
      const light = (r + 2 * g + b) / 4
      total++
      if (light < 42) dark++
      if (light < 75 && spread < 55) black++
      else if (light > 185 && spread < 48) white++
      else if (spread < 24) grey++
      if (r > 135 && r - g > 15 && g - b > 12 && r - b > 52 && r - g < 2 * (g - b)) orange++
      if (light < 155 && r - b > 20 && r > g && g > b) brown++
    }
    const ratio = (n: number) => n / Math.max(1, total)
    return {
      total,
      black: ratio(black),
      dark: ratio(dark),
      white: ratio(white),
      grey: ratio(grey),
      orange: ratio(orange),
      brown: ratio(brown),
    }
  }
  const { total, black, dark, white, grey, orange, brown } = sample(true)
  if (total < 450) return
  const edge = sample(false)
  if (orange > 0.18 && dark > 0.18 && white > 0.15) return 'mixed'
  if (
    black > 0.22 &&
    white > 0.16 &&
    black + white > 0.48 &&
    dark > 0.1 &&
    brown < 0.25 &&
    orange < 0.08
  )
    return 'tuxedo'
  if (black > 0.5 && dark > 0.26 && white < 0.12 && (black - edge.black > 0.2 || black > 0.88))
    return 'black'
  if (orange > 0.18 && (orange - edge.orange > 0.1 || orange > 0.68) && black < 0.15)
    return 'ginger'
  if (white > 0.78 && black < 0.06) return 'white'
  if (brown > 0.4 && black > 0.22 && dark < 0.15 && orange < 0.08 && brown - edge.brown > 0.18)
    return 'tabby'
  if (grey > 0.94 && grey - edge.grey > 0.25) return 'grey'
}
