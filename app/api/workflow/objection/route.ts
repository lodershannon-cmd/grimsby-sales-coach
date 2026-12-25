/**
 * Grimsby Sales Coach — Objection workflow API
 *
 * POST /api/workflow/objection
 *
 * Returns ObjectionResponse — 7 fields for live conversation guidance.
 * Persists to coaching_sessions with workflow='objection' for signed-in
 * users. Anon users get the response without persistence.
 */

import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { guardCoachOutput } from '@/lib/outputGuard'
import {
  OBJECTION_STAGE_LABELS,
  OBJECTION_TYPE_LABELS,
  ObjectionRequest,
  ObjectionResponse,
  ObjectionStage,
  ObjectionType,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import {
  OBJECTION_SYSTEM_PROMPT,
  OBJECTION_JSON_INSTRUCTIONS,
  buildObjectionUserPrompt,
} from '@/lib/prompts/objection'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'
import { composeSystemPrompt } from '@/lib/prompts/dealershipRules'
import { callCoachCompletion } from '@/lib/ai/coachCompletion'

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const VALID_TYPES = Object.keys(OBJECTION_TYPE_LABELS) as ObjectionType[]
const VALID_STAGES = Object.keys(OBJECTION_STAGE_LABELS) as ObjectionStage[]

const MIN_WORDS_LENGTH = 5
const MAX_WORDS_LENGTH = 600
const MIN_NOTES_LENGTH = 0  // notes optional for objection
const MAX_NOTES_LENGTH = 1200
const MAX_VEHICLE_LENGTH = 120
// Vercel serverless function ceiling. The fallback helper (callCoachCompletion)
// runs its own per-attempt timeouts inside this window.
export const maxDuration = 60

function bad(error: string, status = 400) {
  return NextResponse.json({ error, code: 'BAD_REQUEST' }, { status })
}

function isObjectionResponseShape(v: unknown): v is ObjectionResponse {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  const isStringArr = (a: unknown): a is string[] =>
    Array.isArray(a) && a.every((x) => typeof x === 'string')
  return (
    typeof o.whatCustomerMayMean === 'string' &&
    typeof o.bestResponse === 'string' &&
    isStringArr(o.questionsToAsk) &&
    o.questionsToAsk.length > 0 &&
    isStringArr(o.whatNotToSay) &&
    o.whatNotToSay.length > 0 &&
    typeof o.alternativeWording === 'string' &&
    typeof o.escalationTrigger === 'string' &&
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

  const { role, objectionType, stage, vehicleInterest, customerWords, notes } =
    body as Record<string, unknown>

  if (typeof role !== 'string' || !(VALID_ROLES as string[]).includes(role)) {
    return bad('Invalid or missing role.')
  }
  if (typeof objectionType !== 'string' || !(VALID_TYPES as string[]).includes(objectionType)) {
    return bad('Invalid or missing objection type.')
  }
  if (typeof stage !== 'string' || !(VALID_STAGES as string[]).includes(stage)) {
    return bad('Invalid or missing stage.')
  }
  if (typeof vehicleInterest !== 'string' || vehicleInterest.trim().length === 0) {
    return bad('Vehicle interest is required.')
  }
  if (vehicleInterest.length > MAX_VEHICLE_LENGTH) {
    return bad(`Vehicle interest must be ${MAX_VEHICLE_LENGTH} characters or fewer.`)
  }
  if (typeof customerWords !== 'string') return bad('Customer words must be a string.')
  const trimmedCustomerWords = customerWords.trim()
  if (trimmedCustomerWords.length < MIN_WORDS_LENGTH) {
    return bad(`Tell the coach what the customer actually said (at least ${MIN_WORDS_LENGTH} characters).`)
  }
  if (trimmedCustomerWords.length > MAX_WORDS_LENGTH) {
    return bad(`Customer words must be ${MAX_WORDS_LENGTH} characters or fewer.`)
  }
  const safeNotes = typeof notes === 'string' ? notes.trim() : ''
  if (safeNotes.length > MAX_NOTES_LENGTH) {
    return bad(`Notes must be ${MAX_NOTES_LENGTH} characters or fewer.`)
  }

  const safety = checkForSensitiveData(
    `${vehicleInterest} ${trimmedCustomerWords} ${safeNotes}`
  )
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

  const objectionRequest: ObjectionRequest = {
    role: role as UserRole,
    objectionType: objectionType as ObjectionType,
    stage: stage as ObjectionStage,
    vehicleInterest: vehicleInterest.trim().slice(0, MAX_VEHICLE_LENGTH),
    customerWords: trimmedCustomerWords,
    notes: safeNotes,
  }

  const supabase = await createServerSupabase()
  const systemPrompt = await composeSystemPrompt(
    supabase,
    OBJECTION_SYSTEM_PROMPT,
    OBJECTION_JSON_INSTRUCTIONS,
    `${vehicleInterest} ${trimmedCustomerWords} ${safeNotes}`
  )
  const userPrompt = buildObjectionUserPrompt(objectionRequest)

  const completion = await callCoachCompletion({
    system: systemPrompt,
    user: userPrompt,
    temperature: 0.4,
    maxTokens: 1200,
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
  } catch (err) {
    console.error('[api/workflow/objection] content was not valid JSON', err)
    return NextResponse.json(
      { error: 'The coach response was malformed. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  if (!isObjectionResponseShape(parsed)) {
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
          workflow: 'objection',
          inputs: objectionRequest,
          response: checked,
          flagged_for_manager: flagged,
          triggers: flagged ? ['policy'] : [],
        })
        .select('id')
        .single()
      if (insertError) {
        console.error('[api/workflow/objection] persistence failed', insertError)
      } else {
        sessionId = insertResult?.id ?? null
      }
    }
  } catch (err) {
    console.error('[api/workflow/objection] persistence threw', err)
  }

  return NextResponse.json<ObjectionResponse & { sessionId?: string | null }>(
    { ...checked, sessionId },
    { status: 200 }
  )
}
