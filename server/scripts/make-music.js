// Generates Walkthru's built-in music beds with ffmpeg's synthesiser, so no third-party audio is bundled.
// Run: node scripts/make-music.js
import { spawnSync } from 'node:child_process'
import ffmpeg from 'ffmpeg-static'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/music')
const hz = (n) => 440 * 2 ** ((n - 69) / 12)
// soft additive "pad" tone: fundamental + octave + fifth, slow swell
const pad = (notes, amp) => notes.map((n) => `${amp}*(sin(2*PI*${hz(n).toFixed(3)}*t)+0.35*sin(2*PI*${(hz(n) * 2).toFixed(3)}*t)+0.12*sin(2*PI*${(hz(n) * 3).toFixed(3)}*t))`).join('+')
// chord progression, 4 bars, each `bar` seconds; selects chord by time
const prog = (chords, bar, amp) => chords.map((c, i) => `between(mod(t,${bar * chords.length}),${bar * i},${bar * (i + 1)})*(${pad(c, amp)})`).join('+')
const env = (bar) => `(0.55+0.45*sin(PI*mod(t,${bar})/${bar}))`
const pulse = (bpm, f, amp) => `${amp}*sin(2*PI*${f}*t)*exp(-mod(t,${(60 / bpm).toFixed(4)})*18)`
const hat = (bpm, amp) => `${amp}*(random(0)-0.5)*exp(-mod(t+${(30 / bpm).toFixed(4)},${(60 / bpm).toFixed(4)})*60)`

const tracks = {
  calm: { label: 'Calm morning', expr: `${env(4)}*(${prog([[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [62, 65, 69, 72]], 4, 0.05)})` },
  bright: { label: 'Bright & upbeat', expr: `${env(2)}*(${prog([[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]], 2, 0.055)})+${pulse(112, 55, 0.35)}+${hat(112, 0.05)}` },
  luxe: { label: 'Evening luxe', expr: `${env(6)}*(${prog([[57, 60, 64, 71], [53, 57, 60, 67], [50, 53, 57, 64], [52, 56, 59, 66]], 6, 0.045)})+${pulse(70, 41, 0.22)}` },
}
for (const [id, t] of Object.entries(tracks)) {
  const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', `aevalsrc='${t.expr}':s=44100:d=96:c=stereo`,
    '-af', 'lowpass=f=5000,aecho=0.8:0.6:120|240:0.25|0.15,afade=t=in:d=1,loudnorm=I=-18:TP=-2', '-c:a', 'aac', '-b:a', '128k', path.join(out, `${id}.m4a`)], { stdio: 'inherit' })
  console.log(id, r.status === 0 ? 'ok' : 'failed')
}
