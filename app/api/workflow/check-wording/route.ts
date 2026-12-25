/**
 * Grimsby Sales Coach — Check-wording workflow API
 *
 * POST /api/workflow/check-wording
 *
 * Returns CheckWordingResponse. Persists to coaching_sessions with
 * workflow='check_wording'.
 */

import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { guardCoachOutput } from '@/lib/outputGuard'
import {
  CheckVerdict,
  CheckWordingRequest,
  CheckWordingResponse,
  DRAFT_TYPE_LABELS,
  DraftType,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import {
  CHECK_WORDING_SYSTEM_PROMPT,
  CHECK_WORDING_JSON_INSTRUCTIONS,
  buildCheckWordingUserPrompt,
} from '@/lib/prompts/checkWording'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'
import { composeSystemPrompt } from '@/lib/prompts/dealershipRules'
import { callCoachCompletion } from '@/lib/ai/coachCompletion'

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const VALID_DRAFT_TYPES = Object.keys(DRAFT_TYPE_LABELS) as DraftType[]
const VALID_VERDICTS: CheckVerdict[] = ['safe', 'needs_work', 'unsafe']

const MIN_DRAFT_LENGTH = 5
const MAX_DRAFT_LENGTH = 2500
const MAX_CONTEXT_LENGTH = 1000
// Vercel serverless function ceiling. The fallback helper (callCoachCompletion)
// runs its own per-attempt timeouts inside this window.
export const maxDuration = 60

function bad(error: string, status = 400) {
  return NextResponse.json({ error, code: 'BAD_REQUEST' }, { status })
}

function isCheckWordingResponseShape(v: unknown): v is CheckWordingResponse {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  const isStringArr = (a: unknown): a is string[] =>
    Array.isArray(a) && a.every((x) => typeof x === 'string')
  return (
    typeof o.verdict === 'string' &&
    (VALID_VERDICTS as string[]).includes(o.verdict) &&
    typeof o.verdictReason === 'string' &&
    isStringArr(o.issuesFound) &&
    typeof o.improvedVersion === 'string' &&
    isStringArr(o.principlesApplied) &&
    o.principlesApplied.length > 0 &&
    typeof o.managerApprovalWarning === 'string'
  )
}

export async function POST(req: NextRequest) {
  // Access gate — every signed-in Grimsby user has access (no trials or subscriptions);
  // these workflow routes can't be used to bypass the /api/coach gate. Signed-
  // out users pass (public free experience); rate limiting still applies below.
  const gateUser = await getSessionUser()
  if (!gateUser) {
    return NextResponse.json({ error: 'Please sign in to use Grimsby Sales Coach.' }, { status: 401 })
  }
  if (gateUser && !(await hasAppAccessWithPass(gateUser))) {
    return NextResponse.json(
      { error: 'Your access to the Grimsby Sales Coach is switched off. Speak to your sales manager.', code: 'ACCESS_BLOCKED' },
      { status: 402 },
    )
  }

  const limit = checkRateLimit(getClientKey(req))
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many requests. Please wait ${limit.retryAfterSeconds} second${limit.retryAfterSeconds === 1 ? '' : 's'} and try again.`,
        code: 'RATE_LIMITED',
      },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return bad('Invalid request body. Expected JSON.')
  }
  if (!body || typeof body !== 'object') return bad('Invalid request body.')

  const { role, draftType, draftText, context } = body as Record<string, unknown>

  if (typeof role !== 'string' || !(VALID_ROLES as string[]).includes(role)) {
    return bad('Invalid or missing role.')
  }
  if (typeof draftType !== 'string' || !(VALID_DRAFT_TYPES as string[]).includes(draftType)) {
    return bad('Invalid or missing draft type.')
  }
  if (typeof draftText !== 'string') return bad('Draft must be a string.')
  const trimmedDraft = draftText.trim()
  if (trimmedDraft.length < MIN_DRAFT_LENGTH) {
    return bad(`Paste the draft you want checked (at least ${MIN_DRAFT_LENGTH} characters).`)
  }
  if (trimmedDraft.length > MAX_DRAFT_LENGTH) {
    return bad(`Draft must be ${MAX_DRAFT_LENGTH} characters or fewer.`)
  }
  const safeContext = typeof context === 'string' ? context.trim() : ''
  if (safeContext.length > MAX_CONTEXT_LENGTH) {
    return bad(`Context must be ${MAX_CONTEXT_LENGTH} characters or fewer.`)
  }

  // Note: we don't block on safety filter here. The whole POINT of this
  // workflow is to check potentially problematic drafts. If PII is in the
  // draft, the model will flag and remove it in improvedVersion.
  // However we DO block egregious clear-text PII before sending to OpenAI.
  const safety = checkForSensitiveData(`${trimmedDraft} ${safeContext}`)
  if (safety.hasIssue) {
    return NextResponse.json(
      {
        error:
          'Please remove identifying personal data (names, National Insurance numbers, phone numbers, VINs, registration numbers, finance figures, bank details, addresses) before submitting. ' +
          safety.message,
        code: 'SENSITIVE_DATA',
      },
      { status: 400 }
    )
  }

  const apiKey = getOpenAIKey()
  if (!apiKey) {
    return NextResponse.json(
      {
        error: 'The coach is not configured yet. Please contact the administrator.',
        code: 'CONFIG_ERROR',
      },
      { status: 503 }
    )
  }

  const cwRequest: CheckWordingRequest = {
    role: role as UserRole,
    draftType: draftType as DraftType,
    draftText: trimmedDraft,
    context: safeContext,
  }

  const supabase = await createServerSupabase()
  const systemPrompt = await composeSystemPrompt(
    supabase,
    CHECK_WORDING_SYSTEM_PROMPT,
    CHECK_WORDING_JSON_INSTRUCTIONS,
    `${trimmedDraft} ${safeContext}`
  )
  const userPrompt = buildCheckWordingUserPrompt(cwRequest)

  const completion = await callCoachCompletion({
    system: systemPrompt,
    user: userPrompt,
    temperature: 0.3,
    maxTokens: 1500,
  })
  if (!completion.ok) {
    return NextResponse.json(
      {
        error:
          completion.code === 'TIMEOUT'
            ? 'The coach took too long to respond. Please try again.'
            : 'The coach is temporarily unavailable. Please try again.',
        code: completion.code,
      },
      { status: completion.status }
    )
  }
  const content = completion.content

  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    return NextResponse.json(
      { error: 'The coach response was malformed. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  if (!isCheckWordingResponseShape(parsed)) {
    return NextResponse.json(
      { error: 'The coach response was incomplete. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  // Hard safety check on what the AI wrote (FCA via ITC Compliance, Consumer Duty,
  // DMCC Act 2024). Removes any finance figure, cover confirmation, delivery promise,
  // money figure, discount, legal commitment or pressure line before staff see it.
  const checked = guardCoachOutput(parsed).response

  let sessionId: string | null = null
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user) {
      const flagged =
        checked.verdict !== 'safe' ||
        checked.managerApprovalWarning.trim().length > 0
      const { data: insertResult, error: insertError } = await supabase
        .from('coaching_sessions')
        .insert({
          user_id: user.id,
          workflow: 'check_wording',
          inputs: cwRequest,
          response: checked,
          flagged_for_manager: flagged,
          triggers: flagged ? ['policy'] : [],
        })
        .select('id')
        .single()
      if (insertError) {
        console.error('[api/workflow/check-wording] persistence failed', insertError)
      } else {
        sessionId = insertResult?.id ?? null
      }
    }
  } catch (err) {
    console.error('[api/workflow/check-wording] persistence threw', err)
  }

  return NextResponse.json<CheckWordingResponse & { sessionId?: string | null }>(
    { ...checked, sessionId },
    { status: 200 }
  )
}
