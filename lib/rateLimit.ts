/**
 * Grimsby Sales Coach — In-memory rate limiter
 *
 * A simple token-bucket per client IP. Used by `app/api/coach/route.ts`
 * to prevent accidental flooding of the OpenAI API and to provide a basic
 * abuse guard for the private prototype.
 *
 * Limits: 20 requests per minute per client IP, burst of 20, refills 1 token
 * every 3 seconds.
 *
 * Caveat: in-memory state only. On a horizontally scaled deployment (multiple
 * serverless instances or containers) this does NOT share state. For the
 * private prototype on a single dev server or single Vercel instance this is
 * sufficient. Production at scale should swap this for a shared store such as
 * Upstash / Redis / Vercel KV.
 *
 * No scenario text or user input is captured here — only an opaque IP-shaped
 * key and a token count.
 */

interface Bucket {
  tokens: number
  lastRefill: number
}

const buckets = new Map<string, Bucket>()

const MAX_TOKENS = 20
const REFILL_INTERVAL_MS = 3_000 // 1 token per 3s -> 20 per minute
const STALE_THRESHOLD_MS = 10 * 60 * 1000 // 10 minutes
const CLEANUP_INTERVAL_MS = 60 * 1000 // 1 minute

export interface RateLimitResult {
  allowed: boolean
  retryAfterSeconds: number
  remaining: number
}

export function checkRateLimit(key: string): RateLimitResult {
  const now = Date.now()
  let bucket = buckets.get(key)

  if (!bucket) {
    bucket = { tokens: MAX_TOKENS, lastRefill: now }
    buckets.set(key, bucket)
  }

  // Refill tokens based on elapsed time
  const elapsedMs = now - bucket.lastRefill
  if (elapsedMs >= REFILL_INTERVAL_MS) {
    const tokensToAdd = Math.floor(elapsedMs / REFILL_INTERVAL_MS)
    bucket.tokens = Math.min(MAX_TOKENS, bucket.tokens + tokensToAdd)
    bucket.lastRefill += tokensToAdd * REFILL_INTERVAL_MS
  }

  if (bucket.tokens > 0) {
    bucket.tokens -= 1
    return { allowed: true, retryAfterSeconds: 0, remaining: bucket.tokens }
  }

  const msUntilNextToken =
    REFILL_INTERVAL_MS - (now - bucket.lastRefill)
  return {
    allowed: false,
    retryAfterSeconds: Math.max(1, Math.ceil(msUntilNextToken / 1000)),
    remaining: 0,
  }
}

/**
 * Best-effort client identifier. Prefers proxy / CDN forwarding headers.
 * Falls back to a single shared key if no header is available, which means
 * all unidentified requests share one bucket — still better than no limit.
 */
export function getClientKey(req: Request): string {
  const xff = req.headers.get('x-forwarded-for')
  if (xff) {
    const first = xff.split(',')[0]?.trim()
    if (first) return first
  }
  const xri = req.headers.get('x-real-ip')
  if (xri) return xri.trim()
  const cfip = req.headers.get('cf-connecting-ip')
  if (cfip) return cfip.trim()
  return 'anonymous'
}

// Periodic cleanup of stale buckets so the in-memory map can't grow without bound.
// .unref() prevents this timer from keeping the Node process alive.
if (typeof setInterval !== 'undefined') {
  const handle = setInterval(() => {
    const now = Date.now()
    buckets.forEach((bucket, key) => {
      if (now - bucket.lastRefill > STALE_THRESHOLD_MS) {
        buckets.delete(key)
      }
    })
  }, CLEANUP_INTERVAL_MS)
  // unref isn't typed on all timer variants, hence the optional chaining
  ;(handle as unknown as { unref?: () => void }).unref?.()
}
