import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { api, type Format, type Video } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { useMeta } from '@/lib/useMeta'
import { DetailsForm, PhotoEditor, StyleForm, defaultStyle, emptyDetails, type Details, type PhotoItem, type Style } from '@/components/app/Editors'

const STEPS = ['Photos', 'Details', 'Style', 'Format']
export const FORMAT_ART: Record<Format, string> = { '9:16': 'aspect-[9/16] w-7', '1:1': 'aspect-square w-10', '16:9': 'aspect-video w-14' }

export default function NewVideo() {
  const meta = useMeta()
  const { user, refresh } = useAuth()
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [details, setDetails] = useState<Details>(emptyDetails)
  const [style, setStyle] = useState<Style>(defaultStyle)
  const [format, setFormat] = useState<Format>('9:16')
  const [busy, setBusy] = useState(false)

  const can = [photos.length >= 3, details.title.trim().length > 0, true, true][step]
  const why = ['Add at least 3 photos', 'Give the listing a title', '', ''][step]

  const create = async () => {
    setBusy(true)
    try {
      const { video } = await api<{ video: Video }>('/videos', { method: 'POST', body: { ...details, ...style, photos: photos.map(({ assetId, caption }) => ({ assetId, caption })) } })
      if ((user?.credits ?? 0) > 0) {
        await api(`/videos/${video.id}/render`, { method: 'POST', body: { format } })
        refresh()
      } else toast.message('Saved as a draft. You’re out of videos, so it wasn’t rendered.')
      nav(`/app/videos/${video.id}`, { replace: true })
    } catch (e) { toast.error((e as Error).message); setBusy(false) }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/app" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> My videos</Link>
      <h1 className="mt-3 text-4xl font-medium">New listing video</h1>
      <ol className="mt-6 flex gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <button type="button" disabled={i > step} onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined} className="w-full text-left disabled:cursor-default">
              <span className={cn('block h-1 rounded-full', i <= step ? 'bg-brand' : 'bg-border')} />
              <span className={cn('mt-2 flex items-center gap-1.5 text-sm font-medium', i === step ? 'text-foreground' : 'text-muted-foreground')}>{i < step && <Check className="size-3.5 text-sage" />}{i + 1}. {s}</span>
            </button>
          </li>
        ))}
      </ol>

      <section className="mt-10">
        {step === 0 && <><h2 className="mb-1 text-2xl font-medium">Add the listing photos</h2><p className="mb-5 text-muted-foreground">Put your best shot first. It opens the video with the price and title.</p><PhotoEditor photos={photos} onChange={setPhotos} max={meta?.maxPhotos || 25} /></>}
        {step === 1 && <><h2 className="mb-1 text-2xl font-medium">Listing details</h2><p className="mb-6 text-muted-foreground">Everything is optional except the title. Leave out anything you don’t want shown.</p><DetailsForm d={details} onChange={setDetails} photos={photos} /></>}
        {step === 2 && <><h2 className="mb-1 text-2xl font-medium">Style and music</h2><p className="mb-6 text-muted-foreground">You can change these later and render again.</p><StyleForm s={style} onChange={setStyle} meta={meta} /></>}
        {step === 3 && (
          <>
            <h2 className="mb-1 text-2xl font-medium">Choose a format</h2>
            <p className="mb-6 text-muted-foreground">Start with one. You can render the other formats from the video page.</p>
            <div role="radiogroup" className="grid gap-3 sm:grid-cols-3">
              {(meta?.formats || []).map((f) => (
                <button key={f.id} type="button" role="radio" aria-checked={format === f.id} onClick={() => setFormat(f.id)} className={cn('flex items-center gap-4 rounded-xl border p-4 text-left', format === f.id ? 'border-ink ring-1 ring-ink' : 'border-border bg-card')}>
                  <span className="grid h-14 w-16 flex-none place-items-center"><span className={cn('rounded-[4px] border-2 border-ink/70', FORMAT_ART[f.id])} /></span>
                  <span><span className="block font-semibold">{f.id}</span><span className="block text-xs text-muted-foreground">{f.label}</span></span>
                </button>
              ))}
            </div>
            <div className="mt-6 rounded-xl bg-surface p-4 text-sm">
              {(user?.credits ?? 0) > 0
                ? <>This uses <b>1 video</b>. You have <b className="tabular">{user?.credits}</b> left.{user?.plan === 'free' && ' Free videos carry a small “Made with Walkthru” mark.'}</>
                : <>You have no videos left. We’ll save this as a draft; see <Link to="/pricing" className="underline">plans</Link>.</>}
            </div>
          </>
        )}
      </section>

      <div className="sticky bottom-0 mt-8 flex items-center justify-between gap-3 border-t border-border bg-background/95 py-4 backdrop-blur">
        <Button variant="ghost" className="h-11 rounded-xl" disabled={step === 0 || busy} onClick={() => setStep(step - 1)}><ArrowLeft /> Back</Button>
        <div className="flex items-center gap-3">
          {!can && <p className="text-sm text-muted-foreground max-sm:hidden">{why}</p>}
          {step < 3
            ? <Button className="h-11 rounded-xl px-5" disabled={!can} onClick={() => setStep(step + 1)}>Continue <ArrowRight /></Button>
            : <Button className="h-11 rounded-xl px-5" disabled={busy} onClick={create}>{busy ? <Loader2 className="animate-spin" /> : null}{(user?.credits ?? 0) > 0 ? 'Make my video' : 'Save draft'}</Button>}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{!can ? why : ''}</p>
    </div>
  )
}
