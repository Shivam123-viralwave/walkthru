import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

// Phone frame (9:16) — Walkthru's signature container for real rendered videos.
export function Phone({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('relative rounded-[34px] bg-ink p-[6px] shadow-[0_40px_90px_-40px_rgb(20_22_26/.6)]', className)}>
      <div className="relative aspect-[9/16] overflow-hidden rounded-[29px] bg-ink">{children}</div>
      <span aria-hidden className="absolute left-1/2 top-[11px] h-[10px] w-[22%] -translate-x-1/2 rounded-full bg-ink/90" />
    </div>
  )
}

// Muted looping video that only plays while visible (saves battery and bandwidth).
export function LoopVideo({ src, poster, className, label }: { src: string; poster?: string; className?: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    // Plays while on screen and pauses off screen (videos are the product, so they play for everyone).
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause() }, { threshold: 0.15 })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label || undefined} aria-hidden={label ? undefined : true} className={cn('size-full object-cover', className)} />
}
