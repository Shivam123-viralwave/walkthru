import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Container } from './Heading'

export function Closing({ title = 'Your next listing deserves a video.', sub = 'Upload the photos you already have. Your first three videos are free.' }: { title?: string; sub?: string }) {
  return (
    <section className="border-t border-border py-24">
      <Container className="text-center">
        <h2 className="mx-auto max-w-3xl text-[clamp(2.25rem,5.5vw,4.25rem)] font-medium leading-[1.02]">{title}</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">{sub}</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link to="/demo" className={cn(buttonVariants(), 'h-12 rounded-xl px-6 text-base')}>Request a demo <ArrowRight /></Link>
          <a href="/#examples" className={cn(buttonVariants({ variant: 'outline' }), 'h-12 rounded-xl px-6 text-base')}>Watch examples</a>
        </div>
        <ul className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          {['Free 15-minute demo', 'Your own listing photos', 'MP4 that plays in WhatsApp'].map((b) => <li key={b} className="flex items-center gap-1.5"><Check className="size-4 text-brand" />{b}</li>)}
        </ul>
      </Container>
    </section>
  )
}
