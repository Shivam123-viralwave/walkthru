import { Router } from 'express'
import crypto from 'node:crypto'
import { unlink } from 'node:fs/promises'
import Anthropic from '@anthropic-ai/sdk'
import { q, pool } from '../lib/db.js'
import { auth } from '../lib/auth.js'
import { abs, url } from '../lib/files.js'
import { charge } from '../lib/credits.js'
import { FORMATS, TEMPLATES, TRANSITIONS } from '../lib/render.js'
import { kick, liveProgress, MUSIC } from '../lib/queue.js'
import { brandFor } from './account.js'

const r = Router()
const MAX_PHOTOS = 25
const slugify = (s) => (String(s || 'listing').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'listing') + '-' + crypto.randomBytes(3).toString('hex')

const renderOut = (x) => ({ id: x.id, format: x.format, status: x.status, progress: liveProgress(x.id) ?? x.progress, error: x.error, url: url(x.path), poster: url(x.poster), size: x.size, duration: x.duration, watermark: x.watermark, createdAt: x.created_at, finishedAt: x.finished_at })
const videoOut = (v, photos = [], renders = []) => ({
  id: v.id, slug: v.slug, title: v.title, price: v.price, location: v.location, beds: v.beds, baths: v.baths, area: v.area, highlights: v.highlights, caption: v.caption,
  template: v.template, seconds: v.seconds, transition: v.transition, music: v.music, captions: v.captions, views: v.views, createdAt: v.created_at, updatedAt: v.updated_at,
  photos: photos.map((p) => ({ assetId: p.asset_id, caption: p.caption || '', url: url(p.path), thumb: url(p.thumb || p.path) })),
  renders: renders.map(renderOut),
})

async function load(id, userId) {
  const v = (await q('SELECT * FROM videos WHERE id = $1 AND user_id = $2', [id, userId])).rows[0]
  if (!v) return null
  const photos = (await q('SELECT vp.asset_id, vp.caption, a.path, a.thumb FROM video_photos vp JOIN assets a ON a.id = vp.asset_id WHERE vp.video_id = $1 ORDER BY vp.position', [id])).rows
  const renders = (await q('SELECT * FROM renders WHERE video_id = $1 ORDER BY id DESC', [id])).rows
  return videoOut(v, photos, renders)
}

const clean = (b) => {
  const s = (k, n = 120) => (b[k] === undefined ? undefined : String(b[k] ?? '').trim().slice(0, n) || null)
  return {
    title: b.title === undefined ? undefined : String(b.title || '').trim().slice(0, 90),
    price: s('price', 40), location: s('location', 90), beds: s('beds', 10), baths: s('baths', 10), area: s('area', 30),
    highlights: s('highlights', 600), caption: s('caption', 2000),
    template: b.template === undefined ? undefined : (b.template in TEMPLATES ? b.template : 'classic'),
    seconds: b.seconds === undefined ? undefined : (b.seconds === null ? null : Math.min(6, Math.max(1.5, Number(b.seconds) || 3))),
    transition: b.transition === undefined ? undefined : (TRANSITIONS.includes(b.transition) ? b.transition : null),
    music: b.music === undefined ? undefined : (b.music in MUSIC || b.music === 'none' || /^asset:\d+$/.test(b.music) ? b.music : 'calm'),
    captions: b.captions === undefined ? undefined : !!b.captions,
  }
}

async function setPhotos(c, videoId, userId, photos) {
  if (!Array.isArray(photos)) return
  if (photos.length > MAX_PHOTOS) throw Object.assign(new Error(`Use up to ${MAX_PHOTOS} photos per video`), { status: 400 })
  const ids = photos.map((p) => Number(p.assetId))
  const own = await c.query("SELECT id FROM assets WHERE user_id = $1 AND kind = 'photo' AND id = ANY($2)", [userId, ids])
  if (own.rows.length !== new Set(ids).size) throw Object.assign(new Error('Some photos were not found. Upload them again.'), { status: 400 })
  await c.query('DELETE FROM video_photos WHERE video_id = $1', [videoId])
  for (let i = 0; i < photos.length; i++) await c.query('INSERT INTO video_photos (video_id, position, asset_id, caption) VALUES ($1,$2,$3,$4)', [videoId, i, ids[i], String(photos[i].caption || '').trim().slice(0, 40) || null])
}

// ---------- public (no auth) ----------
r.get('/public/v/:slug', async (req, res, next) => {
  try {
    const v = (await q('UPDATE videos SET views = views + 1 WHERE slug = $1 RETURNING *', [req.params.slug])).rows[0]
    if (!v) return res.status(404).json({ error: 'This video link is no longer available' })
    const renders = (await q("SELECT * FROM renders WHERE video_id = $1 AND status = 'ready' ORDER BY id DESC", [v.id])).rows
    const photos = (await q('SELECT vp.asset_id, vp.caption, a.path, a.thumb FROM video_photos vp JOIN assets a ON a.id = vp.asset_id WHERE vp.video_id = $1 ORDER BY vp.position', [v.id])).rows
    const { logoPath: _l, logoAssetId: _a, ...brand } = await brandFor(v.user_id)
    const out = videoOut(v, photos, renders)
    delete out.views
    res.json({ video: out, brand })
  } catch (e) { next(e) }
})
r.post('/public/v/:slug/lead', async (req, res, next) => {
  try {
    const v = (await q('SELECT id FROM videos WHERE slug = $1', [req.params.slug])).rows[0]
    if (v) await q('INSERT INTO leads (video_id) VALUES ($1)', [v.id])
    res.status(204).end()
  } catch (e) { next(e) }
})

// ---------- signed in ----------
r.get('/meta', (_q, res) => res.json({
  formats: Object.entries(FORMATS).map(([id, f]) => ({ id, ...f })),
  templates: Object.entries(TEMPLATES).map(([id, t]) => ({ id, label: t.label, seconds: t.seconds, transition: t.transition })),
  transitions: TRANSITIONS,
  music: Object.entries(MUSIC).map(([id, label]) => ({ id, label, url: `/api/music/${id}` })),
  captionAI: !!process.env.ANTHROPIC_API_KEY,
  maxPhotos: MAX_PHOTOS,
}))

r.get('/videos', auth, async (req, res, next) => {
  try {
    const { rows } = await q(`SELECT v.*, (SELECT a.thumb FROM video_photos vp JOIN assets a ON a.id = vp.asset_id WHERE vp.video_id = v.id ORDER BY vp.position LIMIT 1) AS cover,
      (SELECT count(*) FROM video_photos WHERE video_id = v.id)::int AS photo_count,
      (SELECT count(*) FROM leads WHERE video_id = v.id)::int AS leads,
      (SELECT json_agg(json_build_object('id', id, 'format', format, 'status', status, 'poster', poster) ORDER BY id DESC) FROM renders WHERE video_id = v.id) AS renders
      FROM videos v WHERE v.user_id = $1 ORDER BY v.updated_at DESC`, [req.userId])
    res.json({ videos: rows.map((v) => ({ id: v.id, slug: v.slug, title: v.title, price: v.price, location: v.location, template: v.template, views: v.views, leads: v.leads, photoCount: v.photo_count, cover: url(v.cover), updatedAt: v.updated_at,
      renders: (v.renders || []).map((x) => ({ ...x, poster: url(x.poster) })) })) })
  } catch (e) { next(e) }
})

r.post('/videos', auth, async (req, res, next) => {
  const c = await pool.connect()
  try {
    const b = clean(req.body || {})
    await c.query('BEGIN')
    const { rows } = await c.query(`INSERT INTO videos (user_id, slug, title, price, location, beds, baths, area, highlights, template, seconds, transition, music, captions)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
      [req.userId, slugify(b.title), b.title || '', b.price ?? null, b.location ?? null, b.beds ?? null, b.baths ?? null, b.area ?? null, b.highlights ?? null, b.template || 'classic', b.seconds ?? null, b.transition ?? null, b.music || 'calm', b.captions ?? true])
    await setPhotos(c, rows[0].id, req.userId, req.body?.photos || [])
    await c.query('COMMIT')
    res.status(201).json({ video: await load(rows[0].id, req.userId) })
  } catch (e) { await c.query('ROLLBACK'); next(e) } finally { c.release() }
})

r.get('/videos/:id', auth, async (req, res, next) => {
  try { const v = await load(req.params.id, req.userId); v ? res.json({ video: v }) : res.status(404).json({ error: 'Video not found' }) } catch (e) { next(e) }
})

r.patch('/videos/:id', auth, async (req, res, next) => {
  const c = await pool.connect()
  try {
    const b = clean(req.body || {})
    const sets = [], vals = []
    for (const [k, v] of Object.entries(b)) if (v !== undefined) { vals.push(v); sets.push(`${k} = $${vals.length}`) }
    await c.query('BEGIN')
    vals.push(req.params.id, req.userId)
    const { rows } = await c.query(`UPDATE videos SET ${[...sets, 'updated_at = now()'].join(', ')} WHERE id = $${vals.length - 1} AND user_id = $${vals.length} RETURNING id`, vals)
    if (!rows[0]) { await c.query('ROLLBACK'); return res.status(404).json({ error: 'Video not found' }) }
    await setPhotos(c, rows[0].id, req.userId, req.body?.photos)
    await c.query('COMMIT')
    res.json({ video: await load(req.params.id, req.userId) })
  } catch (e) { await c.query('ROLLBACK'); next(e) } finally { c.release() }
})

r.delete('/videos/:id', auth, async (req, res, next) => {
  try {
    const busy = await q("SELECT 1 FROM renders WHERE video_id = $1 AND status IN ('queued','rendering')", [req.params.id])
    if (busy.rows[0]) return res.status(409).json({ error: 'Wait for the render to finish before deleting this video' })
    const out = await q('SELECT r.path, r.poster FROM renders r JOIN videos v ON v.id = r.video_id WHERE v.id = $1 AND v.user_id = $2', [req.params.id, req.userId])
    const { rowCount } = await q('DELETE FROM videos WHERE id = $1 AND user_id = $2', [req.params.id, req.userId])
    if (!rowCount) return res.status(404).json({ error: 'Video not found' })
    for (const o of out.rows) for (const p of [o.path, o.poster]) if (p) unlink(abs(p)).catch(() => {})
    res.status(204).end()
  } catch (e) { next(e) }
})

r.post('/videos/:id/render', auth, async (req, res, next) => {
  try {
    const format = req.body?.format in FORMATS ? req.body.format : null
    if (!format) return res.status(400).json({ error: 'Choose a format: 9:16, 1:1 or 16:9' })
    const v = await load(req.params.id, req.userId)
    if (!v) return res.status(404).json({ error: 'Video not found' })
    if (v.photos.length < 3) return res.status(400).json({ error: 'Add at least 3 photos to make a video' })
    if (!v.title) return res.status(400).json({ error: 'Give the listing a title first' })
    if (v.renders.some((x) => x.format === format && (x.status === 'queued' || x.status === 'rendering'))) return res.status(409).json({ error: 'This format is already rendering' })
    const u = (await q('SELECT plan FROM users WHERE id = $1', [req.userId])).rows[0]
    await charge(req.userId, 1, `Video render: ${v.title} (${format})`)
    const { rows } = await q('INSERT INTO renders (video_id, user_id, format, cost, watermark) VALUES ($1,$2,$3,1,$4) RETURNING *', [v.id, req.userId, format, u.plan === 'free'])
    kick()
    res.status(202).json({ render: renderOut(rows[0]) })
  } catch (e) { next(e) }
})

r.get('/renders/:id', auth, async (req, res, next) => {
  try {
    const { rows } = await q('SELECT * FROM renders WHERE id = $1 AND user_id = $2', [req.params.id, req.userId])
    rows[0] ? res.json({ render: renderOut(rows[0]) }) : res.status(404).json({ error: 'Not found' })
  } catch (e) { next(e) }
})

// Download with a readable file name (works for the public share page too).
r.get('/download/:slug/:id', async (req, res, next) => {
  try {
    const { rows } = await q("SELECT r.path, r.format, v.slug FROM renders r JOIN videos v ON v.id = r.video_id WHERE r.id = $1 AND v.slug = $2 AND r.status = 'ready'", [req.params.id, req.params.slug])
    if (!rows[0]) return res.status(404).json({ error: 'Not found' })
    res.download(abs(rows[0].path), `${rows[0].slug.replace(/-[0-9a-f]{6}$/, '')}-${rows[0].format.replace(':', 'x')}.mp4`)
  } catch (e) { next(e) }
})

// ---------- AI caption ----------
const MODEL = process.env.CAPTION_MODEL || 'claude-opus-5-5'
let client = null
r.post('/videos/:id/caption', auth, async (req, res, next) => {
  try {
    if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'AI captions aren’t connected yet: add ANTHROPIC_API_KEY to server/.env. You can still write your own caption.' })
    const v = await load(req.params.id, req.userId)
    if (!v) return res.status(404).json({ error: 'Video not found' })
    const brand = await brandFor(req.userId)
    const tone = ['friendly', 'premium', 'short'].includes(req.body?.tone) ? req.body.tone : 'friendly'
    client ||= new Anthropic()
    const facts = [
      `Title: ${v.title}`, v.price && `Price: ${v.price}`, v.location && `Location: ${v.location}`, v.beds && `Bedrooms: ${v.beds}`, v.baths && `Bathrooms: ${v.baths}`, v.area && `Area: ${v.area}`,
      v.highlights && `Highlights from the agent: ${v.highlights}`, v.photos.some((p) => p.caption) && `Rooms shown: ${v.photos.map((p) => p.caption).filter(Boolean).join(', ')}`,
      brand.agentName && `Agent: ${brand.agentName}${brand.brokerage ? `, ${brand.brokerage}` : ''}`, brand.phone && `Contact: ${brand.phone}`,
    ].filter(Boolean).join('\n')
    const response = await client.beta.messages.create({
      model: MODEL, max_tokens: 1500,
      system: `You write captions for real-estate listing videos that agents send to clients on WhatsApp and post on Instagram.
Write in plain text (WhatsApp formatting like *bold* is fine, no markdown headings). Use only the facts given; never invent amenities, prices, distances or legal claims.
Tone: ${tone === 'premium' ? 'polished and premium' : tone === 'short' ? 'very short, 2-3 lines' : 'warm and friendly'}.
Structure: a one-line hook, 2-4 short lines of key facts (emoji bullets are fine), a call to action to message the agent for a visit, then 5-8 relevant hashtags on the last line.
Return only the caption.`,
      messages: [{ role: 'user', content: facts }],
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    })
    if (response.stop_reason === 'refusal') return res.status(422).json({ error: 'The caption couldn’t be written for this listing. Try editing the details.' })
    const caption = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim()
    res.json({ caption })
  } catch (e) { next(e) }
})

export default r
