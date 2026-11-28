import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { q } from '../lib/db.js'
import { auth, sign } from '../lib/auth.js'
import { url } from '../lib/files.js'

const r = Router()
const FREE = Number(process.env.FREE_CREDITS || 3)
const emailOk = (e) => /^\S+@\S+\.\S+$/.test(e || '')
export const pub = (u) => ({ id: u.id, name: u.name, email: u.email, credits: u.credits, plan: u.plan, createdAt: u.created_at })

r.post('/auth/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {}
    if (!name?.trim() || !emailOk(email)) return res.status(400).json({ error: 'Enter your name and a valid email' })
    if (!password || password.length < 8) return res.status(400).json({ error: 'Use a password with at least 8 characters' })
    const { rows } = await q('INSERT INTO users (name, email, password_hash, credits) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING RETURNING *',
      [name.trim(), email.toLowerCase(), await bcrypt.hash(password, 10), FREE])
    if (!rows[0]) return res.status(409).json({ error: 'An account with this email already exists. Log in instead.' })
    await q('INSERT INTO credit_tx (user_id, amount, reason) VALUES ($1,$2,$3)', [rows[0].id, FREE, 'Free videos to get started'])
    await q('INSERT INTO brand_kits (user_id, agent_name) VALUES ($1,$2) ON CONFLICT DO NOTHING', [rows[0].id, name.trim()])
    res.status(201).json({ token: sign(rows[0]), user: pub(rows[0]) })
  } catch (e) { next(e) }
})

r.post('/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {}
    const { rows } = await q('SELECT * FROM users WHERE email = $1', [(email || '').toLowerCase()])
    if (!rows[0] || !(await bcrypt.compare(password || '', rows[0].password_hash))) return res.status(401).json({ error: 'That email and password don’t match an account' })
    res.json({ token: sign(rows[0]), user: pub(rows[0]) })
  } catch (e) { next(e) }
})

r.get('/auth/me', auth, async (req, res, next) => {
  try {
    const { rows } = await q('SELECT * FROM users WHERE id = $1', [req.userId])
    if (!rows[0]) return res.status(401).json({ error: 'Sign in to continue' })
    res.json({ user: pub(rows[0]) })
  } catch (e) { next(e) }
})

r.patch('/auth/me', auth, async (req, res, next) => {
  try {
    const name = String(req.body?.name ?? '').trim()
    if (!name) return res.status(400).json({ error: 'Your name can’t be empty' })
    const { rows } = await q('UPDATE users SET name = $1 WHERE id = $2 RETURNING *', [name.slice(0, 120), req.userId])
    res.json({ user: pub(rows[0]) })
  } catch (e) { next(e) }
})

r.post('/auth/password', auth, async (req, res, next) => {
  try {
    const { current, next: nw } = req.body || {}
    if (!nw || nw.length < 8) return res.status(400).json({ error: 'Use a new password with at least 8 characters' })
    const { rows } = await q('SELECT password_hash FROM users WHERE id = $1', [req.userId])
    if (!(await bcrypt.compare(current || '', rows[0].password_hash))) return res.status(400).json({ error: 'Your current password is incorrect' })
    await q('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(nw, 10), req.userId])
    res.json({ ok: true })
  } catch (e) { next(e) }
})

export async function brandFor(userId) {
  const { rows } = await q(`SELECT b.*, a.path AS logo_path FROM brand_kits b LEFT JOIN assets a ON a.id = b.logo_asset_id WHERE b.user_id = $1`, [userId])
  const b = rows[0] || {}
  return { agentName: b.agent_name || '', brokerage: b.brokerage || '', phone: b.phone || '', color: b.color || '#C8553D', logoAssetId: b.logo_asset_id || null, logoUrl: url(b.logo_path), logoPath: b.logo_path || null }
}

r.get('/brand', auth, async (req, res, next) => {
  try { const { logoPath: _l, ...b } = await brandFor(req.userId); res.json({ brand: b }) } catch (e) { next(e) }
})

r.put('/brand', auth, async (req, res, next) => {
  try {
    const { agentName, brokerage, phone, color, logoAssetId } = req.body || {}
    if (color && !/^#[0-9a-f]{6}$/i.test(color)) return res.status(400).json({ error: 'Pick a colour like #C8553D' })
    if (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone)) return res.status(400).json({ error: 'Enter the phone number with country code, e.g. +91 98765 43210' })
    if (logoAssetId) {
      const a = await q("SELECT id FROM assets WHERE id = $1 AND user_id = $2 AND kind = 'logo'", [logoAssetId, req.userId])
      if (!a.rows[0]) return res.status(400).json({ error: 'That logo was not found' })
    }
    await q(`INSERT INTO brand_kits (user_id, agent_name, brokerage, phone, color, logo_asset_id, updated_at) VALUES ($1,$2,$3,$4,$5,$6,now())
      ON CONFLICT (user_id) DO UPDATE SET agent_name=$2, brokerage=$3, phone=$4, color=$5, logo_asset_id=$6, updated_at=now()`,
      [req.userId, agentName?.trim().slice(0, 80) || null, brokerage?.trim().slice(0, 80) || null, phone?.trim() || null, color || '#C8553D', logoAssetId || null])
    const { logoPath: _l, ...b } = await brandFor(req.userId)
    res.json({ brand: b })
  } catch (e) { next(e) }
})

r.get('/credits', auth, async (req, res, next) => {
  try {
    const u = await q('SELECT credits, plan FROM users WHERE id = $1', [req.userId])
    const tx = await q('SELECT id, amount, reason, created_at FROM credit_tx WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 100', [req.userId])
    res.json({ credits: u.rows[0].credits, plan: u.rows[0].plan, transactions: tx.rows.map((t) => ({ id: t.id, amount: t.amount, reason: t.reason, createdAt: t.created_at })) })
  } catch (e) { next(e) }
})

export default r
