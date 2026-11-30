import { Router } from 'express'
import sharp from 'sharp'
import path from 'node:path'
import { unlink } from 'node:fs/promises'
import { q } from '../lib/db.js'
import { auth } from '../lib/auth.js'
import { upload, abs, url, UPLOADS } from '../lib/files.js'
import { photoChecks } from '../lib/photocheck.js'

// auth is per route: this router is mounted on /api, so a router-wide auth would also
// block public routes mounted after it (share page, meta, downloads).
const r = Router()
export const assetOut = (a) => ({ id: a.id, kind: a.kind, url: url(a.path), thumb: url(a.thumb || a.path), name: a.name, width: a.width, height: a.height, ai: a.ai || null, checks: a.stats || null, phash: a.phash || null, createdAt: a.created_at })

r.post('/uploads/:kind', auth, (req, res, next) => {
  if (!['photo', 'logo', 'music'].includes(req.params.kind)) return res.status(404).json({ error: 'Unknown upload type' })
  upload.array('files', 25)(req, res, async (err) => {
    if (err) return next(err)
    try {
      const out = []
      for (const f of req.files || []) {
        const rel = path.relative(UPLOADS, f.path)
        let width = null, height = null, thumb = null, checks = null
        if (req.params.kind !== 'music') {
          try {
            const m = await sharp(f.path).rotate().metadata()
            width = m.autoOrient?.width ?? m.width; height = m.autoOrient?.height ?? m.height
            if (req.params.kind === 'photo') {
              if (Math.min(width, height) < 600) { await unlink(f.path); throw Object.assign(new Error(`${f.originalname} is too small. Use photos at least 600 px on the short side.`), { status: 400 }) }
              thumb = `thumbs/${path.basename(f.path, path.extname(f.path))}.jpg`
              await sharp(f.path).rotate().resize(640, 640, { fit: 'inside' }).jpeg({ quality: 82 }).toFile(abs(thumb))
              checks = await photoChecks(abs(thumb)).catch(() => null)
            }
          } catch (e) { if (e.status) throw e; await unlink(f.path).catch(() => {}); throw Object.assign(new Error(`${f.originalname} couldn’t be read as an image`), { status: 400 }) }
        }
        const { rows } = await q('INSERT INTO assets (user_id, kind, path, thumb, name, width, height, phash, stats) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',
          [req.userId, req.params.kind, rel, thumb, f.originalname.slice(0, 200), width, height, checks?.phash ?? null, checks?.stats ?? null])
        out.push(assetOut(rows[0]))
      }
      res.status(201).json({ assets: out })
    } catch (e) { next(e) }
  })
})

r.get('/assets', auth, async (req, res, next) => {
  try {
    const kind = ['photo', 'logo', 'music'].includes(req.query.kind) ? req.query.kind : 'photo'
    const { rows } = await q('SELECT * FROM assets WHERE user_id = $1 AND kind = $2 ORDER BY id DESC LIMIT 300', [req.userId, kind])
    res.json({ assets: rows.map(assetOut) })
  } catch (e) { next(e) }
})

r.delete('/assets/:id', auth, async (req, res, next) => {
  try {
    const used = await q('SELECT 1 FROM video_photos vp JOIN videos v ON v.id = vp.video_id WHERE vp.asset_id = $1 AND v.user_id = $2 LIMIT 1', [req.params.id, req.userId])
    if (used.rows[0]) return res.status(409).json({ error: 'This photo is used in a video. Remove it from the video first.' })
    const { rows } = await q('DELETE FROM assets WHERE id = $1 AND user_id = $2 RETURNING *', [req.params.id, req.userId])
    if (!rows[0]) return res.status(404).json({ error: 'Not found' })
    for (const p of [rows[0].path, rows[0].thumb]) if (p) await unlink(abs(p)).catch(() => {})
    res.status(204).end()
  } catch (e) { next(e) }
})

export default r
