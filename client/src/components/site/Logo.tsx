import { cn } from '@/lib/utils'

// Walkthru mark: a doorway with a play triangle — "walk through the door".
export function Logo({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="9" className={inverted ? 'fill-white' : 'fill-ink'} />
        <path d="M9 26V12.5a7 7 0 0 1 14 0V26" fill="none" strokeWidth="2.2" className={inverted ? 'stroke-ink' : 'stroke-white'} />
        <path d="M14 15.2v7.6l6-3.8z" className={inverted ? 'fill-ink' : 'fill-white'} />
      </svg>
      <span className={cn('font-heading text-[22px] font-semibold tracking-[-0.03em]', inverted ? 'text-white' : 'text-ink')}>walkthru</span>
    </span>
  )
}
