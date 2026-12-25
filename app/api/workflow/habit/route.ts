/**
 * Grimsby Sales Coach — Habit coaching workflow API
 *
 * POST /api/workflow/habit
 *
 * Internal staff coaching. Persists to coaching_sessions with
 * workflow='habit'. Most habits do NOT trigger manager-check.
 */

import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { guardCoachOutput } from '@/lib/outputGuard'
import {
  HABIT_AREA_LABELS,
  HABIT_STATE_LABELS,
  HabitArea,
  HabitRequest,
  HabitResponse,
  HabitState,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import {
  HABIT_SYSTEM_PROMPT,
  HABIT_JSON_INSTRUCTIONS,
  buildHabitUserPrompt,
} from '@/lib/prompts/habit'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'
import { composeSystemPrompt } from '@/lib/prompts/dealershipRules'
import { callCoachCompletion } from '@/lib/ai/coachCompletion'

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const VALID_AREAS = Object.keys(HABIT_AREA_LABELS) as HabitArea[]
const VALID_STATES = Object.keys(HABIT_STATE_LABELS) as HabitState[]

const MIN_CHALLENGE_LENGTH = 10
const MAX_CHALLENGE_LENGTH = 1200
// Vercel serverless function ceiling. The fallback helper (callCoachCompletion)
// runs its own per-attempt timeouts inside this window.
export const maxDuration = 60

function bad(error: string, status = 400) {
  return NextResponse.json({ error, code: 'BAD_REQUEST' }, { status })
}

function isHabitResponseShape(v: unknown): v is HabitResponse {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  const isStringArr = (a: unknown): a is string[] =>
    Array.isArray(a) && a.every((x) => typeof x === 'string')
  return (
    typeof o.whyItMatters === 'string' &&
    typeof o.todayAction === 'string' &&
    isStringArr(o.thisWeekChecklist) &&
    o.thisWeekChecklist.length > 0 &&
    isStringArr(o.commonPitfalls) &&
    o.commonPitfalls.length > 0 &&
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

  const { role, habitArea, state, challenge } = body as Record<string, unknown>

  if (typeof role !== 'string' || !(VALID_ROLES as string[]).includes(role)) {
    return bad('Invalid or missing role.')
  }
  if (typeof habitArea !== 'string' || !(VALID_AREAS as string[]).includes(habitArea)) {
    return bad('Invalid or missing habit area.')
  }
  if (typeof state !== 'string' || !(VALID_STATES as string[]).includes(state)) {
    return bad('Invalid or missing state.')
  }
  if (typeof challenge !== 'string') return bad('Challenge must be a string.')
  const trimmedChallenge = challenge.trim()
  if (trimmedChallenge.length < MIN_CHALLENGE_LENGTH) {
    return bad(`Tell the coach what's getting in the way (at least ${MIN_CHALLENGE_LENGTH} characters).`)
  }
  if (trimmedChallenge.length > MAX_CHALLENGE_LENGTH) {
    return bad(`Challenge must be ${MAX_CHALLENGE_LENGTH} characters or fewer.`)
  }

  const safety = checkForSensitiveData(trimmedChallenge)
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

  const habitRequest: HabitRequest = {
    role: role as UserRole,
    habitArea: habitArea as HabitArea,
    state: state as HabitState,
    challenge: trimmedChallenge,
  }

  const supabase = await createServerSupabase()
  const systemPrompt = await composeSystemPrompt(
    supabase,
    HABIT_SYSTEM_PROMPT,
    HABIT_JSON_INSTRUCTIONS,
    trimmedChallenge
  )
  const userPrompt = buildHabitUserPrompt(habitRequest)

  const completion = await callCoachCompletion({
    system: systemPrompt,
    user: userPrompt,
    temperature: 0.5,
    maxTokens: 900,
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

  if (!isHabitResponseShape(parsed)) {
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
          workflow: 'habit',
          inputs: habitRequest,
          response: checked,
          flagged_for_manager: flagged,
          triggers: flagged ? ['policy'] : [],
        })
        .select('id')
        .single()
      if (insertError) {
        console.error('[api/workflow/habit] persistence failed', insertError)
      } else {
        sessionId = insertResult?.id ?? null
      }
    }
  } catch (err) {
    console.error('[api/workflow/habit] persistence threw', err)
  }

  return NextResponse.json<HabitResponse & { sessionId?: string | null }>(
    { ...checked, sessionId },
    { status: 200 }
  )
}
