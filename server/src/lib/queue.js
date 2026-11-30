// In-process render queue: one render at a time, progress written to the renders table.
import path from 'node:path'
import { unlink } from 'node:fs/promises'
import { q } from './db.js'
import { abs, MUSIC_DIR, WORK } from './files.js'
import { renderVideo } from './render.js'
import { refund } from './credits.js'
import { brandFor } from '../routes/account.js'

export const MUSIC = { calm: 'Calm morning', bright: 'Bright & upbeat', luxe: 'Evening luxe' }
let busy = false
const live = new Map() // renderId -> progress (0..1), avoids a DB write per progress tick

export const liveProgress = (id) => live.get(id)

export async function kick() {
  if (busy) return
  busy = true
  try {
    for (;;) {
      const { rows } = await q("UPDATE renders SET status = 'rendering' WHERE id = (SELECT id FROM renders WHERE status = 'queued' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *")
      const job = rows[0]
      if (!job) break
      await runOne(job)
    }
  } finally { busy = false }
}

async function runOne(job) {
  live.set(job.id, 0)
  try {
    const v = (await q('SELECT * FROM videos WHERE id = $1', [job.video_id])).rows[0]
    const photos = (await q('SELECT vp.caption, a.path FROM video_photos vp JOIN assets a ON a.id = vp.asset_id WHERE vp.video_id = $1 ORDER BY vp.position', [job.video_id])).rows
    if (photos.length < 3) throw new Error('Add at least 3 photos to make a video')
    const brand = await brandFor(job.user_id)
    let music = null
    if (v.music in MUSIC) music = path.join(MUSIC_DIR, `${v.music}.m4a`)
    else if (v.music.startsWith('asset:')) {
      const a = (await q("SELECT path FROM assets WHERE id = $1 AND user_id = $2 AND kind = 'music'", [Number(v.music.slice(6)), job.user_id])).rows[0]
      if (a) music = abs(a.path)
    }
    const rel = `renders/${v.slug}-${job.format.replace(':', 'x')}-${job.id}.mp4`
    let last = 0
    const out = await renderVideo({
      photos: photos.map((p) => ({ path: abs(p.path), caption: p.caption || '' })),
      format: job.format, template: v.template, seconds: v.seconds, transition: v.transition, music, captions: v.captions,
      listing: { title: v.title, price: v.price, location: v.location, beds: v.beds, baths: v.baths, area: v.area },
      brand: { ...brand, logoPath: brand.logoPath ? abs(brand.logoPath) : null },
      watermark: job.watermark, workDir: path.join(WORK, `r${job.id}`), outFile: abs(rel),
    }, (p) => {
      live.set(job.id, p)
      if (p - last > 0.1) { last = p; q('UPDATE renders SET progress = $1 WHERE id = $2', [p, job.id]).catch(() => {}) }
    })
    // older renders of the same format are replaced by this one
    const old = await q("DELETE FROM renders WHERE video_id = $1 AND format = $2 AND id <> $3 AND status IN ('ready','failed') RETURNING path, poster", [job.video_id, job.format, job.id])
    for (const o of old.rows) for (const p of [o.path, o.poster]) if (p) unlink(abs(p)).catch(() => {})
    await q("UPDATE renders SET status = 'ready', progress = 1, path = $1, poster = $2, size = $3, duration = $4, finished_at = now() WHERE id = $5",
      [rel, rel.replace(/\.mp4$/, '.jpg'), out.size, out.duration, job.id])
  } catch (e) {
    console.error('render failed', job.id, e.message || e.stack || e)
    await q("UPDATE renders SET status = 'failed', error = $1, finished_at = now() WHERE id = $2", [friendly(e), job.id])
    await refund(job.user_id, job.cost, `Refund: video render #${job.id} failed`)
  } finally { live.delete(job.id) }
}

const friendly = (e) => (/at least 3 photos/.test(e.message) ? e.message : 'The video couldn’t be rendered. Your credit was refunded. Try again, or try different photos.')

// After a restart, anything mid-render goes back into the queue.
export async function recover() {
  await q("UPDATE renders SET status = 'queued', progress = 0 WHERE status = 'rendering'")
  kick()
}
