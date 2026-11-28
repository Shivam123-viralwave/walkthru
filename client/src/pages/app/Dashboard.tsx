import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Film, Loader2, Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { api, type VideoSummary } from '@/lib/api'
import { WhatsAppIcon } from '@/components/site/WhatsApp'

export default function Dashboard() {
  const [videos, setVideos] = useState<VideoSummary[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let t: number
    const load = () => api<{ videos: VideoSummary[] }>('/videos').then((d) => {
      setVideos(d.videos)
      if (d.videos.some((v) => v.renders.some((r) => r.status === 'queued' || r.status === 'rendering'))) t = window.setTimeout(load, 3000)
    }).catch((e) => setError(e.message))
    load()
    return () => clearTimeout(t)
  }, [])
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl font-medium">My videos</h1><p className="mt-1 text-muted-foreground">Every listing you’ve turned into a video.</p></div>
      </div>
      {error && <p role="alert" className="mt-8 text-destructive">{error}</p>}
      {!videos && !error && <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-[4/3] rounded-[20px]" />)}</div>}
      {videos?.length === 0 && (
        <div className="mt-10 grid place-items-center rounded-[24px] border border-dashed border-border bg-card px-6 py-20 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-brand-soft text-brand"><Film className="size-7" /></span>
          <h2 className="mt-5 text-2xl font-medium">Make your first listing video</h2>
          <p className="mt-2 max-w-md text-muted-foreground">Upload 3 or more photos of a property, add the price and details, and get a video you can send on WhatsApp.</p>
          <Link to="/app/new" className={cn(buttonVariants(), 'mt-6 h-12 rounded-xl px-6')}><Plus /> New video</Link>
        </div>
      )}
      {!!videos?.length && (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => {
            const ready = v.renders.find((r) => r.status === 'ready')
            const busy = v.renders.some((r) => r.status === 'queued' || r.status === 'rendering')
            const failed = !ready && !busy && v.renders.some((r) => r.status === 'failed')
            return (
              <li key={v.id}>
                <Link to={`/app/videos/${v.id}`} className="group block overflow-hidden rounded-[20px] border border-border bg-card transition-shadow hover:shadow-[0_30px_60px_-36px_rgb(20_22_26/.45)]">
                  <div className="relative aspect-[4/3] bg-muted">
                    {(ready?.poster || v.cover) && <img src={v.cover || ready?.poster || ''} alt="" className="size-full object-cover" loading="lazy" />}
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      {busy && <span className="inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-semibold text-white"><Loader2 className="size-3 animate-spin" /> Rendering</span>}
                      {failed && <span className="rounded-full bg-destructive px-2.5 py-1 text-xs font-semibold text-white">Render failed</span>}
                      {!v.renders.length && <span className="rounded-full bg-card/90 px-2.5 py-1 text-xs font-semibold">Draft</span>}
                      {[...new Set(v.renders.filter((r) => r.status === 'ready').map((r) => r.format))].map((f) => <span key={f} className="rounded-full bg-card/90 px-2.5 py-1 text-xs font-semibold">{f}</span>)}
                    </div>
                  </div>
                  <div className="p-5">
                    <h2 className="truncate font-heading text-xl font-medium">{v.title || 'Untitled listing'}</h2>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">{[v.price, v.location].filter(Boolean).join(' · ') || `${v.photoCount} photos`}</p>
                    <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Eye className="size-3.5" /> {v.views} view{v.views === 1 ? '' : 's'}</span>
                      <span className="flex items-center gap-1"><WhatsAppIcon className="size-3.5" /> {v.leads} chat tap{v.leads === 1 ? '' : 's'}</span>
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
