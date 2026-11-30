// Free, local photo checks (no AI): brightness, sharpness and a perceptual hash for duplicates.
import sharp from 'sharp'

const DARK = 60 // mean luminance, 0-255
const BLUR = 14 // std-dev of the Laplacian on a 480 px greyscale copy

export async function photoChecks(file) {
  const { data: g, info } = await sharp(file).rotate().resize(480, 480, { fit: 'inside' }).greyscale().raw().toBuffer({ resolveWithObject: true })
  const W = info.width, H = info.height
  let sum = 0
  for (let i = 0; i < g.length; i++) sum += g[i]
  let n = 0, m = 0, m2 = 0
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x
    const l = g[i - W] + g[i + W] + g[i - 1] + g[i + 1] - 4 * g[i]
    n++; const d = l - m; m += d / n; m2 += d * (l - m)
  }
  const px = await sharp(file).rotate().greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer()
  let bits = ''
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += px[y * 9 + x] > px[y * 9 + x + 1] ? '1' : '0'
  const phash = BigInt('0b' + bits).toString(16).padStart(16, '0')
  const brightness = Math.round(sum / g.length)
  const sharpness = Math.round(Math.sqrt(m2 / n) * 10) / 10
  const issues = []
  if (brightness < DARK) issues.push('dark')
  else if (sharpness < BLUR) issues.push('blurry') // dark photos read as soft; one issue is enough
  return { phash, stats: { brightness, sharpness, issues } }
}
