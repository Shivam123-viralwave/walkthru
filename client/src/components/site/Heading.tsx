import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

// Signature two-tone heading: a strong statement followed by a softer, muted line.
export function TwoTone({ strong, soft, as: As = 'h2', className, softFirst }: { strong: ReactNode; soft?: ReactNode; as?: 'h1' | 'h2' | 'h3'; className?: string; softFirst?: boolean }) {
  const s = <span className="block font-medium text-foreground">{strong}</span>
  const f = soft ? <span className="block font-normal italic text-muted-foreground">{soft}</span> : null
  return <As className={cn(className, 'leading-[0.98]')}>{softFirst ? <>{f}{s}</> : <>{s}{f}</>}</As>
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-brand', className)}>{children}</p>
}

export const Container = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('mx-auto w-full max-w-[1200px] px-4 sm:px-6', className)}>{children}</div>
)
