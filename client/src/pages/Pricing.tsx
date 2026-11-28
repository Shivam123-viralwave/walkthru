import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Container, Eyebrow } from '@/components/site/Heading'
import { FaqList } from '@/components/site/FaqList'
import { Closing } from '@/components/site/Closing'
import { FAQ, PLANS } from '@/data/site'

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

export default function Pricing() {
  const [yearly, setYearly] = useState(true)
  return (
    <>
      <section className="pb-20 pt-16">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>Pricing</Eyebrow>
            <h1 className="text-[clamp(2.5rem,5.6vw,4.5rem)] font-medium leading-[1]">One video per listing, without the shoot day.</h1>
            <p className="mt-5 text-lg text-muted-foreground">Start free. Pick a plan when you are making videos every week.</p>
            <div role="radiogroup" aria-label="Billing period" className="mt-8 inline-flex rounded-full border border-border bg-card p-1 text-sm font-medium">
              {[[false, 'Monthly'], [true, 'Yearly · save 20%']].map(([v, l]) => (
                <button key={String(v)} role="radio" aria-checked={yearly === v} onClick={() => setYearly(v as boolean)} className={cn('h-10 rounded-full px-5 transition-colors', yearly === v ? 'bg-ink text-white' : 'text-muted-foreground hover:text-foreground')}>{l as string}</button>
              ))}
            </div>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((p) => {
              const price = yearly ? p.yearly : p.monthly
              const pop = 'popular' in p && p.popular
              return (
                <article key={p.id} className={cn('relative flex flex-col rounded-[20px] border bg-card p-6', pop ? 'border-ink shadow-[0_30px_80px_-40px_rgb(20_22_26/.45)]' : 'border-border')}>
                  {pop && <span className="absolute -top-3 left-6 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">Most popular</span>}
                  <h2 className="text-2xl font-medium">{p.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{p.note}</p>
                  <p className="mt-6 flex items-baseline gap-1.5">
                    {price === null ? <span className="font-heading text-4xl font-medium">Let’s talk</span> : <><span className="tabular font-heading text-4xl font-medium">{inr(price)}</span>{price > 0 && <span className="text-sm text-muted-foreground">/ month</span>}</>}
                  </p>
                  <p className="mt-1 h-5 text-xs text-muted-foreground">{price ? (yearly ? `Billed ${inr(price * 12)} a year` : 'Billed monthly') : ''}</p>
                  <p className="mt-5 rounded-xl bg-surface px-3 py-2 text-sm font-semibold">{p.videos}</p>
                  <ul className="mt-5 flex flex-col gap-2.5 text-sm">
                    {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 flex-none text-sage" />{f}</li>)}
                  </ul>
                  <div className="mt-auto pt-8">
                    {p.id === 'free'
                      ? <Link to="/register" className={cn(buttonVariants(), 'h-11 w-full rounded-xl')}>Start free</Link>
                      : <button disabled className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-full rounded-xl')}>{p.id === 'agency' ? 'Contact sales' : `Choose ${p.name}`}</button>}
                  </div>
                </article>
              )
            })}
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">Online payments aren’t switched on yet, so paid plans can’t be bought here. Start on Free: every account gets 3 videos.</p>
        </Container>
      </section>
      <section className="border-t border-border bg-surface py-24">
        <Container className="max-w-3xl">
          <h2 className="mb-10 text-center text-[clamp(2rem,4.4vw,3.25rem)] font-medium">Pricing questions</h2>
          <FaqList items={[
            { q: 'What counts as one video?', a: 'Each render of a listing in one format uses one video. Rendering the same listing in vertical and square uses two.' },
            { q: 'Do unused videos roll over?', a: 'On paid plans, unused videos roll over for one billing period.' },
            ...FAQ.filter((f) => /watermark|fails/.test(f.q)),
          ]} />
        </Container>
      </section>
      <Closing />
    </>
  )
}
