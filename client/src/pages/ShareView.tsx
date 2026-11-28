import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Download, Loader2 } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { api, type Brand, type Format, type Video } from '@/lib/api'
import { waLink } from '@/lib/share'
import { Logo } from '@/components/site/Logo'
import { WhatsAppIcon } from '@/components/site/WhatsApp'

type PubBrand = Omit<Brand, 'logoAssetId'>
const PREF: Format[] = ['9:16', '1:1', '16:9']
// one request per page load (the API counts a view per request)
const loads = new Map<string, Promise<{ video: Video; brand: PubBrand }>>()

// Public page buyers land on from a shared link.
export default function ShareView() {
  const { slug = '' } = useParams()
  const [d, setD] = useState<{ video: Video; brand: PubBrand } | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (!loads.has(slug)) loads.set(slug, api<{ video: Video; brand: PubBrand }>(`/public/v/${slug}`))
    loads.get(slug)!.then(setD).catch((e) => setErr(e.message))
  }, [slug])
  useEffect(() => { if (d) document.title = `${d.video.title} · ${d.brand.agentName || d.brand.brokerage || 'Walkthru'}` }, [d])

  if (err) return <div className="grid min-h-screen place-items-center p-6 text-center"><div><Logo /><p className="mt-6 text-lg">{err}</p><Link to="/" className="mt-3 inline-block text-sm underline">Go to Walkthru</Link></div></div>
  if (!d) return <div className="grid min-h-screen place-items-center" role="status"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
  const { video: v, brand: b } = d
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches
  const order = isMobile ? PREF : ['16:9', '1:1', '9:16'] as Format[]
  const r = order.map((f) => v.renders.find((x) => x.format === f)).find(Boolean)
  const msg = `Hi${b.agentName ? ` ${b.agentName.split(' ')[0]}` : ''}, I watched the video of “${v.title}”${v.location ? ` in ${v.location}` : ''}. Can we arrange a visit?`
  const chat = () => { fetch(`/api/public/v/${slug}/lead`, { method: 'POST' }).catch(() => {}) }
  const specs = [v.beds && `${v.beds} bed`, v.baths && `${v.baths} bath`, v.area].filter(Boolean)
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        {b.logoUrl ? <img src={b.logoUrl} alt={b.brokerage || b.agentName} className="h-9 max-w-[45%] object-contain" /> : <span className="font-heading text-xl font-medium">{b.brokerage || b.agentName}</span>}
        {b.phone && <a href={waLink(msg, b.phone)} onClick={chat} target="_blank" rel="noreferrer" className={cn(buttonVariants(), 'h-10 rounded-xl bg-whatsapp text-white hover:bg-whatsapp/90')}><WhatsAppIcon /> Chat</a>}
      </header>
      <main className="mx-auto grid max-w-5xl gap-8 px-4 pb-16 sm:px-6 md:grid-cols-[1.2fr_1fr] md:items-start">
        <div className="overflow-hidden rounded-[20px] border border-border bg-card">
          {r ? <video src={r.url!} poster={r.poster || undefined} controls playsInline autoPlay muted className={cn('mx-auto max-h-[80svh] w-full', r.format === '9:16' && 'max-w-[420px]')} /> : <div className="grid aspect-video place-items-center text-muted-foreground">The video is still being prepared.</div>}
        </div>
        <div>
          {v.price && <span className="inline-block rounded-lg bg-brand px-3 py-1.5 text-lg font-bold text-white">{v.price}</span>}
          <h1 className="mt-4 text-[clamp(2rem,5vw,3rem)] font-medium leading-[1.05]">{v.title}</h1>
          {v.location && <p className="mt-2 text-lg text-muted-foreground">{v.location}</p>}
          {specs.length > 0 && <ul className="mt-5 flex flex-wrap gap-2">{specs.map((s) => <li key={s} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium">{s}</li>)}</ul>}
          {v.caption && <p className="mt-6 whitespace-pre-line leading-relaxed text-muted-foreground">{v.caption.replace(/\*/g, '')}</p>}
          <div className="mt-8 rounded-[20px] border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Listed by</p>
            <p className="mt-1 font-heading text-2xl font-medium">{b.agentName || b.brokerage}</p>
            {b.agentName && b.brokerage && <p className="text-sm text-muted-foreground">{b.brokerage}</p>}
            {b.phone
              ? <a href={waLink(msg, b.phone)} onClick={chat} target="_blank" rel="noreferrer" className={cn(buttonVariants(), 'mt-5 h-12 w-full rounded-xl bg-whatsapp text-base text-white hover:bg-whatsapp/90')}><WhatsAppIcon className="size-5" /> Chat on WhatsApp</a>
              : <p className="mt-4 text-sm text-muted-foreground">Contact the agent who sent you this link.</p>}
          </div>
          {r && <a href={`/api/download/${v.slug}/${r.id}`} className="mt-4 inline-flex h-10 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><Download className="size-4" /> Download video</a>}
        </div>
      </main>
      <footer className="pb-8 text-center text-xs text-muted-foreground">Video made with <Link to="/" className="underline underline-offset-2">Walkthru</Link></footer>
    </div>
  )
}
