// Short silent looping clips (one per sample photo) for the marketing site: a slow camera move that plays
// forward then backward, so the loop is seamless. Run: node scripts/make-clips.js
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import ffmpeg from 'ffmpeg-static'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const out = path.join(root, 'client/public/samples/clips')
const W = 960, H = 720, FPS = 30, SECS = 3.5, F = Math.round(SECS * FPS)
const p = `(1-cos(PI*on/${F}))/2`
const MOVES = {
  in: { z: `1.02+0.12*${p}`, x: 'iw/2-(iw/zoom/2)', y: 'ih/2-(ih/zoom/2)' },
  right: { z: '1.14', x: `(iw-iw/zoom)*${p}`, y: 'ih/2-(ih/zoom/2)' },
  left: { z: '1.14', x: `(iw-iw/zoom)*(1-${p})`, y: 'ih/2-(ih/zoom/2)' },
  up: { z: '1.12', x: 'iw/2-(iw/zoom/2)', y: `(ih-ih/zoom)*(1-${p})` },
}
const PHOTOS = { exterior: 'right', 'living-lake': 'in', kitchen: 'left', bedroom: 'in', bathroom: 'up', dining: 'right', 'living-luxury': 'left', 'living-blue': 'in' }
await import('node:fs').then((fs) => fs.mkdirSync(out, { recursive: true }))
for (const [name, mv] of Object.entries(PHOTOS)) {
  const still = path.join(root, 'server/.work', `clip-${name}.jpg`)
  await import('node:fs').then((fs) => fs.mkdirSync(path.dirname(still), { recursive: true }))
  await sharp(path.join(root, 'samples', `${name}.jpg`)).resize(W * 2, H * 2, { fit: 'cover' }).jpeg({ quality: 90 }).toFile(still)
  const m = MOVES[mv]
  const vf = `zoompan=z='${m.z}':x='${m.x}':y='${m.y}':d=${F}:s=${W}x${H}:fps=${FPS},split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1,format=yuv420p`
  const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', still, '-filter_complex', vf, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-movflags', '+faststart', path.join(out, `${name}.mp4`)])
  console.log(name, r.status === 0 ? 'ok' : String(r.stderr))
}
