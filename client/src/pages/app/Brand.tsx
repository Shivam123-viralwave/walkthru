import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, uploadFiles, type Brand } from '@/lib/api'
import { Field } from '@/components/app/Editors'
import { WhatsAppIcon } from '@/components/site/WhatsApp'

const SWATCHES = ['#C8553D', '#1F4E79', '#2F6B4F', '#7A3E65', '#B8860B', '#14161A']

export default function BrandKit() {
  const [b, setB] = useState<Brand | null>(null)
  const [saving, setSaving] = useState(false)
  const [up, setUp] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => { api<{ brand: Brand }>('/brand').then((d) => setB(d.brand)).catch((e) => toast.error(e.message)) }, [])
  if (!b) return <div className="grid min-h-[40vh] place-items-center" role="status"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>

  const save = async () => {
    setSaving(true)
    try { const d = await api<{ brand: Brand }>('/brand', { method: 'PUT', body: b }); setB(d.brand); toast.success('Brand kit saved. New renders will use it.') }
    catch (e) { toast.error((e as Error).message) } finally { setSaving(false) }
  }
  const logo = async (f?: File) => {
    if (!f) return
    setUp(true)
    try { const [a] = await uploadFiles('logo', [f]); setB({ ...b, logoAssetId: a.id, logoUrl: a.url }) } catch (e) { toast.error((e as Error).message) } finally { setUp(false) }
  }
  // inline style only for the user's chosen colour (user data, not a design token)
  const accent = { backgroundColor: b.color }
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <div>
        <h1 className="text-4xl font-medium">Brand kit</h1>
        <p className="mt-1 max-w-xl text-muted-foreground">Set once. Your logo, name and WhatsApp number go on every new video and on its share page.</p>
        <div className="mt-8 space-y-6">
          <div>
            <p className="text-sm font-medium">Logo</p>
            <div className="mt-2 flex items-center gap-4">
              <div className="grid h-20 w-40 place-items-center rounded-xl border border-dashed border-border bg-card p-2">{b.logoUrl ? <img src={b.logoUrl} alt="Your logo" className="max-h-full max-w-full object-contain" /> : <span className="text-xs text-muted-foreground">No logo</span>}</div>
              <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { logo(e.target.files?.[0]); e.target.value = '' }} />
              <Button variant="outline" className="h-11 rounded-xl" onClick={() => file.current?.click()} disabled={up}>{up ? <Loader2 className="animate-spin" /> : <ImagePlus />}{b.logoUrl ? 'Replace' : 'Upload logo'}</Button>
              {b.logoUrl && <Button variant="ghost" size="icon" aria-label="Remove logo" onClick={() => setB({ ...b, logoAssetId: null, logoUrl: null })}><Trash2 /></Button>}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">A PNG with a transparent background looks best on photos.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="b-name" label="Agent name"><Input id="b-name" value={b.agentName} maxLength={80} onChange={(e) => setB({ ...b, agentName: e.target.value })} className="h-11" /></Field>
            <Field id="b-brok" label="Brokerage or company"><Input id="b-brok" value={b.brokerage} maxLength={80} onChange={(e) => setB({ ...b, brokerage: e.target.value })} className="h-11" /></Field>
            <Field id="b-phone" label="WhatsApp number" hint="With country code. Buyers tap this on the share page to message you." className="sm:col-span-2"><Input id="b-phone" type="tel" inputMode="tel" value={b.phone} placeholder="+91 98765 43210" onChange={(e) => setB({ ...b, phone: e.target.value })} className="h-11" /></Field>
          </div>
          <fieldset>
            <legend className="text-sm font-medium">Accent colour</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {SWATCHES.map((c) => <button key={c} type="button" aria-label={`Use colour ${c}`} aria-pressed={b.color.toLowerCase() === c.toLowerCase()} onClick={() => setB({ ...b, color: c })} className="size-10 rounded-full ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-ink" style={{ backgroundColor: c }} />)}
              <label className="ml-2 flex items-center gap-2 text-sm"><input type="color" value={b.color} onChange={(e) => setB({ ...b, color: e.target.value.toUpperCase() })} className="size-10 cursor-pointer rounded-lg border border-border bg-card" />Custom</label>
            </div>
          </fieldset>
          <Button className="h-12 rounded-xl px-6" onClick={save} disabled={saving}>{saving && <Loader2 className="animate-spin" />}Save brand kit</Button>
        </div>
      </div>
      <aside aria-label="Preview of your closing card">
        <p className="text-sm font-medium">Closing card preview</p>
        <div className="mt-2 grid aspect-[9/16] place-items-center rounded-[24px] bg-card p-8 text-center shadow-[0_30px_80px_-40px_rgb(20_22_26/.45)]">
          <div>
            {b.logoUrl && <img src={b.logoUrl} alt="" className="mx-auto mb-6 max-h-12 max-w-[60%] object-contain" />}
            <p className="text-xs tracking-[0.3em] text-muted-foreground">BOOK A VISIT</p>
            <p className="mt-6 font-heading text-4xl font-medium">{b.agentName || 'Your name'}</p>
            {b.brokerage && <p className="mt-2 text-muted-foreground">{b.brokerage}</p>}
            {b.phone && <span className="mt-8 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white" style={accent}><WhatsAppIcon /> WhatsApp {b.phone}</span>}
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">The last shot of every video. Changes apply to videos you render after saving.</p>
      </aside>
    </div>
  )
}
