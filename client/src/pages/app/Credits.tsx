import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { api } from '@/lib/api'

type Tx = { id: number; amount: number; reason: string; createdAt: string }
export default function Credits() {
  const [d, setD] = useState<{ credits: number; plan: string; transactions: Tx[] } | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { api<typeof d>('/credits').then(setD).catch((e) => setErr(e.message)) }, [])
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-medium">Credits</h1>
      {err && <p role="alert" className="mt-4 text-destructive">{err}</p>}
      {d && (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-border bg-card p-6">
            <div><p className="text-sm text-muted-foreground">Videos left</p><p className="tabular font-heading text-5xl font-medium">{d.credits}</p><p className="mt-1 text-sm capitalize text-muted-foreground">{d.plan} plan · 1 video per render</p></div>
            <Link to="/pricing" className={cn(buttonVariants({ variant: 'outline' }), 'h-11 rounded-xl')}>See plans</Link>
          </div>
          <h2 className="mt-10 text-xl font-medium">History</h2>
          <ul className="mt-3 divide-y divide-border rounded-[20px] border border-border bg-card">
            {d.transactions.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-4 p-4 text-sm">
                <span><span className="block font-medium">{t.reason}</span><span className="text-xs text-muted-foreground">{new Date(t.createdAt).toLocaleString()}</span></span>
                <span className={cn('tabular font-semibold', t.amount > 0 ? 'text-sage' : '')}>{t.amount > 0 ? '+' : ''}{t.amount}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
