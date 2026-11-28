import type { Video } from './api'

// Text that goes with the video on WhatsApp: the agent's caption if set, otherwise the listing facts.
export function shareText(v: Pick<Video, 'title' | 'price' | 'location' | 'beds' | 'baths' | 'area' | 'caption'>, link: string) {
  if (v.caption?.trim()) return `${v.caption.trim()}\n\n▶ Watch the video: ${link}`
  const specs = [v.beds && `${v.beds} bed`, v.baths && `${v.baths} bath`, v.area].filter(Boolean).join(' · ')
  return [`*${v.title}*`, [v.price, v.location].filter(Boolean).join(' · '), specs, '', `▶ Watch the video tour: ${link}`].filter((l, i) => l || i === 3).join('\n')
}
export const shareLink = (slug: string) => `${window.location.origin}/v/${slug}`
export const waLink = (text: string, phone?: string | null) => `https://wa.me/${(phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`

// On phones, the share sheet can hand the MP4 file itself to WhatsApp.
export async function shareFile(url: string, name: string, text: string): Promise<'shared' | 'unsupported' | 'cancelled'> {
  if (!('canShare' in navigator)) return 'unsupported'
  const blob = await fetch(url).then((r) => r.blob())
  const file = new File([blob], name, { type: 'video/mp4' })
  if (!navigator.canShare({ files: [file] })) return 'unsupported'
  try { await navigator.share({ files: [file], text }); return 'shared' } catch { return 'cancelled' }
}
export const mb = (n: number | null) => (n ? `${(n / 1024 / 1024).toFixed(1)} MB` : '')
