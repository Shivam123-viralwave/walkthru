import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Container, Eyebrow } from '@/components/site/Heading'
import { Phone, LoopVideo } from '@/components/site/Phone'
import { Closing } from '@/components/site/Closing'
import { AUDIENCES, STEPS, type AudienceKey } from '@/data/site'

export default function Audience() {
  const { who = '' } = useParams()
  const a = AUDIENCES[who as AudienceKey]
  if (!a) return <Navigate to="/" replace />
  return (
    <>
      <section className="pb-20 pt-14">
        <Container className="grid items-center gap-14 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Eyebrow>For {a.label.toLowerCase()}</Eyebrow>
            <h1 className="text-[clamp(2.5rem,5.6vw,4.5rem)] font-medium leading-[1]">{a.hero}</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">{a.sub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className={cn(buttonVariants(), 'h-12 rounded-xl px-6 text-base')}>Make a free video <ArrowRight /></Link>
              <Link to="/pricing" className={cn(buttonVariants({ variant: 'outline' }), 'h-12 rounded-xl bg-card px-6 text-base')}>Pricing</Link>
            </div>
          </div>
          <Phone className="mx-auto w-[min(70%,290px)]"><LoopVideo src={`/samples/${a.sample}.mp4`} poster={`/samples/${a.sample}.jpg`} label="Sample Walkthru listing video" /></Phone>
        </Container>
      </section>
      <section className="border-t border-border bg-surface py-24">
        <Container>
          <div className="grid gap-5 md:grid-cols-3">
            {a.points.map(([t, d]) => (
              <article key={t} className="rounded-[20px] border border-border bg-card p-6">
                <Check className="size-6 text-brand" />
                <h2 className="mt-5 text-xl font-medium">{t}</h2>
                <p className="mt-2 leading-relaxed text-muted-foreground">{d}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>
      <section className="py-24">
        <Container className="max-w-3xl">
          <h2 className="text-[clamp(2rem,4.4vw,3.25rem)] font-medium leading-[1.04]">How it works</h2>
          <ol className="mt-10 space-y-8">
            {STEPS.map((s) => (
              <li key={s.n} className="grid grid-cols-[3rem_1fr] gap-4">
                <span className="font-heading text-2xl italic text-brand">{s.n}</span>
                <div><h3 className="text-xl font-medium">{s.title}</h3><p className="mt-1.5 leading-relaxed text-muted-foreground">{s.text}</p></div>
              </li>
            ))}
          </ol>
        </Container>
      </section>
      <Closing />
    </>
  )
}
