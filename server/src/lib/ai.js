// DeepSeek (OpenAI-compatible chat completions). Text + image in, text out.
const BASE = () => (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, '')
const MODEL = () => process.env.AI_MODEL || 'deepseek-flash'
export const aiEnabled = () => !!process.env.DEEPSEEK_API_KEY

const fail = (status, message) => Object.assign(new Error(message), { status })

/**
 * @param {{ system?: string, user: string, images?: Buffer[], json?: boolean, maxTokens?: number }} o
 * @returns {Promise<string|object>} text, or the parsed object when json is true
 */
export async function chat({ system, user, images = [], json = false, maxTokens = 900 }) {
  if (!aiEnabled()) throw fail(503, 'AI isn’t connected: the server has no DeepSeek API key.')
  const content = images.length
    ? [{ type: 'text', text: user }, ...images.map((b) => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b.toString('base64')}` } }))]
    : user
  const body = {
    model: MODEL(), max_tokens: maxTokens, reasoning_effort: 'low',
    messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content }],
    ...(json ? { response_format: { type: 'json_object' } } : {}),
  }
  for (let attempt = 0; ; attempt++) {
    let res
    try {
      res = await fetch(`${BASE()}/chat/completions`, {
        method: 'POST', signal: AbortSignal.timeout(45_000),
        headers: { Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    } catch (e) {
      if (attempt < 1) continue
      console.error('AI request failed:', e.name)
      throw fail(503, 'AI is busy right now. Try again in a moment.')
    }
    if (res.status === 401) throw fail(503, 'AI isn’t connected: the DeepSeek API key was rejected.')
    if (res.status === 402) throw fail(503, 'AI balance ran out. Top up the DeepSeek account to keep using AI.')
    if (!res.ok) {
      if (attempt < 1 && (res.status === 429 || res.status >= 500)) { await new Promise((r) => setTimeout(r, 1500)); continue }
      console.error('AI error', res.status, (await res.text().catch(() => '')).slice(0, 300))
      throw fail(503, 'AI is busy right now. Try again in a moment.')
    }
    const data = await res.json()
    const text = String(data.choices?.[0]?.message?.content || '').trim()
    if (!json) {
      if (text) return text
    } else {
      try { return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')) } catch { /* retry once */ }
    }
    if (attempt >= 1) throw fail(503, 'AI didn’t return a usable answer. Try again.')
    body.max_tokens = Math.round(body.max_tokens * 1.6) // usually ran out of room while reasoning
  }
}

// Per-user hourly limits protect the API balance.
const LIMITS = { photo: 150, text: 40 }
const hits = new Map()
export function limit(userId, kind, n = 1) {
  const now = Date.now(), key = `${userId}:${kind}`
  const list = (hits.get(key) || []).filter((t) => now - t < 3_600_000)
  if (list.length + n > LIMITS[kind]) throw fail(429, 'You’ve used a lot of AI in the last hour. Try again a bit later.')
  for (let i = 0; i < n; i++) list.push(now)
  hits.set(key, list)
}

export const LANGUAGES = { en: 'English', hinglish: 'Hinglish', hi: 'Hindi', mr: 'Marathi', gu: 'Gujarati', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', bn: 'Bengali', pa: 'Punjabi', ml: 'Malayalam' }
// How each caption language must be written (models drift into Latin letters without this).
export const SCRIPTS = { hinglish: 'Hindi written in English (Latin) letters, the way people text on WhatsApp', hi: 'Hindi in Devanagari script', mr: 'Marathi in Devanagari script', gu: 'Gujarati in Gujarati script', ta: 'Tamil in Tamil script', te: 'Telugu in Telugu script', kn: 'Kannada in Kannada script', bn: 'Bengali in Bengali script', pa: 'Punjabi in Gurmukhi script', ml: 'Malayalam in Malayalam script' }
