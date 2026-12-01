import { Link, NavLink } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { Logo } from './Logo'

const NAV = [['/#how', 'How it works'], ['/#features', 'Features'], ['/for/agents', 'For agents'], ['/for/photographers', 'For photographers'], ['/pricing', 'Pricing']] as const
const link = 'rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground'

export function Header() {
  const { user } = useAuth()
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" aria-label="Walkthru home"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-0.5 lg:flex">
          {NAV.map(([to, l]) => (to.includes('#') ? <a key={to} href={to} className={link}>{l}</a> : <NavLink key={to} to={to} className={link}>{l}</NavLink>))}
        </nav>
        <div className="flex items-center gap-1.5">
          {user ? (
            <>
              <Link to="/demo" className={cn(buttonVariants({ variant: 'outline' }), 'hidden h-10 rounded-xl px-4 lg:inline-flex')}>Book a demo</Link>
              <Link to="/app" className={cn(buttonVariants(), 'h-10 rounded-xl px-4')}>My videos</Link>
            </>
          ) : (
            <>
              <Link to="/login" className={cn(buttonVariants({ variant: 'ghost' }), 'hidden h-10 rounded-xl px-4 sm:inline-flex')}>Log in</Link>
              <Link to="/demo" className={cn(buttonVariants({ variant: 'outline' }), 'hidden h-10 rounded-xl px-4 lg:inline-flex')}>Book a demo</Link>
              <Link to="/register" className={cn(buttonVariants(), 'h-10 rounded-xl px-4')}>Make a free video</Link>
            </>
          )}
          <Sheet>
            <SheetTrigger className={cn(buttonVariants({ variant: 'ghost', size: 'icon-lg' }), 'lg:hidden')} aria-label="Open menu"><Menu /></SheetTrigger>
            <SheetContent side="right" className="w-[86%] max-w-sm p-6">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <Logo />
              <nav className="mt-6 flex flex-col gap-1">
                {NAV.map(([to, l]) => <a key={to} href={to} className={cn(link, 'py-3 text-base')}>{l}</a>)}
                <a href="/for/agencies" className={cn(link, 'py-3 text-base')}>For agencies</a>
                <a href="/demo" className={cn(link, 'py-3 text-base')}>Book a demo</a>
                {!user && <a href="/login" className={cn(link, 'py-3 text-base')}>Log in</a>}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
