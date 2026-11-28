import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Logo } from '@/components/site/Logo'
import { useAuth } from '@/lib/auth'
import { Phone, LoopVideo } from '@/components/site/Phone'

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/app" replace />
  const reg = mode === 'register'
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    try { await signIn(mode, reg ? form : { email: form.email, password: form.password }); navigate('/app') }
    catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" aria-label="Walkthru home"><Logo /></Link>
        <form onSubmit={submit} className="m-auto flex w-full max-w-sm flex-col gap-5 py-12">
          <div>
            <h1 className="text-4xl font-medium">{reg ? 'Create your account' : 'Welcome back'}</h1>
            <p className="mt-2 text-muted-foreground">{reg ? 'Your first 3 videos are free. No card needed.' : 'Log in to see your listing videos.'}</p>
          </div>
          {reg && <div className="flex flex-col gap-2"><Label htmlFor="a-name">Name</Label><Input id="a-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11" autoComplete="name" /></div>}
          <div className="flex flex-col gap-2"><Label htmlFor="a-email">Email</Label><Input id="a-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-11" autoComplete="email" /></div>
          <div className="flex flex-col gap-2"><Label htmlFor="a-pass">Password</Label><Input id="a-pass" type="password" required minLength={reg ? 8 : undefined} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="h-11" autoComplete={reg ? 'new-password' : 'current-password'} />
            {reg && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}</div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="h-12 rounded-xl text-base">{busy ? 'One moment…' : reg ? 'Create account' : 'Log in'}</Button>
          <p className="text-center text-sm text-muted-foreground">{reg ? <>Already have an account? <Link to="/login" className="font-medium text-foreground underline underline-offset-4">Log in</Link></> : <>New to Walkthru? <Link to="/register" className="font-medium text-foreground underline underline-offset-4">Create an account</Link></>}</p>
        </form>
      </div>
      <div className="relative hidden items-center justify-center overflow-hidden border-l border-border bg-background lg:flex">
        <LoopVideo src="/samples/clips/living-lake.mp4" poster="/samples/living-lake.jpg" label="" className="absolute inset-0 opacity-35" />
        <Phone className="relative w-[260px]"><LoopVideo src="/samples/lake-villa.mp4" poster="/samples/lake-villa.jpg" label="Sample Walkthru listing video" /></Phone>
        <div className="absolute inset-x-10 bottom-10 rounded-[20px] bg-card/95 p-6 backdrop-blur">
          <p className="font-heading text-2xl font-medium">Photos in. A tour buyers watch, out.</p>
          <ul className="mt-3 flex flex-col gap-1.5 text-sm text-muted-foreground">{['3 free videos', 'No card needed', 'Send on WhatsApp in one tap'].map((b) => <li key={b} className="flex items-center gap-2"><Check className="size-4 text-sage" />{b}</li>)}</ul>
        </div>
      </div>
    </div>
  )
}

