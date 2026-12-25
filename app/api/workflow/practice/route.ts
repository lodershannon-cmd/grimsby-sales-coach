/**
 * Grimsby Sales Coach — Practice workflow API
 *
 * POST /api/workflow/practice
 *
 * Returns PracticeResponse with a 1-5 score and structured feedback.
 * Persists to coaching_sessions with workflow='practice'.
 */

import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { guardCoachOutput } from '@/lib/outputGuard'
import {
  PRACTICE_MOMENT_LABELS,
  PracticeMoment,
  PracticeRequest,
  PracticeResponse,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import {
  PRACTICE_SYSTEM_PROMPT,
  PRACTICE_JSON_INSTRUCTIONS,
  buildPracticeUserPrompt,
} from '@/lib/prompts/practice'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'
import { composeSystemPrompt } from '@/lib/prompts/dealershipRules'
import { callCoachCompletion } from '@/lib/ai/coachCompletion'

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const VALID_MOMENTS = Object.keys(PRACTICE_MOMENT_LABELS) as PracticeMoment[]

const MIN_SCENARIO_LENGTH = 20
const MAX_SCENARIO_LENGTH = 1500
const MIN_REPLY_LENGTH = 5
const MAX_REPLY_LENGTH = 1500
// Vercel serverless function ceiling. The fallback helper (callCoachCompletion)
// runs its own per-attempt timeouts inside this window.
export const maxDuration = 60

function bad(error: string, status = 400) {
  return NextResponse.json({ error, code: 'BAD_REQUEST' }, { status })
}

function isPracticeResponseShape(v: unknown): v is PracticeResponse {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  const isStringArr = (a: unknown): a is string[] =>
    Array.isArray(a) && a.every((x) => typeof x === 'string')
  return (
    typeof o.score === 'number' &&
    Number.isInteger(o.score) &&
    o.score >= 1 &&
    o.score <= 5 &&
    typeof o.scoreReason === 'string' &&
    isStringArr(o.whatYouDidWell) &&
    o.whatYouDidWell.length > 0 &&
    isStringArr(o.whatToImprove) &&
    typeof o.betterWording === 'string' &&
    typeof o.whyItWorks === 'string' &&
    typeof o.nextPracticeTask === 'string' &&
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

  const { role, moment, customerScenario, staffReply } =
    body as Record<string, unknown>

  if (typeof role !== 'string' || !(VALID_ROLES as string[]).includes(role)) {
    return bad('Invalid or missing role.')
  }
  if (typeof moment !== 'string' || !(VALID_MOMENTS as string[]).includes(moment)) {
    return bad('Invalid or missing practice moment.')
  }
  if (typeof customerScenario !== 'string') return bad('Customer scenario must be a string.')
  const trimmedScenario = customerScenario.trim()
  if (trimmedScenario.length < MIN_SCENARIO_LENGTH) {
    return bad(`Describe the customer scenario in a bit more detail (at least ${MIN_SCENARIO_LENGTH} characters).`)
  }
  if (trimmedScenario.length > MAX_SCENARIO_LENGTH) {
    return bad(`Customer scenario must be ${MAX_SCENARIO_LENGTH} characters or fewer.`)
  }
  if (typeof staffReply !== 'string') return bad('Your reply must be a string.')
  const trimmedReply = staffReply.trim()
  if (trimmedReply.length < MIN_REPLY_LENGTH) {
    return bad(`Type out the reply you would use (at least ${MIN_REPLY_LENGTH} characters).`)
  }
  if (trimmedReply.length > MAX_REPLY_LENGTH) {
    return bad(`Reply must be ${MAX_REPLY_LENGTH} characters or fewer.`)
  }

  const safety = checkForSensitiveData(`${trimmedScenario} ${trimmedReply}`)
  if (safety.hasIssue) {
    return NextResponse.json(
      { error: safety.message, code: 'SENSITIVE_DATA' },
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

  const practiceRequest: PracticeRequest = {
    role: role as UserRole,
    moment: moment as PracticeMoment,
    customerScenario: trimmedScenario,
    staffReply: trimmedReply,
  }

  const supabase = await createServerSupabase()
  const systemPrompt = await composeSystemPrompt(
    supabase,
    PRACTICE_SYSTEM_PROMPT,
    PRACTICE_JSON_INSTRUCTIONS,
    `${trimmedScenario} ${trimmedReply}`
  )
  const userPrompt = buildPracticeUserPrompt(practiceRequest)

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

  if (!isPracticeResponseShape(parsed)) {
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
      const flagged = checked.managerApprovalWarning.trim().length > 0
      const { data: insertResult, error: insertError } = await supabase
        .from('coaching_sessions')
        .insert({
          user_id: user.id,
          workflow: 'practice',
          inputs: practiceRequest,
          response: checked,
          flagged_for_manager: flagged,
          triggers: flagged ? ['policy'] : [],
        })
        .select('id')
        .single()
      if (insertError) {
        console.error('[api/workflow/practice] persistence failed', insertError)
      } else {
        sessionId = insertResult?.id ?? null
      }
    }
  } catch (err) {
    console.error('[api/workflow/practice] persistence threw', err)
  }

  return NextResponse.json<PracticeResponse & { sessionId?: string | null }>(
    { ...checked, sessionId },
    { status: 200 }
  )
}
