const KEY = 'walkthru_token'
export const getToken = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export const setToken = (t: string | null) => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY) } catch { /* storage unavailable */ } }

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (opts.body) headers['Content-Type'] = 'application/json'
  const res = await fetch(`/api${path}`, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`)
  return data as T
}

export async function uploadFiles(kind: 'photo' | 'logo' | 'music', files: File[], onProgress?: (p: number) => void): Promise<Asset[]> {
  const fd = new FormData()
  files.forEach((f) => fd.append('files', f))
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

export type Asset = { id: number; kind: 'photo' | 'logo' | 'music'; url: string; thumb: string; name: string | null; width: number | null; height: number | null; createdAt: string }
export type Format = '9:16' | '1:1' | '16:9'
export type Render = { id: number; format: Format; status: 'queued' | 'rendering' | 'ready' | 'failed'; progress: number; error: string | null; url: string | null; poster: string | null; size: number | null; duration: number | null; watermark: boolean; createdAt: string; finishedAt: string | null }
export type VideoPhoto = { assetId: number; caption: string; url: string; thumb: string }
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
  captionAI: boolean; maxPhotos: number
}
