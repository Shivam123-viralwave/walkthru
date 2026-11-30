import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Copy, Download, ExternalLink, Eye, Loader2, RefreshCw, Sparkles, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { api, type Format, type Render, type Video } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { useMeta } from '@/lib/useMeta'
import { mb, shareFile, shareLink, shareText, waLink } from '@/lib/share'
import { WhatsAppIcon } from '@/components/site/WhatsApp'
import { DetailsForm, PhotoEditor, StyleForm, type Details, type PhotoItem, type Style } from '@/components/app/Editors'
import { FORMAT_ART } from './NewVideo'

const FRAME: Record<Format, string> = { '9:16': 'aspect-[9/16] max-w-[340px]', '1:1': 'aspect-square max-w-[480px]', '16:9': 'aspect-video max-w-[640px]' }

export default function VideoPage() {
  const { id } = useParams()
  const meta = useMeta()
  const nav = useNavigate()
  const { user, refresh } = useAuth()
  const [v, setV] = useState<Video | null>(null)
  const [error, setError] = useState('')
  const [fmt, setFmt] = useState<Format | null>(null)
  // edit state
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [details, setDetails] = useState<Details | null>(null)
  const [style, setStyle] = useState<Style | null>(null)
  const [caption, setCaption] = useState('')
  const [saving, setSaving] = useState(false)
  const [writing, setWriting] = useState(false)
  const [lang, setLang] = useState(() => { try { return localStorage.getItem('walkthru_caption_lang') || 'en' } catch { return 'en' } })
  const [confirmDel, setConfirmDel] = useState(false)

  const hydrate = useCallback((x: Video, resetEdits: boolean) => {
    setV(x)
    if (resetEdits) {
      setPhotos(x.photos.map((p) => ({ assetId: p.assetId, caption: p.caption, thumb: p.thumb, ai: p.ai, checks: p.checks, phash: p.phash })))
      setDetails({ title: x.title, price: x.price || '', location: x.location || '', beds: x.beds || '', baths: x.baths || '', area: x.area || '', highlights: x.highlights || '' })
      setStyle({ template: x.template, seconds: x.seconds, transition: x.transition, music: x.music, captions: x.captions })
      setCaption(x.caption || '')
    }
  }, [])

  useEffect(() => { api<{ video: Video }>(`/videos/${id}`).then((d) => hydrate(d.video, true)).catch((e) => setError(e.message)) }, [id, hydrate])

  const busy = !!v?.renders.some((r) => r.status === 'queued' || r.status === 'rendering')
  useEffect(() => {
    if (!busy) return
    const t = window.setInterval(() => api<{ video: Video }>(`/videos/${id}`).then((d) => {
      setV(d.video)
      const done = d.video.renders.filter((r) => r.status === 'ready' || r.status === 'failed')
      if (!d.video.renders.some((r) => r.status === 'queued' || r.status === 'rendering')) {
        refresh()
        if (done[0]?.status === 'ready') toast.success('Your video is ready')
        if (done[0]?.status === 'failed') toast.error(done[0].error || 'The render failed. Your credit was refunded.')
      }
    }).catch(() => {}), 1500)
    return () => clearInterval(t)
  }, [busy, id, refresh])

  // newest render per format
  const latest = useMemo(() => {
    const m = new Map<Format, Render>()
    for (const r of v?.renders || []) if (!m.has(r.format)) m.set(r.format, r)
    return m
  }, [v])
  const shown = (fmt && latest.get(fmt)) || [...latest.values()].find((r) => r.status === 'ready') || [...latest.values()][0] || null
  const ready = [...latest.values()].filter((r) => r.status === 'ready')

  const dirtyContent = !!v && !!details && !!style && (
    JSON.stringify(photos.map((p) => [p.assetId, p.caption])) !== JSON.stringify(v.photos.map((p) => [p.assetId, p.caption])) ||
    (Object.keys(details) as (keyof Details)[]).some((k) => (details[k] || '') !== ((v as unknown as Record<string, string | null>)[k] || '')) ||
    style.template !== v.template || style.seconds !== v.seconds || style.transition !== v.transition || style.music !== v.music || style.captions !== v.captions)

  if (error) return <p role="alert" className="text-destructive">{error} · <Link to="/app" className="underline">Back to my videos</Link></p>
  if (!v || !details || !style) return <div className="grid min-h-[50vh] place-items-center" role="status"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>

  const link = shareLink(v.slug)
  const text = shareText({ ...v, caption }, link)

  const save = async (render?: Format) => {
    if (photos.length < 3) return toast.error('A video needs at least 3 photos')
    if (!details.title.trim()) return toast.error('Give the listing a title')
    setSaving(true)
    try {
      const d = await api<{ video: Video }>(`/videos/${v.id}`, { method: 'PATCH', body: { ...details, ...style, caption, photos: photos.map(({ assetId, caption: c }) => ({ assetId, caption: c })) } })
      hydrate(d.video, true)
      if (render) await doRender(render)
      else toast.success('Saved')
    } catch (e) { toast.error((e as Error).message) } finally { setSaving(false) }
  }
  const doRender = async (f: Format) => {
    try {
      await api(`/videos/${v.id}/render`, { method: 'POST', body: { format: f } })
      setFmt(f); refresh()
      const d = await api<{ video: Video }>(`/videos/${v.id}`); setV(d.video)
    } catch (e) { toast.error((e as Error).message) }
  }
  const saveCaption = async (c: string) => {
    try { await api(`/videos/${v.id}`, { method: 'PATCH', body: { caption: c } }); setV({ ...v, caption: c }) } catch (e) { toast.error((e as Error).message) }
  }
  const writeCaption = async (tone: string) => {
    setWriting(true)
    try { const d = await api<{ caption: string }>(`/videos/${v.id}/caption`, { method: 'POST', body: { tone, lang } }); setCaption(d.caption); saveCaption(d.caption) }
    catch (e) { toast.error((e as Error).message) } finally { setWriting(false) }
  }
  const sendFile = async (r: Render) => {
    const res = await shareFile(r.url!, `${v.slug}-${r.format.replace(':', 'x')}.mp4`, text).catch(() => 'unsupported' as const)
    if (res === 'unsupported') { window.open(waLink(text), '_blank', 'noopener'); toast.message('This browser can’t attach the file, so we opened WhatsApp with the link instead. To send the file itself, download it and attach it in WhatsApp.') }
  }
  const copy = (s: string, what: string) => navigator.clipboard.writeText(s).then(() => toast.success(`${what} copied`), () => toast.error('Couldn’t copy'))
  const del = async () => {
    try { await api(`/videos/${v.id}`, { method: 'DELETE' }); toast.success('Video deleted'); nav('/app', { replace: true }) } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <>
      <Link to="/app" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> My videos</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-4xl font-medium">{v.title || 'Untitled listing'}</h1>
          <p className="mt-1 text-muted-foreground">{[v.price, v.location].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><Eye className="size-4" /> {v.views} view{v.views === 1 ? '' : 's'} of the share page</span>
          <Button variant="ghost" size="icon" aria-label="Delete video" onClick={() => setConfirmDel(true)}><Trash2 className="text-destructive" /></Button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_440px]">
        {/* Preview */}
        <div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Formats">
            {(meta?.formats || []).map((f) => {
              const r = latest.get(f.id)
              return (
                <button key={f.id} role="tab" aria-selected={shown?.format === f.id} onClick={() => setFmt(f.id)} disabled={!r}
                  className={cn('flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-medium disabled:opacity-45', shown?.format === f.id ? 'border-ink bg-ink text-white' : 'border-border bg-card')}>
                  <span className={cn('rounded-[3px] border-[1.5px] border-current', FORMAT_ART[f.id].replace(/w-\d+/, 'w-3'))} />{f.id}
                  {r?.status === 'rendering' || r?.status === 'queued' ? <Loader2 className="size-3.5 animate-spin" /> : null}
                </button>
              )
            })}
          </div>
          <div className="mt-4 grid place-items-center rounded-[24px] border border-border bg-card p-4 sm:p-8">
            {!shown && <Empty onRender={() => doRender('9:16')} credits={user?.credits ?? 0} />}
            {shown && shown.status === 'ready' && <video key={shown.url} src={shown.url!} poster={shown.poster || undefined} controls playsInline className={cn('w-full rounded-xl bg-black', FRAME[shown.format])} />}
            {shown && (shown.status === 'queued' || shown.status === 'rendering') && (
              <div className={cn('relative grid w-full place-items-center overflow-hidden rounded-xl', FRAME[shown.format])} role="status" aria-live="polite">
                {v.photos[0] && <img src={v.photos[0].url} alt="" className="absolute inset-0 size-full object-cover opacity-30 blur-sm" />}
                <div className="relative w-2/3 text-center">
                  <Loader2 className="mx-auto size-7 animate-spin" />
                  <p className="mt-3 font-semibold">{shown.status === 'queued' ? 'Waiting for a free renderer…' : 'Rendering your video'}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${Math.round(shown.progress * 100)}%` }} /></div>
                  <p className="tabular mt-2 text-sm text-muted-foreground">{Math.round(shown.progress * 100)}% · you can leave this page</p>
                </div>
              </div>
            )}
            {shown?.status === 'failed' && (
              <div className={cn('grid w-full place-items-center rounded-xl bg-muted p-6 text-center', FRAME[shown.format])}>
                <div><AlertCircle className="mx-auto size-7 text-brand" /><p className="mt-3 font-semibold">This render failed</p><p className="mt-1 text-sm text-muted-foreground">{shown.error}</p>
                  <Button className="mt-5 h-10 rounded-xl" onClick={() => doRender(shown.format)}><RefreshCw /> Try again</Button></div>
              </div>
            )}
          </div>
          {shown?.status === 'ready' && (
            <p className="mt-3 text-sm text-muted-foreground">{shown.format} · {shown.duration}s · {mb(shown.size)} · H.264 MP4{shown.watermark && ' · with Walkthru mark (free plan)'}</p>
          )}
        </div>

        {/* Panel */}
        <Tabs defaultValue="share" className="min-w-0">
          <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="share">Share</TabsTrigger><TabsTrigger value="edit">Edit{dirtyContent ? ' •' : ''}</TabsTrigger></TabsList>

          <TabsContent value="share" className="mt-5 space-y-6">
            <section className="rounded-[20px] border border-border bg-card p-5">
              <h2 className="text-lg font-medium">Send on WhatsApp</h2>
              {ready.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Your share options appear here once a video is ready.</p> : (
                <div className="mt-4 space-y-3">
                  {ready.map((r) => (
                    <Button key={r.id} onClick={() => sendFile(r)} className="h-12 w-full justify-center rounded-xl bg-whatsapp text-base text-white hover:bg-whatsapp/90"><WhatsAppIcon className="size-5" /> Send {r.format} video</Button>
                  ))}
                  <p className="text-xs text-muted-foreground">On a phone this attaches the MP4 straight to a chat. On a computer it opens WhatsApp with your caption and share link — or download the file below and attach it.</p>
                  <a href={waLink(text)} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-full rounded-xl')}><WhatsAppIcon /> Send the share link instead</a>
                </div>
              )}
            </section>

            <section className="rounded-[20px] border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-medium">Caption</h2>
                <Button variant="ghost" size="sm" onClick={() => copy(text, 'Caption and link')}><Copy /> Copy</Button></div>
              <Textarea value={caption} onChange={(e) => setCaption(e.target.value)} onBlur={() => caption !== (v.caption || '') && saveCaption(caption)} rows={7} maxLength={2000} placeholder="Write what goes with the video, or let Walkthru write it from your listing details." className="mt-3" aria-label="Caption" />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {[['friendly', 'Write a friendly caption'], ['premium', 'Premium'], ['short', 'Short']].map(([t, l]) => (
                  <Button key={t} variant="outline" size="sm" className="h-9 rounded-lg" disabled={!meta?.ai || writing} onClick={() => writeCaption(t)}>{writing ? <Loader2 className="animate-spin" /> : t === 'friendly' && <Sparkles />}{l}</Button>
                ))}
                {meta?.ai && (meta.languages?.length ?? 0) > 1 && (
                  <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">Language
                    <select value={lang} onChange={(e) => { setLang(e.target.value); try { localStorage.setItem('walkthru_caption_lang', e.target.value) } catch { /* ignore */ } }}
                      className="h-9 rounded-lg border border-input bg-card px-2 text-sm text-foreground" aria-label="Caption language">
                      {meta.languages.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                    </select>
                  </label>
                )}
              </div>
              {meta && !meta.ai && <p className="mt-2 text-xs text-muted-foreground">AI captions are off: the server has no DeepSeek API key yet. You can still write your own; the share link is added automatically.</p>}
            </section>

            <section className="rounded-[20px] border border-border bg-card p-5">
              <h2 className="text-lg font-medium">Share page</h2>
              <p className="mt-1 text-sm text-muted-foreground">Video, details and a “Chat on WhatsApp” button that messages you.</p>
              <div className="mt-3 flex gap-2">
                <input readOnly value={link} aria-label="Share link" className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-surface px-3 text-sm" onFocus={(e) => e.target.select()} />
                <Button variant="outline" className="h-10 rounded-lg" onClick={() => copy(link, 'Link')}><Copy /> Copy</Button>
                <a href={`/v/${v.slug}`} target="_blank" rel="noreferrer" aria-label="Open share page" className={cn(buttonVariants({ variant: 'outline', size: 'icon' }), 'size-10 rounded-lg')}><ExternalLink /></a>
              </div>
            </section>

            <section className="rounded-[20px] border border-border bg-card p-5">
              <h2 className="text-lg font-medium">Formats & downloads</h2>
              <ul className="mt-3 divide-y divide-border">
                {(meta?.formats || []).map((f) => {
                  const r = latest.get(f.id)
                  return (
                    <li key={f.id} className="flex items-center gap-3 py-3">
                      <span className="grid h-10 w-12 flex-none place-items-center"><span className={cn('rounded-[3px] border-2 border-ink/60', FORMAT_ART[f.id].replace('w-14', 'w-10').replace('w-10', 'w-8').replace('w-7', 'w-5'))} /></span>
                      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{f.id}</span><span className="block truncate text-xs text-muted-foreground">{f.label}</span></span>
                      {r?.status === 'ready' && <a href={`/api/download/${v.slug}/${r.id}`} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-lg')}><Download /> {mb(r.size)}</a>}
                      {(r?.status === 'queued' || r?.status === 'rendering') && <span className="tabular text-sm text-muted-foreground">{Math.round(r.progress * 100)}%</span>}
                      {(!r || r.status === 'failed') && <Button size="sm" variant="outline" className="rounded-lg" disabled={(user?.credits ?? 0) < 1} onClick={() => doRender(f.id)}>Render · 1 video</Button>}
                    </li>
                  )
                })}
              </ul>
              {(user?.credits ?? 0) < 1 && <p className="text-xs text-muted-foreground">You’re out of videos. <Link to="/pricing" className="underline">See plans</Link>.</p>}
            </section>
          </TabsContent>

          <TabsContent value="edit" className="mt-5 space-y-8">
            <section><h2 className="mb-3 text-lg font-medium">Photos</h2><PhotoEditor photos={photos} onChange={setPhotos} max={meta?.maxPhotos || 25} /></section>
            <section><h2 className="mb-3 text-lg font-medium">Details</h2><DetailsForm d={details} onChange={setDetails} photos={photos} /></section>
            <section><h2 className="mb-3 text-lg font-medium">Style</h2><StyleForm s={style} onChange={setStyle} meta={meta} /></section>
            <div className="sticky bottom-0 -mx-1 flex flex-wrap gap-2 border-t border-border bg-background/95 px-1 py-4 backdrop-blur">
              <Button variant="outline" className="h-11 rounded-xl" disabled={saving || !dirtyContent} onClick={() => save()}>Save changes</Button>
              <Button className="h-11 flex-1 rounded-xl" disabled={saving || busy || (user?.credits ?? 0) < 1} onClick={() => save(shown?.format || '9:16')}>{saving && <Loader2 className="animate-spin" />}Save & render {shown?.format || '9:16'} · 1 video</Button>
            </div>
            <p className="-mt-6 text-xs text-muted-foreground">Rendering again replaces the current {shown?.format || '9:16'} video. The share link stays the same.</p>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={confirmDel} onOpenChange={setConfirmDel}>
        <DialogContent>
          <DialogTitle>Delete this video?</DialogTitle>
          <DialogDescription>This deletes “{v.title}”, all its rendered formats and its share page. Anyone with the link will see that it’s no longer available. This can’t be undone. Your uploaded photos stay in your account.</DialogDescription>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={del}>Delete video</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function Empty({ onRender, credits }: { onRender: () => void; credits: number }) {
  return (
    <div className="grid aspect-[9/16] w-full max-w-[340px] place-items-center rounded-xl border border-dashed border-border p-6 text-center">
      <div><p className="font-semibold">Not rendered yet</p><p className="mt-1 text-sm text-muted-foreground">Render the vertical version to get a video you can send.</p>
        <Button className="mt-5 h-10 rounded-xl" disabled={credits < 1} onClick={onRender}>Render 9:16 · 1 video</Button>
        {credits < 1 && <p className="mt-2 text-xs text-muted-foreground">You’re out of videos.</p>}</div>
    </div>
  )
}
