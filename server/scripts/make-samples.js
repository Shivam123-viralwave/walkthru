// Renders the marketing-site sample videos with Walkthru's own engine (real output, sample photos from samples/).
// Run: node scripts/make-samples.js
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'
import { renderVideo } from '../src/lib/render.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const out = path.join(root, 'client/public/samples')
const P = (n) => path.join(root, 'samples', `${n}.jpg`)
const M = (n) => path.join(root, 'server/assets/music', `${n}.m4a`)
const brand = { agentName: 'Ananya Rao', brokerage: 'Kestrel Homes', phone: '+91 98450 12345', color: '#C8553D' }
const jobs = [
  { id: 'lake-villa', format: '9:16', template: 'classic', music: 'calm', listing: { title: 'Lake-view villa with garden', price: '₹2.4 Cr', location: 'Lonavala, Maharashtra', beds: 4, baths: 4, area: '3,200 sq ft' },
    photos: [['exterior'], ['living-lake', 'Lake-view living room'], ['kitchen', 'Open kitchen'], ['dining', 'Dining nook'], ['bedroom', 'Main bedroom'], ['bathroom', 'Designer bath']] },
  { id: 'city-luxe', format: '9:16', template: 'luxury', music: 'luxe', listing: { title: 'Penthouse with skyline views', price: '₹4.75 Cr', location: 'Worli, Mumbai', beds: 3, baths: 3, area: '2,600 sq ft' },
    photos: [['living-luxury'], ['living-tan', 'Lounge'], ['kitchen-wood', 'Chef’s kitchen'], ['bedroom', 'Suite'], ['bathroom', 'Spa bath']] },
  { id: 'starter-flat', format: '9:16', template: 'fast', music: 'bright', listing: { title: 'Bright 2 BHK near metro', price: '₹68 L', location: 'Hinjewadi, Pune', beds: 2, baths: 2, area: '1,050 sq ft' },
    photos: [['living-blue'], ['loft', 'Living + kitchen'], ['dining-2', 'Dining'], ['kitchen-wood', 'Kitchen'], ['bedroom', 'Bedroom'], ['bathroom', 'Bathroom']] },
  { id: 'lake-villa-square', format: '1:1', template: 'classic', music: 'calm', listing: { title: 'Lake-view villa with garden', price: '₹2.4 Cr', location: 'Lonavala, Maharashtra', beds: 4, baths: 4, area: '3,200 sq ft' },
    photos: [['exterior'], ['living-lake', 'Lake-view living room'], ['kitchen', 'Open kitchen'], ['bedroom', 'Main bedroom']] },
]
const only = process.argv[2]
for (const j of jobs) {
  if (only && j.id !== only) continue
  const t = Date.now()
  const r = await renderVideo({ ...j, photos: j.photos.map(([n, c]) => ({ path: P(n), caption: c || '' })), music: M(j.music), captions: true, brand, watermark: false,
    workDir: path.join(root, 'server/.work', j.id), outFile: path.join(out, `${j.id}.mp4`) })
  await writeFile(r.poster, await sharp(r.poster).resize(540).jpeg({ quality: 80 }).toBuffer())
  console.log(j.id, r.duration + 's', (r.size / 1e6).toFixed(1) + 'MB', ((Date.now() - t) / 1000).toFixed(0) + 's')
}
// web-sized stills of the sample photos for the marketing pages
for (const n of ['exterior', 'living-lake', 'kitchen', 'bedroom', 'bathroom', 'living-luxury', 'dining', 'living-blue']) await sharp(P(n)).resize(900).jpeg({ quality: 78 }).toFile(path.join(out, `${n}.jpg`))
console.log('done')
