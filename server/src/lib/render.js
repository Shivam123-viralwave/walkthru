// Walkthru render engine: listing photos -> WhatsApp-ready MP4 (H.264 + AAC, faststart, < 16 MB).
// Each photo becomes a camera-move clip (zoompan), captions are SVG -> PNG overlays (sharp),
// clips are joined with xfade, and an agent end card closes the video.
import { spawn } from 'node:child_process'
import { mkdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import ffmpegPath from 'ffmpeg-static'

export const FORMATS = {
  '9:16': { w: 1080, h: 1920, label: 'Vertical · Reels, Status, Shorts' },
  '1:1': { w: 1080, h: 1080, label: 'Square · Feed posts' },
  '16:9': { w: 1920, h: 1080, label: 'Landscape · YouTube, portals' },
}

export const TEMPLATES = {
  classic: { label: 'Classic', seconds: 3, transition: 'fade', tDur: 0.6, title: 'serif', dark: false },
  luxury: { label: 'Luxury', seconds: 4, transition: 'fadeblack', tDur: 0.9, title: 'serif', dark: true },
  fast: { label: 'Fast cut', seconds: 2, transition: 'smoothleft', tDur: 0.35, title: 'sans', dark: false },
}
export const TRANSITIONS = ['fade', 'fadeblack', 'dissolve', 'smoothleft', 'smoothup', 'circleopen', 'wipeleft', 'slideleft']

const FPS = 30
const WA_LIMIT = 15.5 * 1024 * 1024 // stay under WhatsApp's 16 MB video limit
const SERIF = 'Noto Serif Display'
const SANS = 'Noto Sans'

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c])

// Greedy word wrap by an approximate glyph width (0.55em for sans, 0.5em for serif display).
function wrap(text, maxWidth, size, ratio = 0.55, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  const perLine = Math.max(6, Math.floor(maxWidth / (size * ratio)))
  const lines = []
  let cur = ''
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > perLine && cur) { lines.push(cur); cur = w } else cur = (cur + ' ' + w).trim()
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…' }
  return lines
}

const specLine = (l) => [l.beds && `${l.beds} Bed`, l.baths && `${l.baths} Bath`, l.area && l.area].filter(Boolean).join('  ·  ')

async function logoTag(logoPath, maxH) {
  if (!logoPath) return null
  const buf = await sharp(logoPath).resize({ height: maxH, width: maxH * 4, fit: 'inside' }).png().toBuffer()
  const m = await sharp(buf).metadata()
  return { href: `data:image/png;base64,${buf.toString('base64')}`, w: m.width, h: m.height }
}

// Overlay for a photo clip: bottom scrim + room caption; the first clip also carries the listing title.
async function photoOverlay({ w, h, caption, first, listing, brand, tpl, watermark, logo }) {
  const s = Math.min(w, h) / 1080 // scale unit
  const pad = Math.round(64 * s)
  const accent = brand.color || '#C8553D'
  const parts = []
  const titleFont = tpl.title === 'serif' ? SERIF : SANS
  if (first) {
    const tSize = Math.round((h > w ? 92 : 76) * s)
    const lines = wrap(listing.title || 'New listing', w - pad * 2, tSize, tpl.title === 'serif' ? 0.5 : 0.58, 2)
    const blockH = lines.length * tSize * 1.08 + 220 * s
    parts.push(`<rect x="0" y="${h - blockH - 160 * s}" width="${w}" height="${blockH + 160 * s}" fill="url(#scrim)"/>`)
    let y = h - blockH + 20 * s
    if (listing.price) {
      parts.push(`<rect x="${pad}" y="${y - 52 * s}" rx="${10 * s}" width="${(String(listing.price).length * 27 + 44) * s}" height="${68 * s}" fill="${esc(accent)}"/>`)
      parts.push(`<text x="${pad + 22 * s}" y="${y - 6 * s}" font-family="${SANS}" font-weight="700" font-size="${44 * s}" fill="#fff">${esc(listing.price)}</text>`)
      y += 40 * s
    }
    for (const ln of lines) { y += tSize * 1.08; parts.push(`<text x="${pad}" y="${y}" font-family="${titleFont}" font-weight="${tpl.title === 'serif' ? 400 : 700}" font-size="${tSize}" fill="#fff">${esc(ln)}</text>`) }
    const sub = [listing.location, specLine(listing)].filter(Boolean)
    sub.forEach((t, i) => parts.push(`<text x="${pad}" y="${y + (58 + i * 50) * s}" font-family="${SANS}" font-size="${36 * s}" fill="#fff" fill-opacity="${i ? 0.8 : 0.95}">${esc(t)}</text>`))
  } else if (caption) {
    const cSize = Math.round(46 * s)
    parts.push(`<rect x="0" y="${h - 420 * s}" width="${w}" height="${420 * s}" fill="url(#scrim)"/>`)
    parts.push(`<rect x="${pad}" y="${h - pad - 96 * s}" width="${8 * s}" height="${62 * s}" fill="${esc(accent)}"/>`)
    parts.push(`<text x="${pad + 30 * s}" y="${h - pad - 48 * s}" font-family="${titleFont}" font-weight="${tpl.title === 'serif' ? 400 : 700}" font-size="${cSize}" fill="#fff">${esc(caption)}</text>`)
  }
  // top-left brand mark on every clip
  if (logo) parts.push(`<image x="${pad}" y="${pad}" width="${logo.w}" height="${logo.h}" href="${logo.href}"/>`)
  else if (brand.brokerage || brand.agentName) parts.push(`<text x="${pad}" y="${pad + 34 * s}" font-family="${SANS}" font-weight="700" font-size="${32 * s}" fill="#fff" fill-opacity="0.92" style="paint-order:stroke" stroke="#000" stroke-opacity="0.25" stroke-width="${4 * s}">${esc(brand.brokerage || brand.agentName)}</text>`)
  if (watermark) parts.push(`<text x="${w - pad}" y="${pad + 30 * s}" text-anchor="end" font-family="${SANS}" font-weight="700" font-size="${28 * s}" fill="#fff" fill-opacity="0.85" style="paint-order:stroke" stroke="#000" stroke-opacity="0.3" stroke-width="${4 * s}">Made with Walkthru</text>`)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.72"/></linearGradient></defs>${parts.join('')}</svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}

// Closing card: agent, brokerage and how to reach them.
async function endCard({ w, h, listing, brand, tpl, logo, cover }) {
  const s = Math.min(w, h) / 1080
  const accent = brand.color || '#C8553D'
  const dark = tpl.dark
  const bg = dark ? '#121417' : '#FAF8F4'
  const fg = dark ? '#FFFFFF' : '#14161A'
  const muted = dark ? '#B9BDC3' : '#5C6066'
  const cx = w / 2
  const lines = []
  let y = h / 2 - (h > w ? 300 : 230) * s
  if (logo) { lines.push(`<image x="${cx - logo.w / 2}" y="${y - logo.h}" width="${logo.w}" height="${logo.h}" href="${logo.href}"/>`); y += 70 * s }
  lines.push(`<text x="${cx}" y="${y + 40 * s}" text-anchor="middle" font-family="${SANS}" font-size="${32 * s}" letter-spacing="${6 * s}" fill="${muted}">BOOK A VISIT</text>`)
  y += 150 * s
  const name = brand.agentName || brand.brokerage || 'Your agent'
  lines.push(`<text x="${cx}" y="${y}" text-anchor="middle" font-family="${tpl.title === 'serif' ? SERIF : SANS}" font-weight="${tpl.title === 'serif' ? 400 : 700}" font-size="${96 * s}" fill="${fg}">${esc(name)}</text>`)
  if (brand.brokerage && brand.agentName) { y += 70 * s; lines.push(`<text x="${cx}" y="${y}" text-anchor="middle" font-family="${SANS}" font-size="${38 * s}" fill="${muted}">${esc(brand.brokerage)}</text>`) }
  if (brand.phone) {
    y += 130 * s
    const label = `WhatsApp  ${brand.phone}`
    const bw = (label.length * 25 + 120) * s
    lines.push(`<rect x="${cx - bw / 2}" y="${y - 70 * s}" width="${bw}" height="${106 * s}" rx="${53 * s}" fill="${esc(accent)}"/>`)
    lines.push(`<text x="${cx}" y="${y + 3 * s}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="${44 * s}" fill="#fff">${esc(label)}</text>`)
  }
  if (listing.title) { y += 150 * s; wrap(listing.title, w - 200 * s, 34 * s, 0.55, 2).forEach((ln, i) => lines.push(`<text x="${cx}" y="${y + i * 46 * s}" text-anchor="middle" font-family="${SANS}" font-size="${34 * s}" fill="${muted}">${esc(ln)}</text>`)) }
  const bgImg = cover ? `<image x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${(await sharp(cover).resize(Math.round(w / 8), Math.round(h / 8), { fit: 'cover' }).blur(3).jpeg().toBuffer()).toString('base64')}" opacity="0.18"/>` : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${bgImg}${lines.join('')}</svg>`
  return sharp(Buffer.from(svg)).jpeg({ quality: 92 }).toBuffer()
}

// Camera moves cycle through the photos so consecutive shots never repeat the same move.
const MOVES = ['in', 'right', 'out', 'left', 'up']
function zoompanExpr(move, frames) {
  const p = `(1-cos(PI*on/${frames}))/2` // ease in-out 0..1
  const cx = 'iw/2-(iw/zoom/2)'
  const cy = 'ih/2-(ih/zoom/2)'
  switch (move) {
    case 'in': return { z: `1.02+0.14*${p}`, x: cx, y: cy }
    case 'out': return { z: `1.16-0.14*${p}`, x: cx, y: cy }
    case 'right': return { z: '1.18', x: `(iw-iw/zoom)*${p}`, y: cy }
    case 'left': return { z: '1.18', x: `(iw-iw/zoom)*(1-${p})`, y: cy }
    default: return { z: '1.16', x: cx, y: `(ih-ih/zoom)*(1-${p})` }
  }
}

function run(args, totalSec, onProgress) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let err = ''
    p.stdout.on('data', (d) => {
      const m = /out_time_us=(\d+)/.exec(String(d))
      if (m && onProgress) onProgress(Math.min(0.99, Number(m[1]) / 1e6 / totalSec))
    })
    p.stderr.on('data', (d) => { err = (err + d).slice(-4000) })
    p.on('error', reject)
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}: ${err.split('\n').slice(-6).join(' ')}`))))
  })
}

/**
 * @param {object} o
 * @param {{path:string, caption?:string}[]} o.photos  absolute paths, in order
 * @param {'9:16'|'1:1'|'16:9'} o.format
 * @param {keyof TEMPLATES} o.template
 * @param {number} [o.seconds]  seconds per photo
 * @param {string} [o.transition]
 * @param {string|null} o.music  absolute path or null
 * @param {boolean} o.captions
 * @param {object} o.listing  { title, price, location, beds, baths, area }
 * @param {object} o.brand    { agentName, brokerage, phone, color, logoPath }
 * @param {boolean} o.watermark
 * @param {string} o.workDir  scratch folder (removed afterwards)
 * @param {string} o.outFile  .mp4 path; a poster .jpg is written next to it
 */
export async function renderVideo(o, onProgress) {
  const fmt = FORMATS[o.format] || FORMATS['9:16']
  const tpl = TEMPLATES[o.template] || TEMPLATES.classic
  const { w, h } = fmt
  const secs = Math.min(6, Math.max(1.5, Number(o.seconds) || tpl.seconds))
  const tr = TRANSITIONS.includes(o.transition) ? o.transition : tpl.transition
  const T = Math.min(tpl.tDur, secs / 3)
  const endSecs = 3.5
  await mkdir(o.workDir, { recursive: true })
  const logo = await logoTag(o.brand.logoPath, Math.round(90 * Math.min(w, h) / 1080))

  // 1. Prepare stills at 2x output size (smooth sub-pixel motion) and caption overlays.
  const U = 2
  const inputs = []
  for (let i = 0; i < o.photos.length; i++) {
    const still = path.join(o.workDir, `p${i}.jpg`)
    await sharp(o.photos[i].path).rotate().resize(w * U, h * U, { fit: 'cover', position: 'attention' }).jpeg({ quality: 90 }).toFile(still)
    const ovl = path.join(o.workDir, `o${i}.png`)
    await sharp(await photoOverlay({ w, h, caption: o.captions ? o.photos[i].caption : '', first: i === 0, listing: o.listing, brand: o.brand, tpl, watermark: o.watermark, logo })).toFile(ovl)
    inputs.push({ still, ovl })
  }
  const end = path.join(o.workDir, 'end.jpg')
  await sharp(await endCard({ w, h, listing: o.listing, brand: o.brand, tpl, logo, cover: o.photos[0].path })).resize(w * U, h * U).toFile(end)

  // 2. Build one filter graph.
  const args = ['-y', '-hide_banner', '-loglevel', 'error', '-progress', 'pipe:1', '-nostats']
  const filters = []
  const clips = [...inputs.map((x) => ({ ...x, secs })), { still: end, ovl: null, secs: endSecs }]
  let idx = 0
  clips.forEach((c, i) => {
    args.push('-i', c.still); const si = idx++
    let oi = null
    if (c.ovl) { args.push('-loop', '1', '-t', String(c.secs), '-framerate', String(FPS), '-i', c.ovl); oi = idx++ }
    const frames = Math.round(c.secs * FPS)
    const m = zoompanExpr(c.ovl ? MOVES[i % MOVES.length] : 'in', frames)
    const zp = c.ovl ? m : { z: `1+0.04*(1-cos(PI*on/${frames}))/2`, x: m.x, y: m.y }
    filters.push(`[${si}:v]zoompan=z='${zp.z}':x='${zp.x}':y='${zp.y}':d=${frames}:s=${w}x${h}:fps=${FPS},setsar=1,format=yuv420p[z${i}]`)
    if (oi !== null) {
      // caption slides in shortly after the shot starts
      filters.push(`[${oi}:v]format=rgba,fade=in:st=${(i === 0 ? 0.25 : 0.35).toFixed(2)}:d=0.5:alpha=1[ov${i}]`)
      filters.push(`[z${i}][ov${i}]overlay=0:0:format=auto,format=yuv420p[c${i}]`)
    } else filters.push(`[z${i}]null[c${i}]`)
  })
  let prev = 'c0'
  let offset = clips[0].secs - T
  for (let i = 1; i < clips.length; i++) {
    const out = i === clips.length - 1 ? 'vout' : `x${i}`
    filters.push(`[${prev}][c${i}]xfade=transition=${i === clips.length - 1 ? 'fade' : tr}:duration=${T.toFixed(2)}:offset=${offset.toFixed(3)}[${out}]`)
    prev = out
    offset += clips[i].secs - T
  }
  const total = clips.reduce((a, c) => a + c.secs, 0) - T * (clips.length - 1)
  filters.push(`[vout]fade=in:st=0:d=0.4[vfinal]`)

  let audio = null
  if (o.music) {
    args.push('-stream_loop', '-1', '-i', o.music); audio = idx++
    filters.push(`[${audio}:a]atrim=0:${total.toFixed(3)},asetpts=N/SR/TB,afade=t=in:st=0:d=0.8,afade=t=out:st=${Math.max(0, total - 2).toFixed(3)}:d=2,volume=0.9[aout]`)
  }

  // Bitrate budget keeps the file under WhatsApp's limit whatever the length.
  const audioKbps = audio !== null ? 128 : 0
  const budgetKbps = Math.floor((WA_LIMIT * 8) / 1000 / total) - audioKbps - 60
  const vKbps = Math.max(900, Math.min(w * h >= 1920 * 1080 ? 4200 : 3200, budgetKbps))
  args.push('-filter_complex', filters.join(';'), '-map', '[vfinal]')
  if (audio !== null) args.push('-map', '[aout]', '-c:a', 'aac', '-b:a', `${audioKbps}k`, '-ac', '2', '-ar', '44100')
  args.push('-c:v', 'libx264', '-preset', 'veryfast', '-profile:v', 'high', '-level', '4.1', '-pix_fmt', 'yuv420p',
    '-b:v', `${vKbps}k`, '-maxrate', `${Math.round(vKbps * 1.25)}k`, '-bufsize', `${vKbps * 2}k`,
    '-r', String(FPS), '-t', total.toFixed(3), '-movflags', '+faststart', o.outFile)

  try {
    await run(args, total, onProgress)
    const poster = o.outFile.replace(/\.mp4$/, '.jpg')
    await run(['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(Math.min(1.4, secs * 0.6)), '-i', o.outFile, '-frames:v', '1', '-q:v', '3', poster], 1)
    const { size } = await stat(o.outFile)
    return { duration: Math.round(total * 10) / 10, size, width: w, height: h, poster }
  } finally {
    await rm(o.workDir, { recursive: true, force: true })
  }
}
