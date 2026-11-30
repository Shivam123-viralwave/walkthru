import { useRef, useState, type ReactNode } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDownUp, ClipboardPaste, GripVertical, ImagePlus, Loader2, Music, Pause, Play, Sparkles, Star, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { api, hamming, uploadFiles, type Asset, type Meta, type PhotoAI, type PhotoChecks } from '@/lib/api'
import { useMeta } from '@/lib/useMeta'

export type PhotoItem = { assetId: number; caption: string; thumb: string; ai?: PhotoAI | null; checks?: PhotoChecks | null; phash?: string | null }
export type Details = { title: string; price: string; location: string; beds: string; baths: string; area: string; highlights: string }
export type Style = { template: string; seconds: number | null; transition: string | null; music: string; captions: boolean }
export const emptyDetails: Details = { title: '', price: '', location: '', beds: '', baths: '', area: '', highlights: '' }
export const defaultStyle: Style = { template: 'classic', seconds: null, transition: null, music: 'calm', captions: true }

const ROOM_HINTS = ['Living room', 'Kitchen', 'Dining', 'Main bedroom', 'Bedroom', 'Bathroom', 'Balcony', 'Garden', 'Pool', 'Terrace', 'Study', 'View']

// Tour order for "Sort rooms": outside first, then living spaces, kitchen, bedrooms, bathrooms, extras.
const ROOM_ORDER: [RegExp, number][] = [
  [/exterior|facade|façade|front|building|elevation|entrance|gate|driveway/i, 0],
  [/living|lounge|hall|family|drawing/i, 1],
  [/dining/i, 2],
  [/kitchen|pantry/i, 3],
  [/bed|master|guest room|kids|nursery/i, 4],
  [/bath|toilet|wash|shower|powder/i, 5],
  [/balcony|terrace|deck|patio|view|garden|pool|gym|lobby|amenit|club|park|lawn|roof/i, 6],
]
const roomRank = (p: PhotoItem) => {
  const s = p.caption || p.ai?.room || ''
  if (!s) return 7
  for (const [re, n] of ROOM_ORDER) if (re.test(s)) return n
  return 7
}
const ISSUE_LABEL: Record<string, string> = { blurry: 'Blurry', dark: 'Too dark', cluttered: 'Cluttered', tilted: 'Tilted', duplicate: 'Duplicate' }
const ISSUE_TIP: Record<string, string> = {
  blurry: 'This photo looks soft or out of focus. A sharper shot will look better in the video.',
  dark: 'This photo is quite dark. A brighter shot (lights on, curtains open) will look better.',
  cluttered: 'This room looks cluttered. Tidying up before the shot makes it look bigger.',
  tilted: 'The camera looks tilted. Straight vertical lines look more professional.',
  duplicate: 'This looks like a copy of an earlier photo. Remove one so the video doesn’t repeat.',
}
function photoIssues(photos: PhotoItem[]) {
  return photos.map((p, i) => {
    const set = new Set([...(p.checks?.issues || []), ...(p.ai?.issues || [])])
    if (p.phash && photos.slice(0, i).some((q) => q.phash && hamming(q.phash, p.phash!) <= 6)) set.add('duplicate')
    return [...set].filter((x) => x in ISSUE_LABEL)
  })
}

export function Field({ id, label, hint, children, className }: { id: string; label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Tile({ p, i, issues, naming, onCaption, onRemove, onCover }: { p: PhotoItem; i: number; issues: string[]; naming: boolean; onCaption: (c: string) => void; onRemove: () => void; onCover: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p.assetId })
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn('group relative overflow-hidden rounded-xl border border-border bg-card', isDragging && 'z-10 shadow-xl ring-2 ring-brand')}>
      <div className="relative">
        <img src={p.thumb} alt={p.caption || `Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
        <button type="button" {...attributes} {...listeners} aria-label={`Drag to reorder photo ${i + 1}`} className="absolute left-2 top-2 grid size-8 cursor-grab touch-none place-items-center rounded-lg bg-card/90 text-foreground shadow active:cursor-grabbing">
          <GripVertical className="size-4" />
        </button>
        <span className="absolute right-2 top-2 rounded-md bg-ink/80 px-1.5 py-0.5 text-xs font-semibold text-white">{i === 0 ? 'Opening shot' : i + 1}</span>
        {issues.length > 0 && (
          <div className="absolute bottom-2 left-2 flex max-w-[60%] flex-wrap gap-1">
            {issues.map((x) => (
              <span key={x} title={ISSUE_TIP[x]} className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900 shadow-sm">
                <TriangleAlert className="size-3" aria-hidden />{ISSUE_LABEL[x]}<span className="sr-only">: {ISSUE_TIP[x]}</span>
              </span>
            ))}
          </div>
        )}
        <div className="absolute bottom-2 right-2 flex gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          {i > 0 && <button type="button" onClick={onCover} aria-label="Use as opening shot" title="Use as opening shot" className="grid size-8 place-items-center rounded-lg bg-card/90 shadow"><Star className="size-4" /></button>}
          <button type="button" onClick={onRemove} aria-label={`Remove photo ${i + 1}`} className="grid size-8 place-items-center rounded-lg bg-card/90 text-destructive shadow"><Trash2 className="size-4" /></button>
        </div>
      </div>
      {i === 0
        ? <p className="px-3 py-2.5 text-xs text-muted-foreground">Shows the price and title</p>
        : (
          <div className="relative">
            <input value={p.caption} onChange={(e) => onCaption(e.target.value.slice(0, 40))} placeholder={naming ? 'Naming room…' : 'Room name (optional)'} aria-label={`Caption for photo ${i + 1}`} aria-busy={naming} list="room-hints" className="w-full border-0 bg-transparent px-3 py-2.5 pr-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:bg-surface" />
            {naming && <Loader2 className="absolute right-2.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-brand" aria-hidden />}
          </div>
        )}
    </li>
  )
}

export function PhotoEditor({ photos, onChange, max }: { photos: PhotoItem[]; onChange: (p: PhotoItem[]) => void; max: number }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const meta = useMeta()
  const latest = useRef(photos)
  latest.current = photos
  const [naming, setNaming] = useState<Set<number>>(new Set())

  // AI: room name (only fills empty labels), visible features, quality and issues. Results are cached server-side.
  const nameRooms = async (ids: number[], quiet = false) => {
    if (!meta?.ai || !ids.length) return
    setNaming((s) => new Set([...s, ...ids]))
    try {
      const d = await api<{ results: ({ assetId: number } & PhotoAI)[]; failed: number }>('/ai/photos', { method: 'POST', body: { assetIds: ids } })
      const by = new Map(d.results.map(({ assetId, ...ai }) => [assetId, ai]))
      onChange(latest.current.map((p) => {
        const ai = by.get(p.assetId)
        return ai ? { ...p, ai, caption: p.caption || ai.room || '' } : p
      }))
      if (d.failed) toast.message(`Couldn’t name ${d.failed} photo${d.failed > 1 ? 's' : ''}. You can type the room names yourself.`)
    } catch (e) {
      if (quiet) toast.message(`Rooms weren’t named automatically: ${(e as Error).message}`)
      else toast.error((e as Error).message)
    } finally {
      setNaming((s) => { const n = new Set(s); ids.forEach((id) => n.delete(id)); return n })
    }
  }
  const sortRooms = () => {
    const sorted = photos.map((p, i) => ({ p, i })).sort((a, b) => roomRank(a.p) - roomRank(b.p) || a.i - b.i).map((x) => x.p)
    onChange(sorted)
    toast.success('Photos sorted into tour order. Drag any photo to fine-tune.')
  }
  const issues = photoIssues(photos)
  const pickCover = () => {
    let best = 0, top = -Infinity
    photos.forEach((p, i) => {
      const r = roomRank(p)
      const score = (p.ai?.quality ?? 5) + (r === 0 ? 3 : r === 1 ? 2 : 0) - issues[i].length * 4
      if (score > top) { top = score; best = i }
    })
    if (best === 0) return toast.message('Your opening shot is already the strongest photo.')
    onChange(arrayMove(photos, best, 0))
    toast.success(`Opening shot changed to ${photos[best].caption || photos[best].ai?.room || `photo ${best + 1}`}.`)
  }
  const unnamed = photos.filter((p) => !p.caption && !naming.has(p.assetId)).map((p) => p.assetId)
  const labelled = photos.filter((p) => p.caption || p.ai?.room).length

  const add = async (files: File[]) => {
    const imgs = files.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type))
    if (!imgs.length) return toast.error('Use JPG, PNG or WebP photos')
    const room = max - photos.length
    if (room <= 0) return toast.error(`A video can have up to ${max} photos`)
    const take = imgs.slice(0, room)
    if (imgs.length > room) toast.message(`Added the first ${room} photos — the limit is ${max}.`)
    setBusy(0)
    try {
      const assets: Asset[] = await uploadFiles('photo', take, setBusy)
      onChange([...photos, ...assets.map((a) => ({ assetId: a.id, caption: '', thumb: a.thumb, ai: a.ai, checks: a.checks, phash: a.phash }))])
      setBusy(null)
      nameRooms(assets.map((a) => a.id), true)
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(null) }
  }
  const end = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return
    const from = photos.findIndex((p) => p.assetId === e.active.id), to = photos.findIndex((p) => p.assetId === e.over!.id)
    onChange(arrayMove(photos, from, to))
  }
  const set = (i: number, patch: Partial<PhotoItem>) => onChange(photos.map((p, j) => (j === i ? { ...p, ...patch } : p)))

  return (
    <div>
      <datalist id="room-hints">{ROOM_HINTS.map((r) => <option key={r} value={r} />)}</datalist>
      <div
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true) } }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); add([...e.dataTransfer.files]) }}
        className={cn('rounded-[20px] border-2 border-dashed p-6 text-center transition-colors', over ? 'border-brand bg-brand-soft' : 'border-border bg-card')}
      >
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { add([...(e.target.files || [])]); e.target.value = '' }} />
        {busy !== null ? (
          <div className="flex flex-col items-center gap-2 py-4" role="status"><Loader2 className="size-6 animate-spin text-brand" /><p className="text-sm font-medium">Uploading… {Math.round(busy * 100)}%</p></div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-2">
            <span className="grid size-12 place-items-center rounded-full bg-brand-soft text-brand"><ImagePlus className="size-6" /></span>
            <div>
              <p className="font-semibold">Drop listing photos here</p>
              <p className="mt-1 text-sm text-muted-foreground">3 to {max} photos · JPG, PNG or WebP · up to 15 MB each</p>
            </div>
            <button type="button" onClick={() => input.current?.click()} className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-white hover:bg-ink/90"><Upload className="size-4" />Choose photos</button>
          </div>
        )}
      </div>
      {photos.length > 0 && (
        <>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="font-medium">{photos.length} photo{photos.length > 1 ? 's' : ''} · drag to reorder{photos.length < 3 && <span className="ml-2 font-normal text-brand">Add {3 - photos.length} more</span>}</p>
            {photos.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {meta?.ai && unnamed.length > 0 && (
                  <Button type="button" variant="outline" className="h-10 rounded-lg" onClick={() => nameRooms(unnamed)} disabled={naming.size > 0}>
                    {naming.size > 0 ? <Loader2 className="animate-spin" /> : <Sparkles />} Name rooms
                  </Button>
                )}
                <Button type="button" variant="outline" className="h-10 rounded-lg" onClick={sortRooms} disabled={labelled < 2} title={labelled < 2 ? 'Add room names first' : 'Exterior, living, kitchen, bedrooms, bathrooms'}><ArrowDownUp /> Sort rooms</Button>
                <Button type="button" variant="outline" className="h-10 rounded-lg" onClick={pickCover}><Star /> Pick opening shot</Button>
              </div>
            )}
          </div>
          {issues.some((x) => x.length) && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground"><TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-amber-600" aria-hidden />Some photos are flagged. Hover a badge to see why. You can still use them.</p>
          )}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}>
            <SortableContext items={photos.map((p) => p.assetId)} strategy={rectSortingStrategy}>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos.map((p, i) => (
                  <Tile key={p.assetId} p={p} i={i} issues={issues[i]} naming={naming.has(p.assetId)} onCaption={(caption) => set(i, { caption })} onRemove={() => onChange(photos.filter((_, j) => j !== i))} onCover={() => onChange(arrayMove(photos, i, 0))} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      )}
    </div>
  )
}

const FIELD_LABEL: Record<keyof Details, string> = { title: 'Title', price: 'Price', location: 'Location', beds: 'Bedrooms', baths: 'Bathrooms', area: 'Area', highlights: 'Highlights' }

export function DetailsForm({ d, onChange, photos = [] }: { d: Details; onChange: (d: Details) => void; photos?: PhotoItem[] }) {
  const meta = useMeta()
  const f = (k: keyof Details) => ({ id: `d-${k}`, value: d[k], onChange: (e: { target: { value: string } }) => onChange({ ...d, [k]: e.target.value }) })
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasted, setPasted] = useState('')
  const [parsing, setParsing] = useState(false)
  const [found, setFound] = useState<Partial<Details> | null>(null)
  const [suggesting, setSuggesting] = useState(false)
  const [suggestion, setSuggestion] = useState<string | null>(null)

  const parse = async () => {
    setParsing(true)
    try {
      const r = await api<{ fields: Record<keyof Details, string | null> }>('/ai/parse-listing', { method: 'POST', body: { text: pasted } })
      const got: Partial<Details> = {}
      for (const k of Object.keys(FIELD_LABEL) as (keyof Details)[]) if (r.fields[k]) got[k] = r.fields[k]!
      if (!Object.keys(got).length) toast.message('No listing details found in that text.')
      setFound(got)
    } catch (e) { toast.error((e as Error).message) } finally { setParsing(false) }
  }
  // Fills empty fields; fields the agent already typed are only replaced if they tick them.
  const [overwrite, setOverwrite] = useState<Set<keyof Details>>(new Set())
  const apply = () => {
    if (!found) return
    const next = { ...d }
    for (const [k, v] of Object.entries(found) as [keyof Details, string][]) if (!d[k].trim() || overwrite.has(k)) next[k] = v
    onChange(next)
    setPasteOpen(false); setFound(null); setPasted(''); setOverwrite(new Set())
    toast.success('Listing details filled in. Check them before you save.')
  }
  const suggest = async () => {
    setSuggesting(true)
    try {
      const r = await api<{ highlights: string }>('/ai/highlights', { method: 'POST', body: { details: d, assetIds: photos.map((p) => p.assetId) } })
      if (!r.highlights) return toast.message('No highlights found. Try adding more photos.')
      if (d.highlights.trim()) setSuggestion(r.highlights)
      else { onChange({ ...d, highlights: r.highlights }); toast.success('Highlights suggested. Edit them as you like.') }
    } catch (e) { toast.error((e as Error).message) } finally { setSuggesting(false) }
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {meta?.ai && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-card p-4 sm:col-span-2">
          <p className="text-sm"><span className="font-semibold">Have the listing text already?</span> <span className="text-muted-foreground">Paste it from 99acres, MagicBricks or a WhatsApp message and we’ll fill these fields.</span></p>
          <Button type="button" variant="outline" className="h-10 rounded-lg" onClick={() => setPasteOpen(true)}><ClipboardPaste /> Paste a listing</Button>
        </div>
      )}
      <Field id="d-title" label="Listing title" hint="Shown large on the opening shot. Keep it short." className="sm:col-span-2"><Input {...f('title')} required maxLength={90} placeholder="e.g. Sunny 3 BHK with garden" className="h-11" /></Field>
      <Field id="d-price" label="Price" hint="Exactly as you want it shown, e.g. ₹1.2 Cr or ₹45,000/month"><Input {...f('price')} maxLength={40} placeholder="₹1.2 Cr" className="h-11" /></Field>
      <Field id="d-location" label="Location"><Input {...f('location')} maxLength={90} placeholder="Area, City" className="h-11" /></Field>
      <div className="grid grid-cols-3 gap-3 sm:col-span-2">
        <Field id="d-beds" label="Bedrooms"><Input {...f('beds')} maxLength={10} inputMode="numeric" placeholder="3" className="h-11" /></Field>
        <Field id="d-baths" label="Bathrooms"><Input {...f('baths')} maxLength={10} inputMode="numeric" placeholder="2" className="h-11" /></Field>
        <Field id="d-area" label="Area"><Input {...f('area')} maxLength={30} placeholder="1,450 sq ft" className="h-11" /></Field>
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="d-highlights">Highlights</Label>
          {meta?.ai && (
            <Button type="button" variant="ghost" className="h-9 rounded-lg text-brand" onClick={suggest} disabled={suggesting || (!photos.length && !d.highlights.trim())} title={!photos.length ? 'Add photos first' : undefined}>
              {suggesting ? <Loader2 className="animate-spin" /> : <Sparkles />} Suggest from photos
            </Button>
          )}
        </div>
        <Textarea {...f('highlights')} maxLength={600} rows={3} placeholder="Corner unit, east-facing, 5 min to metro, covered parking, ready to move" />
        <p className="text-xs text-muted-foreground">Not shown in the video. Used to write your WhatsApp caption.</p>
        {suggestion && (
          <div className="rounded-xl border border-border bg-surface p-3 text-sm" role="status">
            <p className="font-medium">Suggested highlights</p>
            <p className="text-xs text-muted-foreground">Includes your notes, merged with what we see in the photos.</p>
            <p className="mt-1 text-muted-foreground">{suggestion}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" className="h-9 rounded-lg" onClick={() => { onChange({ ...d, highlights: suggestion }); setSuggestion(null) }}>Use these</Button>
              <Button type="button" size="sm" variant="ghost" className="h-9 rounded-lg" onClick={() => setSuggestion(null)}>Keep mine</Button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={pasteOpen} onOpenChange={(o) => { setPasteOpen(o); if (!o) { setFound(null); setOverwrite(new Set()) } }}>
        <DialogContent className="sm:max-w-lg">
          <DialogTitle>Paste a listing</DialogTitle>
          <DialogDescription>Paste the description from a property portal or a WhatsApp forward. We only fill in what the text actually says.</DialogDescription>
          {!found ? (
            <Textarea value={pasted} onChange={(e) => setPasted(e.target.value)} rows={8} maxLength={5000} autoFocus aria-label="Listing text"
              placeholder="Spacious 3 BHK flat for sale in Kharadi, Pune. 1,650 sq ft, 3 bathrooms, 12th floor with river view. Price ₹1.85 Cr…" />
          ) : Object.keys(found).length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing to fill in from that text.</p>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border text-sm">
              {(Object.entries(found) as [keyof Details, string][]).map(([k, v]) => {
                const has = !!d[k].trim() && d[k].trim() !== v
                return (
                  <li key={k} className="flex items-start gap-3 p-3">
                    <span className="w-24 shrink-0 font-medium">{FIELD_LABEL[k]}</span>
                    <span className="flex-1">
                      <span className="block break-words">{v}</span>
                      {has && (
                        <label className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <input type="checkbox" checked={overwrite.has(k)} onChange={(e) => setOverwrite((s) => { const n = new Set(s); e.target.checked ? n.add(k) : n.delete(k); return n })} />
                          Replace “{d[k].length > 40 ? d[k].slice(0, 40) + '…' : d[k]}”
                        </label>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
          <DialogFooter>
            {!found
              ? <Button type="button" onClick={parse} disabled={parsing || pasted.trim().length < 20}>{parsing ? <Loader2 className="animate-spin" /> : <Sparkles />} Read listing</Button>
              : <><Button type="button" variant="outline" onClick={() => setFound(null)}>Back</Button><Button type="button" onClick={apply} disabled={!Object.keys(found).length}>Fill in details</Button></>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function StyleForm({ s, onChange, meta }: { s: Style; onChange: (s: Style) => void; meta: Meta | null }) {
  const [playing, setPlaying] = useState<string | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const preview = (id: string, url: string) => {
    audio.current?.pause()
    if (playing === id) { setPlaying(null); return }
    audio.current = new Audio(url); audio.current.volume = 0.6; audio.current.play().catch(() => {}); setPlaying(id)
    audio.current.onended = () => setPlaying(null)
  }
  const tpl = meta?.templates.find((t) => t.id === s.template)
  const DESC: Record<string, string> = { classic: 'Serif titles, gentle fades, 3 s a photo', luxury: 'Slower moves, fades through black, dark end card', fast: 'Bold type, quick slides, 2 s a photo — for Reels' }
  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-sm font-semibold">Style</legend>
        <div role="radiogroup" className="mt-3 grid gap-3 sm:grid-cols-3">
          {(meta?.templates || []).map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={s.template === t.id} onClick={() => onChange({ ...s, template: t.id, seconds: null, transition: null })}
              className={cn('rounded-xl border p-4 text-left transition-colors', s.template === t.id ? 'border-ink bg-ink text-white' : 'border-border bg-card hover:border-ink/40')}>
              <span className={cn('block font-heading text-lg', t.id === 'fast' ? 'font-sans font-bold' : 'font-medium')}>{t.label}</span>
              <span className={cn('mt-1 block text-xs', s.template === t.id ? 'text-white/70' : 'text-muted-foreground')}>{DESC[t.id]}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="s-sec" label={`Seconds per photo · ${(s.seconds ?? tpl?.seconds ?? 3).toFixed(1)} s`}>
          <input id="s-sec" type="range" min={1.5} max={6} step={0.5} value={s.seconds ?? tpl?.seconds ?? 3} onChange={(e) => onChange({ ...s, seconds: Number(e.target.value) })} className="h-11 accent-[var(--brand)]" />
        </Field>
        <Field id="s-tr" label="Transition">
          <select id="s-tr" value={s.transition ?? ''} onChange={(e) => onChange({ ...s, transition: e.target.value || null })} className="h-11 rounded-lg border border-input bg-card px-3 text-sm">
            <option value="">Style default ({tpl?.transition})</option>
            {(meta?.transitions || []).map((t) => <option key={t} value={t}>{t.replace(/([a-z])(left|up|open|black)/, '$1 $2')}</option>)}
          </select>
        </Field>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold">Music</legend>
        <div role="radiogroup" className="mt-3 grid gap-2 sm:grid-cols-2">
          {[...(meta?.music || []), { id: 'none', label: 'No music', url: '' }].map((m) => (
            <div key={m.id} className={cn('flex items-center gap-2 rounded-xl border p-1.5 pl-3', s.music === m.id ? 'border-ink' : 'border-border bg-card')}>
              <button type="button" role="radio" aria-checked={s.music === m.id} onClick={() => onChange({ ...s, music: m.id })} className="flex flex-1 items-center gap-2 py-2 text-left text-sm font-medium">
                <span className={cn('grid size-4 place-items-center rounded-full border', s.music === m.id ? 'border-ink' : 'border-border')}>{s.music === m.id && <span className="size-2 rounded-full bg-ink" />}</span>
                <Music className="size-4 text-muted-foreground" />{m.label}
              </button>
              {m.url && <button type="button" onClick={() => preview(m.id, m.url)} aria-label={`${playing === m.id ? 'Stop' : 'Play'} ${m.label}`} className="grid size-9 place-items-center rounded-lg hover:bg-muted">{playing === m.id ? <Pause className="size-4" /> : <Play className="size-4" />}</button>}
            </div>
          ))}
        </div>
        <MusicUpload value={s.music} onPick={(id) => onChange({ ...s, music: id })} />
      </fieldset>

      <label className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
        <span><span className="block text-sm font-semibold">Room captions</span><span className="block text-xs text-muted-foreground">Show each photo’s room name in the video</span></span>
        <Switch checked={s.captions} onCheckedChange={(v) => onChange({ ...s, captions: v })} />
      </label>
    </div>
  )
}

function MusicUpload({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [mine, setMine] = useState<{ id: string; label: string } | null>(null)
  const up = async (f?: File) => {
    if (!f) return
    setBusy(true)
    try { const [a] = await uploadFiles('music', [f]); const id = `asset:${a.id}`; setMine({ id, label: a.name || 'My track' }); onPick(id) }
    catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <input ref={ref} type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav" hidden onChange={(e) => { up(e.target.files?.[0]); e.target.value = '' }} />
      <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-lg px-2 font-medium text-brand hover:underline disabled:opacity-60">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload your own track
      </button>
      {value.startsWith('asset:') && <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand">Using {mine?.label || 'your uploaded track'}</span>}
      <span className="text-xs text-muted-foreground">Only use music you have the rights to.</span>
    </div>
  )
}
