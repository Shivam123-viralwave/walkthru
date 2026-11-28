import multer from 'multer'
import path from 'node:path'
import crypto from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const UPLOADS = path.join(ROOT, 'uploads')
export const MUSIC_DIR = path.join(ROOT, 'assets/music')
export const WORK = path.join(ROOT, '.work')
for (const d of ['', 'photos', 'thumbs', 'logos', 'music', 'renders']) mkdirSync(path.join(UPLOADS, d), { recursive: true })

const IMG = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }
const AUD = { 'audio/mpeg': '.mp3', 'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a', 'audio/aac': '.aac', 'audio/wav': '.wav', 'audio/x-wav': '.wav' }
const dirFor = (kind) => ({ photo: 'photos', logo: 'logos', music: 'music' })[kind]

export const upload = multer({
  storage: multer.diskStorage({
    destination: (req, _f, cb) => cb(null, path.join(UPLOADS, dirFor(req.params.kind) || 'photos')),
    filename: (_r, f, cb) => cb(null, crypto.randomUUID() + (IMG[f.mimetype] || AUD[f.mimetype] || '')),
  }),
  limits: { fileSize: 15 * 1024 * 1024, files: 25 },
  fileFilter: (req, f, cb) => {
    const ok = req.params.kind === 'music' ? AUD[f.mimetype] : IMG[f.mimetype]
    if (ok) return cb(null, true)
    cb(Object.assign(new Error(req.params.kind === 'music' ? 'Use an MP3, M4A, AAC or WAV file up to 15 MB' : 'Use a JPG, PNG or WebP photo up to 15 MB'), { status: 400 }))
  },
})
// paths are stored relative to UPLOADS, e.g. "photos/uuid.jpg"
export const abs = (p) => path.join(UPLOADS, p)
export const url = (p) => (p ? `/uploads/${p}` : null)
