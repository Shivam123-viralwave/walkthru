import express from 'express'
import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { pool } from './lib/db.js'
import { UPLOADS, MUSIC_DIR } from './lib/files.js'
import { recover, MUSIC } from './lib/queue.js'
import account from './routes/account.js'
import assets from './routes/assets.js'
import videos from './routes/videos.js'
import ai from './routes/ai.js'
import demo from './routes/demo.js'

for (const k of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[k]) { console.error(`${k} is not set — copy server/.env.example to server/.env`); process.exit(1) }
}
const app = express()
app.use(express.json({ limit: '200kb' }))
app.use('/uploads', express.static(UPLOADS, { maxAge: '7d', fallthrough: false }))
app.get('/api/health', (_q, res) => res.json({ ok: true }))
app.get('/api/music/:id', (req, res) => (req.params.id in MUSIC ? res.sendFile(path.join(MUSIC_DIR, `${req.params.id}.m4a`), { maxAge: '7d' }) : res.status(404).end()))
for (const r of [account, assets, videos, ai, demo]) app.use('/api', r)
app.use((err, _q, res, _n) => {
  if (err.status && err.status < 600) return res.status(err.status).json({ error: err.message })
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Files must be 15 MB or smaller' })
  if (err.code === 'LIMIT_FILE_COUNT') return res.status(400).json({ error: 'Upload up to 25 files at a time' })
  console.error(err); res.status(500).json({ error: 'Something went wrong on our side. Try again.' })
})
const port = Number(process.env.PORT) || 4200
pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
  .then(() => app.listen(port, () => { console.log(`Walkthru API on http://localhost:${port}`); recover() }))
  .catch((e) => { console.error('Database connection failed:', e.message); process.exit(1) })
