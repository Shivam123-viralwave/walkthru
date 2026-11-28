import { useRef, useState, type ReactNode } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, ImagePlus, Loader2, Music, Pause, Play, Star, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { uploadFiles, type Asset, type Meta } from '@/lib/api'

export type PhotoItem = { assetId: number; caption: string; thumb: string }
export type Details = { title: string; price: string; location: string; beds: string; baths: string; area: string; highlights: string }
export type Style = { template: string; seconds: number | null; transition: string | null; music: string; captions: boolean }
export const emptyDetails: Details = { title: '', price: '', location: '', beds: '', baths: '', area: '', highlights: '' }
export const defaultStyle: Style = { template: 'classic', seconds: null, transition: null, music: 'calm', captions: true }

const ROOM_HINTS = ['Living room', 'Kitchen', 'Dining', 'Main bedroom', 'Bedroom', 'Bathroom', 'Balcony', 'Garden', 'Pool', 'Terrace', 'Study', 'View']

export function Field({ id, label, hint, children, className }: { id: string; label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Tile({ p, i, onCaption, onRemove, onCover }: { p: PhotoItem; i: number; onCaption: (c: string) => void; onRemove: () => void; onCover: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p.assetId })
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn('group relative overflow-hidden rounded-xl border border-border bg-card', isDragging && 'z-10 shadow-xl ring-2 ring-brand')}>
      <div className="relative">
        <img src={p.thumb} alt={p.caption || `Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
        <button type="button" {...attributes} {...listeners} aria-label={`Drag to reorder photo ${i + 1}`} className="absolute left-2 top-2 grid size-8 cursor-grab touch-none place-items-center rounded-lg bg-card/90 text-foreground shadow active:cursor-grabbing">
          <GripVertical className="size-4" />
        </button>
        <span className="absolute right-2 top-2 rounded-md bg-ink/80 px-1.5 py-0.5 text-xs font-semibold text-white">{i === 0 ? 'Opening shot' : i + 1}</span>
        <div className="absolute bottom-2 right-2 flex gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          {i > 0 && <button type="button" onClick={onCover} aria-label="Use as opening shot" title="Use as opening shot" className="grid size-8 place-items-center rounded-lg bg-card/90 shadow"><Star className="size-4" /></button>}
          <button type="button" onClick={onRemove} aria-label={`Remove photo ${i + 1}`} className="grid size-8 place-items-center rounded-lg bg-card/90 text-destructive shadow"><Trash2 className="size-4" /></button>
        </div>
      </div>
      {i === 0
        ? <p className="px-3 py-2.5 text-xs text-muted-foreground">Shows the price and title</p>
        : <input value={p.caption} onChange={(e) => onCaption(e.target.value.slice(0, 40))} placeholder="Room name (optional)" aria-label={`Caption for photo ${i + 1}`} list="room-hints" className="w-full border-0 bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:bg-surface" />}
    </li>
  )
}

export function PhotoEditor({ photos, onChange, max }: { photos: PhotoItem[]; onChange: (p: PhotoItem[]) => void; max: number }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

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
      onChange([...photos, ...assets.map((a) => ({ assetId: a.id, caption: '', thumb: a.thumb }))])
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
          <div className="mt-5 flex items-center justify-between text-sm">
            <p className="font-medium">{photos.length} photo{photos.length > 1 ? 's' : ''} · drag to reorder</p>
            {photos.length < 3 && <p className="text-brand">Add {3 - photos.length} more</p>}
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}>
            <SortableContext items={photos.map((p) => p.assetId)} strategy={rectSortingStrategy}>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos.map((p, i) => (
                  <Tile key={p.assetId} p={p} i={i} onCaption={(caption) => set(i, { caption })} onRemove={() => onChange(photos.filter((_, j) => j !== i))} onCover={() => onChange(arrayMove(photos, i, 0))} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      )}
    </div>
  )
}

export function DetailsForm({ d, onChange }: { d: Details; onChange: (d: Details) => void }) {
  const f = (k: keyof Details) => ({ id: `d-${k}`, value: d[k], onChange: (e: { target: { value: string } }) => onChange({ ...d, [k]: e.target.value }) })
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field id="d-title" label="Listing title" hint="Shown large on the opening shot. Keep it short." className="sm:col-span-2"><Input {...f('title')} required maxLength={90} placeholder="e.g. Sunny 3 BHK with garden" className="h-11" /></Field>
      <Field id="d-price" label="Price" hint="Exactly as you want it shown, e.g. ₹1.2 Cr or ₹45,000/month"><Input {...f('price')} maxLength={40} placeholder="₹1.2 Cr" className="h-11" /></Field>
      <Field id="d-location" label="Location"><Input {...f('location')} maxLength={90} placeholder="Area, City" className="h-11" /></Field>
      <div className="grid grid-cols-3 gap-3 sm:col-span-2">
        <Field id="d-beds" label="Bedrooms"><Input {...f('beds')} maxLength={10} inputMode="numeric" placeholder="3" className="h-11" /></Field>
        <Field id="d-baths" label="Bathrooms"><Input {...f('baths')} maxLength={10} inputMode="numeric" placeholder="2" className="h-11" /></Field>
        <Field id="d-area" label="Area"><Input {...f('area')} maxLength={30} placeholder="1,450 sq ft" className="h-11" /></Field>
      </div>
      <Field id="d-highlights" label="Highlights" hint="Not shown in the video. Used to write your WhatsApp caption." className="sm:col-span-2"><Textarea {...f('highlights')} maxLength={600} rows={3} placeholder="Corner unit, east-facing, 5 min to metro, covered parking, ready to move" /></Field>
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
