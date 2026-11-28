import { Link } from 'react-router-dom'
import { Logo } from './Logo'

const COLS: [string, [string, string][]][] = [
  ['Product', [['/#how', 'How it works'], ['/#features', 'Features'], ['/#examples', 'Examples'], ['/pricing', 'Pricing']]],
  ['Who it’s for', [['/for/agents', 'Agents & brokers'], ['/for/photographers', 'Property photographers'], ['/for/agencies', 'Agencies & builders']]],
  ['Help', [['/#faq', 'FAQ'], ['/register', 'Create an account'], ['/login', 'Log in']]],
]

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">Listing photos in, a video your clients actually watch out. Made for sharing on WhatsApp, Reels and YouTube.</p>
        </div>
        {COLS.map(([t, links]) => (
          <div key={t}>
            <p className="text-sm font-semibold">{t}</p>
            <ul className="mt-3 flex flex-col gap-2">
              {links.map(([to, l]) => <li key={to}><a href={to} className="text-sm text-muted-foreground hover:text-foreground">{l}</a></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-2 border-t border-border px-4 py-6 text-xs text-muted-foreground sm:px-6">
        <p>© {new Date().getFullYear()} Walkthru</p>
        <p>Sample photos: Wikimedia Commons contributors (CC BY / CC0). <Link to="/credits-photos" className="underline underline-offset-2">Photo credits</Link></p>
      </div>
    </footer>
  )
}
