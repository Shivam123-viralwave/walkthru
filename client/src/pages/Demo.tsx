import { Check, MessageCircle, Smartphone, Video } from 'lucide-react'
import { DemoForm } from '@/components/site/DemoForm'

const POINTS = [
  [Video, 'Watch a listing turned into a WhatsApp-ready video, start to finish'],
  [Smartphone, 'Vertical, square and landscape formats with your brand kit'],
  [MessageCircle, 'Captions in 11 languages, including Hinglish'],
] as const

export default function Demo() {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto grid max-w-[1200px] items-start gap-14 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <h1 className="text-[clamp(2.5rem,5vw,4rem)] font-semibold leading-[1.02]">Request a demo</h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">Tell us how to reach you and we’ll show you how Walkthru turns property photos into videos buyers actually watch.</p>
          <ul className="mt-8 space-y-4">
            {POINTS.map(([Icon, t]) => <li key={t} className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Icon className="size-[18px]" /></span><span className="pt-1.5">{t}</span></li>)}
          </ul>
          <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground"><Check className="size-4 text-brand" />Free, about 15 minutes</p>
        </div>
        <DemoForm product="Walkthru" buttonClassName="bg-primary text-primary-foreground hover:bg-primary/85" />
      </div>
    </section>
  )
}
