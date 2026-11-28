import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { useAuth, type User } from '@/lib/auth'
import { Field } from '@/components/app/Editors'

export default function Settings() {
  const { user, setUser } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [pw, setPw] = useState({ current: '', next: '' })
  const saveName = async (e: FormEvent) => {
    e.preventDefault()
    try { const d = await api<{ user: User }>('/auth/me', { method: 'PATCH', body: { name } }); setUser(d.user); toast.success('Saved') } catch (err) { toast.error((err as Error).message) }
  }
  const savePw = async (e: FormEvent) => {
    e.preventDefault()
    try { await api('/auth/password', { method: 'POST', body: pw }); setPw({ current: '', next: '' }); toast.success('Password changed') } catch (err) { toast.error((err as Error).message) }
  }
  return (
    <div className="mx-auto max-w-xl space-y-10">
      <h1 className="text-4xl font-medium">Settings</h1>
      <form onSubmit={saveName} className="space-y-4 rounded-[20px] border border-border bg-card p-6">
        <h2 className="text-lg font-medium">Profile</h2>
        <Field id="s-name" label="Name"><Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} required className="h-11" autoComplete="name" /></Field>
        <Field id="s-email" label="Email"><Input id="s-email" value={user?.email || ''} disabled className="h-11" /></Field>
        <Button type="submit" className="h-11 rounded-xl">Save</Button>
      </form>
      <form onSubmit={savePw} className="space-y-4 rounded-[20px] border border-border bg-card p-6">
        <h2 className="text-lg font-medium">Password</h2>
        <Field id="s-cur" label="Current password"><Input id="s-cur" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required className="h-11" autoComplete="current-password" /></Field>
        <Field id="s-new" label="New password" hint="At least 8 characters."><Input id="s-new" type="password" minLength={8} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required className="h-11" autoComplete="new-password" /></Field>
        <Button type="submit" className="h-11 rounded-xl">Change password</Button>
      </form>
    </div>
  )
}
