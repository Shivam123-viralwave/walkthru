import { Suspense } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { CreditCard, LogOut, Plus, Settings } from 'lucide-react'
import { Toaster } from '@/components/ui/sonner'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { Logo } from '@/components/site/Logo'

const tab = ({ isActive }: { isActive: boolean }) => cn('flex h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors', isActive ? 'bg-surface text-foreground' : 'text-muted-foreground hover:text-foreground')

export function AppShell() {
  const { user, loading, signOut } = useAuth()
  const loc = useLocation()
  if (loading) return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground" role="status">Loading…</div>
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-4 sm:px-6">
          <Link to="/app" aria-label="My videos"><Logo /></Link>
          <nav aria-label="App" className="ml-4 hidden items-center gap-1 md:flex">
            <NavLink end to="/app" className={tab}>My videos</NavLink>
            <NavLink to="/app/brand" className={tab}>Brand kit</NavLink>
            <NavLink to="/app/credits" className={tab}>Credits</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/app/credits" className="hidden h-9 items-center rounded-full border border-border bg-card px-3 text-sm font-medium sm:flex" aria-label={`${user.credits} videos left`}>
              <span className="tabular mr-1 font-semibold">{user.credits}</span> video{user.credits === 1 ? '' : 's'} left
            </Link>
            <Link to="/app/new" className={cn(buttonVariants(), 'h-10 rounded-xl px-4')}><Plus /> <span className="max-sm:hidden">New video</span></Link>
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="Account menu" className="grid size-10 place-items-center rounded-full bg-brand-soft font-semibold text-brand">{user.name.slice(0, 1).toUpperCase()}</DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div>
                <DropdownMenuSeparator />
                <DropdownMenuItem render={<Link to="/app/brand" />} className="md:hidden">Brand kit</DropdownMenuItem>
                <DropdownMenuItem render={<Link to="/app/credits" />}><CreditCard /> Credits · {user.credits} left</DropdownMenuItem>
                <DropdownMenuItem render={<Link to="/app/settings" />}><Settings /> Settings</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut}><LogOut /> Log out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 sm:py-10"><Suspense fallback={<div className="min-h-[50vh]" />}><Outlet /></Suspense></main>
      <Toaster position="bottom-center" />
    </div>
  )
}
