# Walkthru design system — MASTER

Source of truth for the Walkthru UI. Tokens live in `client/src/index.css`; components never use raw hex.

## Product & mood
Walkthru turns listing photos into short property videos agents send on WhatsApp and post on social.
Audience: real-estate agents, brokers, property photographers (India-first, ₹ pricing, works anywhere).
Mood: clean white page, black text, editorial property magazine — not neon "AI". Calm surfaces, one confident accent, real photography.

## Colour tokens
| Token | Hex | Use |
|---|---|---|
| `--ink` | #000000 | text, primary buttons, dark sections |
| `--background` | #FFFFFF | page (pure white) |
| `--card` | #FFFFFF | cards, inputs |
| `--surface` | #F2EEE6 | alternate sections |
| `--border` | #E5E5E5 | hairlines |
| `--muted-foreground` | #000000 | all text is black (hierarchy from size/weight) |
| `--brand` | #000000 | monochrome: accents, price tags and focus are black |
| `--brand-soft` | #F2F2F2 | neutral chips |
| `--sage` | #6F8F7A | secondary accent: success, "ready" |
| `--whatsapp` | #1FA855 | ONLY on WhatsApp actions (never decorative) |

Monochrome site: white page, black text and buttons, no dark sections. Colour appears only in photos/videos and WhatsApp-green share actions. Videos still use the agent's own brand colour.

## Type
- Display: **Playfair Display Variable** for h1–h3 and the logo, tracking -0.02em, weight 500–600; italic for emphasis.
- Body/UI: **Figtree Variable**, 15–17px body, line-height 1.6.
- Video overlays use Noto Serif Display / Noto Sans (server fonts) to echo the web pair.
- Numerals in stats: Figtree tabular.

## Shape & depth
Radius: 12px controls, 20px cards, 36px phone frames. Shadows soft and warm: `0 30px 80px -40px rgb(20 22 26 / .35)`.

## Signature elements
1. **Phone frame** (9:16) with a real Walkthru-rendered video inside — hero, examples, WhatsApp chat mock.
2. **Camera path**: a thin dashed terracotta line tracing a move across a photo (how-it-works).
3. **Price tag chip**: terracotta rounded label, same as in the video overlay.

## Motion
- Transform/opacity only; 150–300ms UI, 500ms reveals; `prefers-reduced-motion` respected.
- Hero: photo stack that "becomes" the video (scroll-linked, one moment per page).
- Videos autoplay muted, `playsInline`, loop, with poster; pause when off-screen.

## Rules
- No mock data in the app: every number, video and list is real or the feature is visibly disabled with a reason.
- Touch targets ≥ 44px; visible focus ring (brand); labels on all inputs.
- Layout ≥ 320px wide, 16px gutter on mobile, no horizontal scroll.
- Icons: lucide only, 1.75 stroke. WhatsApp glyph is a local SVG.
