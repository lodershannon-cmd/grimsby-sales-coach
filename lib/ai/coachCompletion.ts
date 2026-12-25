import { getOpenAIKey } from './openaiKey'
/**
 * Grimsby Sales Coach — OpenAI chat completion with automatic model fallback.
 *
 * WHY THIS EXISTS
 * Every coaching route used to make ONE call to ONE model with one abort
 * timeout. When OpenAI ran a model slow (e.g. gpt-4o-mini on 2026-05-27),
 * every request hung to the timeout and the sales executive saw "The coach took
 * too long to respond." On a busy floor that is unacceptable.
 *
 * This helper tries the primary model first and, if it times out or returns a
 * retryable error (429 / 5xx / network / empty body), automatically retries on
 * a fallback model — all inside the route's `export const maxDuration = 60`
 * window. The sales executive gets an answer instead of a timeout, and we only pay
 * for the pricier fallback on the rare occasions the primary stalls.
 *
 * Model chain (de-duplicated, in order):
 *   1. OPENAI_MODEL           (default 'gpt-4o-mini') — cheap, fast when healthy
 *   2. OPENAI_FALLBACK_MODEL  (default 'gpt-4o')      — reliable backup
 *
 * If the two resolve to the same model the chain collapses to one attempt, so
 * this is safe no matter how the env vars are set.
 *
 * The caller keeps full ownership of prompt building, JSON parsing, response-
 * shape validation and persistence. This helper only replaces the raw network
 * call + timeout + upstream error handling that every route duplicated.
 */

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions'
const DEFAULT_PRIMARY_MODEL = 'gpt-4o-mini'
const DEFAULT_FALLBACK_MODEL = 'gpt-4o'

export type CoachCompletionErrorCode = 'CONFIG_ERROR' | 'TIMEOUT' | 'UPSTREAM_ERROR'

export interface CoachCompletionParams {
  /** System prompt (already composed by the route). */
  system: string
  /** User prompt (already built by the route). */
  user: string
  /** Sampling temperature — pass the route's existing value. */
  temperature: number
  /** Max completion tokens — pass the route's existing value. */
  maxTokens: number
}

export type CoachCompletionResult =
  | { ok: true; content: string; modelUsed: string }
  | { ok: false; code: CoachCompletionErrorCode; status: number }

type RetryReason = 'timeout' | 'network' | 'http' | 'empty'
type AttemptOutcome = { kind: 'ok'; content: string } | { kind: 'retry'; reason: RetryReason }

/** Ordered, de-duplicated list of models to try. */
function resolveModelChain(): string[] {
  const primary = process.env.OPENAI_MODEL?.trim() || DEFAULT_PRIMARY_MODEL
  const fallback = process.env.OPENAI_FALLBACK_MODEL?.trim() || DEFAULT_FALLBACK_MODEL
  return Array.from(new Set([primary, fallback].filter(Boolean)))
}

/**
 * Per-attempt timeout. Two attempts (20s + 30s = 50s) fit inside maxDuration=60
 * with headroom for Supabase calls. A single-model chain gets the full 45s.
 */
function timeoutForAttempt(index: number, total: number): number {
  if (total === 1) return 45_000
  return index === 0 ? 20_000 : 30_000
}

async function attempt(
  model: string,
  apiKey: string,
  params: CoachCompletionParams,
  timeoutMs: number,
): Promise<AttemptOutcome> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: params.temperature,
        max_tokens: params.maxTokens,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: params.system },
          { role: 'user', content: params.user },
        ],
      }),
      signal: controller.signal,
    })

    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      console.error('[ai/coachCompletion] non-OK', model, res.status, detail.slice(0, 300))
      return { kind: 'retry', reason: 'http' }
    }

    const envelope = (await res.json().catch(() => null)) as
      | { choices?: Array<{ message?: { content?: string } }> }
      | null
    const content = envelope?.choices?.[0]?.message?.content
    if (typeof content !== 'string' || content.trim().length === 0) {
      console.error('[ai/coachCompletion] empty content', model)
      return { kind: 'retry', reason: 'empty' }
    }
    return { kind: 'ok', content }
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError'
    console.error('[ai/coachCompletion]', isAbort ? 'timeout' : 'network error', model, err)
    return { kind: 'retry', reason: isAbort ? 'timeout' : 'network' }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Call OpenAI with automatic fallback. Returns the raw assistant message
 * content (a JSON string the caller still parses + validates) on success, or a
 * typed failure mapping to the same error codes/statuses the routes already
 * used: TIMEOUT → 504, UPSTREAM_ERROR → 502, CONFIG_ERROR → 503.
 */
export async function callCoachCompletion(
  params: CoachCompletionParams,
): Promise<CoachCompletionResult> {
  const apiKey = getOpenAIKey()
  if (!apiKey) {
    return { ok: false, code: 'CONFIG_ERROR', status: 503 }
  }

  const chain = resolveModelChain()
  let lastReason: RetryReason = 'network'

  for (let i = 0; i < chain.length; i++) {
    const outcome = await attempt(chain[i], apiKey, params, timeoutForAttempt(i, chain.length))
    if (outcome.kind === 'ok') {
      return { ok: true, content: outcome.content, modelUsed: chain[i] }
    }
    lastReason = outcome.reason
  }

  return lastReason === 'timeout'
    ? { ok: false, code: 'TIMEOUT', status: 504 }
    : { ok: false, code: 'UPSTREAM_ERROR', status: 502 }
}
