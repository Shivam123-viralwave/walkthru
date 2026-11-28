import { Link } from 'react-router-dom'
import { ArrowRight, BadgeIndianRupee, Check, Eye, IdCard, Move3d, Music, Play, RectangleVertical, Sparkles, Tags, Upload, X } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Container, Eyebrow } from '@/components/site/Heading'
import { Phone, LoopVideo } from '@/components/site/Phone'
import { WhatsAppIcon } from '@/components/site/WhatsApp'
import { FaqList } from '@/components/site/FaqList'
import { Closing } from '@/components/site/Closing'
import { AUDIENCES, COMPARE, FAQ, FEATURES, SAMPLES, STEPS } from '@/data/site'

const ICONS = { Move3d, BadgeIndianRupee, Tags, IdCard, Music, RectangleVertical, Sparkles, Eye }
const S = (n: string) => `/samples/${n}`
// Every still on the page is a short looping camera-move clip rendered by Walkthru from the sample photo.
const Clip = ({ name, className }: { name: string; className?: string }) => (
  <div className={cn('relative w-full overflow-hidden bg-muted', className)}><LoopVideo src={S(`clips/${name}.mp4`)} poster={S(`${name}.jpg`)} label="" className="absolute inset-0" /></div>
)
const AUDIENCE_CLIP: Record<string, string> = { 'starter-flat': 'living-blue', 'lake-villa': 'exterior', 'city-luxe': 'living-luxury' }

function Hero() {
  // The listing photos "feed" into the phone, which plays the video Walkthru made from them.
  const feed = [
    { src: 'exterior.jpg', cls: 'left-[2%] top-[8%] w-[34%] -rotate-6', d: 0 },
    { src: 'living-lake.jpg', cls: 'left-[-4%] top-[44%] w-[30%] rotate-3', d: 90 },
    { src: 'kitchen.jpg', cls: 'right-[0%] top-[14%] w-[30%] rotate-6', d: 180 },
    { src: 'bedroom.jpg', cls: 'right-[-3%] top-[54%] w-[32%] -rotate-3', d: 270 },
  ]
  return (
    <section className="relative overflow-hidden pb-20 pt-12 md:pb-28 md:pt-20">
      <Container className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground">
            <WhatsAppIcon className="text-whatsapp" /> Made to be sent on WhatsApp
          </p>
          <h1 className="mt-6 text-[clamp(2.6rem,5.4vw,4.6rem)] font-medium leading-[1]">
            Turn listing photos into <span className="italic text-brand">a video</span> buyers actually watch.
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">
            Walkthru turns the photos you already have into a short property tour — camera moves, price, rooms, music and your number — ready to send to clients in minutes.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className={cn(buttonVariants(), 'h-12 rounded-xl px-6 text-base')}>Make a free video <ArrowRight /></Link>
            <a href="#examples" className={cn(buttonVariants({ variant: 'outline' }), 'h-12 rounded-xl bg-card px-6 text-base')}><Play /> Watch examples</a>
          </div>
          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {['3 free videos, no card', 'MP4 under 16 MB', 'Vertical, square & wide'].map((t) => <li key={t} className="flex items-center gap-1.5"><Check className="size-4 text-sage" />{t}</li>)}
          </ul>
        </div>

        <div className="relative mx-auto aspect-[1/1.05] w-full max-w-[560px]">
          {/* dashed "camera path" connecting the photos to the phone */}
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
            <path d="M18 20 C 30 30, 40 34, 50 40 M14 56 C 28 56, 38 54, 50 52 M84 24 C 72 30, 62 34, 50 40 M84 62 C 72 60, 62 56, 50 52" fill="none" className="stroke-brand/50" strokeWidth="0.35" strokeDasharray="1.2 1.4" vectorEffect="non-scaling-stroke" />
          </svg>
          {feed.map((f) => (
            <div key={f.src} aria-hidden className={cn('animate-rise absolute hidden overflow-hidden rounded-xl border-4 border-card bg-card shadow-[0_24px_50px_-24px_rgb(20_22_26/.5)] sm:block', f.cls)} style={{ animationDelay: `${200 + f.d}ms` }}>
              <Clip name={f.src.replace('.jpg', '')} className="aspect-[4/3]" />
            </div>
          ))}
          <Phone className="animate-rise absolute left-1/2 top-1/2 w-[46%] -translate-x-1/2 -translate-y-1/2 sm:w-[40%]">
            <LoopVideo src={S('lake-villa.mp4')} poster={S('lake-villa.jpg')} label="Sample Walkthru video of a lake-view villa" />
          </Phone>
          <div className="animate-rise absolute bottom-[4%] left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-4 py-2 text-sm shadow-lg" style={{ animationDelay: '600ms' }}>
            <span className="grid size-6 place-items-center rounded-full bg-whatsapp text-white"><WhatsAppIcon className="size-3.5" /></span>
            6 photos → 18-second tour
          </div>
        </div>
      </Container>
    </section>
  )
}

function How() {
  return (
    <section id="how" className="scroll-mt-20 border-t border-border bg-surface py-24">
      <Container>
        <Eyebrow>How it works</Eyebrow>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="max-w-2xl text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[1.04]">From camera roll to client chat in four steps.</h2>
          <p className="max-w-sm text-muted-foreground">No editing app, no shoot day. If you can send a photo on WhatsApp, you can make a Walkthru.</p>
        </div>
        <ol className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.n} className="flex flex-col rounded-[20px] border border-border bg-card p-6">
              <span className="font-heading text-sm italic text-brand">Step {s.n}</span>
              <h3 className="mt-3 text-xl font-medium leading-snug">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{s.text}</p>
              <div className="mt-auto pt-6"><StepArt i={i} /></div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}

function StepArt({ i }: { i: number }) {
  const box = 'rounded-xl border border-border bg-background p-3'
  if (i === 0) return (
    <div className={cn(box, 'grid grid-cols-3 gap-1.5')}>
      {['exterior', 'living-lake', 'kitchen', 'dining', 'bedroom'].map((n) => <div key={n} className="overflow-hidden rounded-md"><Clip name={n} className="aspect-square" /></div>)}
      <span className="grid aspect-square place-items-center rounded-md border border-dashed border-border text-muted-foreground"><Upload className="size-4" /></span>
    </div>
  )
  if (i === 1) return (
    <div className={cn(box, 'space-y-2 text-sm')}>
      {[['Price', '₹2.4 Cr'], ['Location', 'Lonavala'], ['Beds · Baths', '4 · 4'], ['Area', '3,200 sq ft']].map(([k, v]) => (
        <div key={k} className="flex justify-between gap-2 border-b border-border/70 pb-1.5 last:border-0 last:pb-0"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>
      ))}
    </div>
  )
  if (i === 2) return (
    <div className={cn(box, 'space-y-2.5')}>
      <div className="flex gap-1.5">{['Classic', 'Luxury', 'Fast cut'].map((t, j) => <span key={t} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', j === 0 ? 'border-ink bg-ink text-white' : 'border-border')}>{t}</span>)}</div>
      <div className="flex items-center gap-2 text-sm"><Music className="size-4 text-brand" /> Calm morning<span className="ml-auto flex h-4 items-end gap-0.5">{[3, 7, 5, 9, 4, 8, 6].map((h, k) => <span key={k} className="w-1 rounded-full bg-brand/60" style={{ height: h * 1.6 }} />)}</span></div>
    </div>
  )
  return (
    <div className={cn(box, 'space-y-2')}>
      <span className="flex h-10 items-center justify-center gap-2 rounded-lg bg-whatsapp text-sm font-semibold text-white"><WhatsAppIcon /> Send on WhatsApp</span>
      <div className="flex gap-1.5 text-xs text-muted-foreground">{['9:16', '1:1', '16:9'].map((f) => <span key={f} className="flex-1 rounded-md border border-border py-1 text-center">{f}</span>)}</div>
    </div>
  )
}

function Examples() {
  return (
    <section id="examples" className="scroll-mt-20 py-24">
      <Container>
        <Eyebrow>Examples</Eyebrow>
        <h2 className="max-w-2xl text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[1.04]">Three styles. Same photos you already have.</h2>
        <p className="mt-4 max-w-xl text-muted-foreground">Every example here was rendered by Walkthru from a handful of listing photos. Nothing was filmed.</p>
        <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLES.map((s) => (
            <figure key={s.id} className="flex flex-col items-center text-center">
              <Phone className="w-[min(78%,280px)]"><LoopVideo src={S(`${s.id}.mp4`)} poster={S(`${s.id}.jpg`)} label={`${s.template} style sample: ${s.title}`} /></Phone>
              <figcaption className="mt-6">
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{s.template}</span>
                <p className="mt-3 font-heading text-lg font-medium">{s.title}</p>
                <p className="text-sm text-muted-foreground">{s.meta} · {s.music}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  )
}

function Features() {
  return (
    <section id="features" className="scroll-mt-20 border-t border-border bg-surface py-24">
      <Container>
        <Eyebrow>Features</Eyebrow>
        <h2 className="max-w-3xl text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[1.04]">Everything a listing video needs. Nothing you have to learn.</h2>
        <div className="mt-14 grid gap-px overflow-hidden rounded-[20px] border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const I = ICONS[f.icon as keyof typeof ICONS]
            return (
              <article key={f.title} className="bg-card p-6">
                <I className="size-6 text-brand" strokeWidth={1.75} />
                <h3 className="mt-5 text-lg font-medium leading-snug">{f.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{f.text}</p>
              </article>
            )
          })}
        </div>
      </Container>
    </section>
  )
}

function WhatsAppSection() {
  return (
    <section className="py-24">
      <Container className="grid items-center gap-14 lg:grid-cols-2">
        <div className="order-2 lg:order-1">
          <div className="mx-auto w-[min(100%,340px)]">
            <Phone>
              <div className="flex size-full flex-col bg-chat">
                <div className="flex items-center gap-3 bg-ink px-4 pb-3 pt-10 text-white">
                  <span className="grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold">MK</span>
                  <div className="leading-tight"><p className="text-sm font-semibold">Meera K.</p><p className="text-[11px] text-white/60">online</p></div>
                </div>
                <div className="flex flex-1 flex-col justify-end gap-2 p-3">
                  <p className="max-w-[78%] self-start rounded-xl rounded-tl-sm bg-card px-3 py-2 text-[13px] shadow-sm">Hi! Anything with a garden near Lonavala?</p>
                  <div className="ml-auto w-[76%] rounded-xl rounded-tr-sm bg-chat-out p-1.5 shadow-sm">
                    <div className="relative overflow-hidden rounded-lg"><LoopVideo src={S('lake-villa-square.mp4')} poster={S('lake-villa-square.jpg')} label="Square version of the sample video, as received in a chat" className="aspect-square" /></div>
                    <p className="px-1.5 pb-1 pt-2 text-[12.5px] leading-snug">*Lake-view villa with garden* 🌿<br />₹2.4 Cr · 4 bed · 3,200 sq ft<br />Want to see it this weekend?</p>
                  </div>
                  <p className="max-w-[60%] self-start rounded-xl rounded-tl-sm bg-card px-3 py-2 text-[13px] shadow-sm">Love it. Saturday 11?</p>
                </div>
              </div>
            </Phone>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <Eyebrow>WhatsApp first</Eyebrow>
          <h2 className="text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[1.04]">Send the tour where your buyers already are.</h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">Most enquiries end up in a WhatsApp chat. Walkthru is built around that moment.</p>
          <ul className="mt-8 space-y-5">
            {[
              ['The file, not a link', 'On your phone, the video goes into the chat as a playable MP4, sized under WhatsApp’s 16 MB limit.'],
              ['A share page for everyone else', 'Send one link that opens the video, the details and a “Chat on WhatsApp” button that messages you.'],
              ['A caption that does the talking', 'Price, specs and a call to visit, written from your details and ready to paste.'],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-4">
                <span className="mt-1 grid size-8 flex-none place-items-center rounded-full bg-whatsapp/10 text-whatsapp"><WhatsAppIcon /></span>
                <div><p className="font-semibold">{t}</p><p className="mt-1 text-muted-foreground">{d}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  )
}

function Audiences() {
  return (
    <section className="border-t border-border py-24">
      <Container>
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-brand">Who it’s for</p>
        <h2 className="max-w-2xl text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[1.04]">Made for the people who sell homes.</h2>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {(Object.entries(AUDIENCES) as [string, (typeof AUDIENCES)[keyof typeof AUDIENCES]][]).map(([k, a]) => (
            <Link key={k} to={`/for/${k}`} className="group flex flex-col overflow-hidden rounded-[20px] border border-border bg-card transition-shadow hover:shadow-[0_30px_60px_-36px_rgb(0_0_0/.35)]">
              <Clip name={AUDIENCE_CLIP[a.sample]} className="aspect-[16/10] opacity-90" />
              <div className="flex flex-1 flex-col p-6">
                <p className="text-sm text-muted-foreground">{a.label}</p>
                <h3 className="mt-2 text-2xl font-medium leading-snug">{a.hero}</h3>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold">See how it works <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  )
}

function Compare() {
  return (
    <section className="py-24">
      <Container className="max-w-[980px]">
        <Eyebrow>The math</Eyebrow>
        <h2 className="text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[1.04]">A shoot day for every listing doesn’t add up.</h2>
        <div className="mt-12 overflow-hidden rounded-[20px] border border-border bg-card">
          <div className="grid grid-cols-[1fr_1fr_1fr] border-b border-border bg-surface text-sm font-semibold max-sm:grid-cols-[0.9fr_1fr_1fr]">
            <span className="p-4">&nbsp;</span><span className="p-4 text-muted-foreground">Filming each property</span><span className="p-4 text-brand">Walkthru</span>
          </div>
          {COMPARE.rows.map(([k, a, b]) => (
            <div key={k} className="grid grid-cols-[1fr_1fr_1fr] border-b border-border text-[15px] last:border-0 max-sm:grid-cols-[0.9fr_1fr_1fr] max-sm:text-sm">
              <span className="p-4 font-medium">{k}</span>
              <span className="flex gap-2 p-4 text-muted-foreground"><X className="mt-0.5 size-4 flex-none" />{a}</span>
              <span className="flex gap-2 p-4"><Check className="mt-0.5 size-4 flex-none text-sage" />{b}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">General comparison. Videographer prices and turnaround vary by city and crew.</p>
      </Container>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <How />
      <Examples />
      <Features />
      <WhatsAppSection />
      <Audiences />
      <Compare />
      <section id="faq" className="scroll-mt-20 border-t border-border bg-surface py-24">
        <Container className="max-w-3xl">
          <h2 className="mb-10 text-center text-[clamp(2rem,4.4vw,3.25rem)] font-medium">Questions agents ask</h2>
          <FaqList items={FAQ} />
        </Container>
      </section>
      <Closing />
    </>
  )
}
