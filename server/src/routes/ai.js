import { Router } from 'express'
import { readFile } from 'node:fs/promises'
import { q } from '../lib/db.js'
import { auth } from '../lib/auth.js'
import { abs } from '../lib/files.js'
import { chat, aiEnabled, limit } from '../lib/ai.js'

const r = Router()
const ISSUES = ['blurry', 'dark', 'cluttered', 'tilted']
const SMALL = new Set(['and', 'or', 'of', 'with', 'in', 'on', 'the', 'a', 'to'])
const title = (s) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 40).split(' ')
  .map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ')
const need = (_q, res, next) => (aiEnabled() ? next() : res.status(503).json({ error: 'AI isn’t connected: the server has no DeepSeek API key.' }))

const PHOTO_PROMPT = `This is one photo from a real-estate listing. Reply with JSON only:
{"room": "room or area in 1-4 words, e.g. Kitchen, Master Bedroom, Living Room, Bathroom, Balcony, Exterior, Swimming Pool, Building Lobby",
 "features": ["up to 4 short selling points that are clearly visible, 2-5 words each"],
 "quality": 1-10 rating of how good this photo is as a listing photo (sharpness, light, composition, tidiness),
 "issues": subset of ["blurry","dark","cluttered","tilted"] that clearly apply, or []}
Describe only what you can see. Do not guess locations, prices or sizes.`

async function analyse(a) {
  const img = await readFile(abs(a.thumb || a.path))
  const out = await chat({ user: PHOTO_PROMPT, images: [img], json: true, maxTokens: 900 })
  return {
    room: title(out.room) || null,
    features: (Array.isArray(out.features) ? out.features : []).map((f) => String(f).trim().slice(0, 60)).filter(Boolean).slice(0, 4),
    quality: Math.min(10, Math.max(1, Math.round(Number(out.quality)) || 5)),
    issues: (Array.isArray(out.issues) ? out.issues : []).filter((x) => ISSUES.includes(x)),
  }
}

// Room name, visible features, quality and issues for each photo. Cached on the asset.
r.post('/ai/photos', auth, need, async (req, res, next) => {
  try {
    const ids = [...new Set((Array.isArray(req.body?.assetIds) ? req.body.assetIds : []).map(Number).filter(Number.isInteger))].slice(0, 25)
    if (!ids.length) return res.status(400).json({ error: 'No photos to analyse' })
    const { rows } = await q("SELECT id, path, thumb, ai FROM assets WHERE user_id = $1 AND kind = 'photo' AND id = ANY($2)", [req.userId, ids])
    const todo = rows.filter((a) => !a.ai || req.body?.refresh)
    if (todo.length) limit(req.userId, 'photo', todo.length)
    const results = new Map(rows.filter((a) => a.ai && !req.body?.refresh).map((a) => [a.id, a.ai]))
    const errors = []
    for (let i = 0; i < todo.length; i += 4) {
      await Promise.all(todo.slice(i, i + 4).map(async (a) => {
        try {
          const ai = await analyse(a)
          await q('UPDATE assets SET ai = $1 WHERE id = $2', [ai, a.id])
          results.set(a.id, ai)
        } catch (e) { errors.push(e.message) }
      }))
    }
    if (!results.size && errors.length) return res.status(503).json({ error: errors[0] })
    res.json({ results: ids.filter((id) => results.has(id)).map((id) => ({ assetId: id, ...results.get(id) })), failed: ids.length - results.size })
  } catch (e) { next(e) }
})

// Short highlight list from the listing details and what the photos show.
// Takes the editor's current state, so it also works before a video is saved.
r.post('/ai/highlights', auth, need, async (req, res, next) => {
  try {
    const d = req.body?.details || {}
    const t = (k, n = 120) => String(d[k] ?? '').trim().slice(0, n)
    const ids = (Array.isArray(req.body?.assetIds) ? req.body.assetIds : []).map(Number).filter(Number.isInteger).slice(0, 25)
    const { rows } = ids.length ? await q("SELECT ai FROM assets WHERE user_id = $1 AND kind = 'photo' AND id = ANY($2)", [req.userId, ids]) : { rows: [] }
    const seen = rows.flatMap((a) => a.ai?.features || [])
    const rooms = rows.map((a) => a.ai?.room).filter(Boolean)
    if (!seen.length && !t('highlights')) return res.status(400).json({ error: 'Add photos first so AI can see what to highlight.' })
    limit(req.userId, 'text')
    const facts = [`Title: ${t('title', 90) || '(none)'}`, t('location') && `Location: ${t('location')}`, t('beds') && `Bedrooms: ${t('beds')}`, t('baths') && `Bathrooms: ${t('baths')}`, t('area') && `Area: ${t('area')}`,
      t('highlights', 600) && `Agent's notes: ${t('highlights', 600)}`, seen.length && `Visible in the photos: ${seen.join('; ')}`, rooms.length && `Rooms: ${rooms.join(', ')}`].filter(Boolean).join('\n')
    const out = await chat({
      system: 'You help a real-estate agent list the selling points of a property. Return JSON only: {"highlights": "comma-separated list of 4-8 short selling points"}. Use only the facts given; keep the agent\'s notes; do not repeat the title or location; merge duplicates; never invent distances, amenities, legal or price claims. Keep each point under 6 words. Maximum 550 characters.',
      user: facts, json: true, maxTokens: 900,
    })
    res.json({ highlights: String(out.highlights || '').replace(/\s+/g, ' ').trim().slice(0, 600) })
  } catch (e) { next(e) }
})

// Pull listing fields out of pasted portal text (99acres, MagicBricks, a WhatsApp forward...).
const FIELDS = { title: 90, price: 40, location: 90, beds: 10, baths: 10, area: 30, highlights: 600 }
r.post('/ai/parse-listing', auth, need, async (req, res, next) => {
  try {
    const text = String(req.body?.text || '').trim().slice(0, 5000)
    if (text.length < 20) return res.status(400).json({ error: 'Paste the listing text first (a few lines at least).' })
    limit(req.userId, 'text')
    const out = await chat({
      system: `Extract real-estate listing details from the user's text. Return JSON only with these keys:
{"title": "short listing title, e.g. '3 BHK Apartment in Baner'", "price": "the amount only, with ₹ and the unit as written, e.g. '₹1.2 Cr' or '₹45,000/month' (put words like negotiable in highlights)", "location": "locality, city", "beds": "number only", "baths": "number only", "area": "with unit, e.g. '1,450 sq ft'", "highlights": "comma-separated selling points mentioned in the text"}
Use null for anything the text does not state. Never invent or estimate values. Keep the text's language for highlights only if it is English; otherwise translate highlights to English.`,
      user: text, json: true, maxTokens: 1200,
    })
    const fields = {}
    for (const [k, n] of Object.entries(FIELDS)) {
      const v = out[k]
      fields[k] = v === null || v === undefined || v === '' ? null : String(v).trim().slice(0, n)
    }
    for (const k of ['beds', 'baths']) if (fields[k] && !/^\d+(\.\d)?$/.test(fields[k])) fields[k] = (fields[k].match(/\d+(\.\d)?/) || [null])[0]
    res.json({ fields })
  } catch (e) { next(e) }
})

export default r
