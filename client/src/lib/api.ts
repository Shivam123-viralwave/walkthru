const KEY = 'walkthru_token'
export const getToken = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export const setToken = (t: string | null) => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY) } catch { /* storage unavailable */ } }

// The API runs on a free Render instance that sleeps when idle and takes ~20-50 s to wake.
// While it boots, the Vercel proxy answers 502/503/504 without reaching the API, so those
// responses are safe to retry, POSTs included.
const WAKING = new Set([502, 503, 504])
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function fetchAwake(url: string, init?: RequestInit): Promise<Response> {
  const until = Date.now() + 90_000
  for (let wait = 2000; ; wait = Math.min(wait * 1.5, 8000)) {
    let res: Response | null = null
    try { res = await fetch(url, init) } catch (e) { if (Date.now() > until) throw e }
    if (res && !WAKING.has(res.status)) return res
    if (Date.now() > until) return res ?? Promise.reject(new Error('Can’t reach the server. Check your connection and try again.'))
    await sleep(wait)
  }
}
/** Resolves once the API is up (used before uploads, which can't be replayed cheaply). */
export const wake = () => fetchAwake('/api/health').then(() => undefined, () => undefined)

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (opts.body) headers['Content-Type'] = 'application/json'
  const res = await fetchAwake(`/api${path}`, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`)
  return data as T
}

export async function uploadFiles(kind: 'photo' | 'logo' | 'music', files: File[], onProgress?: (p: number) => void): Promise<Asset[]> {
  const fd = new FormData()
  files.forEach((f) => fd.append('files', f))
  await wake()
  const token = getToken()
  // XHR so we can report upload progress for big photo sets
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest()
    x.open('POST', `/api/uploads/${kind}`)
    if (token) x.setRequestHeader('Authorization', `Bearer ${token}`)
    x.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total) }
    x.onload = () => {
      let d: { assets?: Asset[]; error?: string } = {}
      try { d = JSON.parse(x.responseText) } catch { /* not json */ }
      x.status < 300 && d.assets ? resolve(d.assets) : reject(new Error(d.error || 'Upload failed'))
    }
    x.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'))
    x.send(fd)
  })
}

export type PhotoAI = { room: string | null; features: string[]; quality: number; issues: string[] }
export type PhotoChecks = { brightness: number; sharpness: number; issues: string[] }
export type Asset = { id: number; kind: 'photo' | 'logo' | 'music'; url: string; thumb: string; name: string | null; width: number | null; height: number | null; ai: PhotoAI | null; checks: PhotoChecks | null; phash: string | null; createdAt: string }
/** Hamming distance between two 64-bit hex hashes (dHash). */
export function hamming(a: string, b: string) {
  let x = BigInt('0x' + a) ^ BigInt('0x' + b), n = 0
  while (x) { n += Number(x & 1n); x >>= 1n }
  return n
}
export type Format = '9:16' | '1:1' | '16:9'
export type Render = { id: number; format: Format; status: 'queued' | 'rendering' | 'ready' | 'failed'; progress: number; error: string | null; url: string | null; poster: string | null; size: number | null; duration: number | null; watermark: boolean; createdAt: string; finishedAt: string | null }
export type VideoPhoto = { assetId: number; caption: string; url: string; thumb: string; ai: PhotoAI | null; checks: PhotoChecks | null; phash: string | null }
export type Video = {
  id: number; slug: string; title: string; price: string | null; location: string | null; beds: string | null; baths: string | null; area: string | null; highlights: string | null; caption: string | null
  template: string; seconds: number | null; transition: string | null; music: string; captions: boolean; views: number; createdAt: string; updatedAt: string
  photos: VideoPhoto[]; renders: Render[]
}
export type VideoSummary = { id: number; slug: string; title: string; price: string | null; location: string | null; template: string; views: number; leads: number; photoCount: number; cover: string | null; updatedAt: string; renders: { id: number; format: Format; status: Render['status']; poster: string | null }[] }
export type Brand = { agentName: string; brokerage: string; phone: string; color: string; logoAssetId: number | null; logoUrl: string | null }
export type Meta = {
  formats: { id: Format; w: number; h: number; label: string }[]
  templates: { id: string; label: string; seconds: number; transition: string }[]
  transitions: string[]
  music: { id: string; label: string; url: string }[]
  ai: boolean; captionAI: boolean; maxPhotos: number
  languages: { id: string; label: string }[]
}
