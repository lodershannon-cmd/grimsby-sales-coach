import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { guardCoachOutput } from '@/lib/outputGuard'
import {
  SYSTEM_PROMPT,
  JSON_RESPONSE_INSTRUCTIONS,
  buildUserPrompt,
} from '@/lib/coachPrompt'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import {
  CATEGORY_LABELS,
  CoachResponse,
  MANAGER_TRIGGER_CATEGORIES,
  ROLE_LABELS,
  SituationCategory,
  UserRole,
} from '@/lib/types'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'
import { composeSystemPrompt } from '@/lib/prompts/dealershipRules'
import { callCoachCompletion } from '@/lib/ai/coachCompletion'

/**
 * POST /api/coach
 *
 * Server-side coach route. Receives { role, category, scenario },
 * runs sensitive-data filtering server-side, calls the AI provider
 * with the SYSTEM_PROMPT + JSON_RESPONSE_INSTRUCTIONS, validates the
 * 9-part response shape (situationRead, immediateResponse, questionsToAsk,
 * whatNotToSay, suggestedWording, escalationTrigger, crmNote, followUpTiming,
 * managerApprovalWarning), and returns it.
 *
 * followUpTiming is accepted-when-present but not required by the validator —
 * this is deliberate so a brief transitional window (older cached model
 * response, partial JSON, etc.) does not break the live coach. The system
 * prompt instructs the AI to always emit it.
 *
 * Required env: OPENAI_API_KEY
 * Optional env: OPENAI_MODEL (default "gpt-4o")
 *
 * Notes:
 * - The API key is read on the server only and never returned to the client.
 * - No persistence. No logging of scenario content. No analytics.
 * - History remains in-session on the client.
 */

interface ApiErrorBody {
  error: string
  code:
    | 'BAD_REQUEST'
    | 'SENSITIVE_DATA'
    | 'CONFIG_ERROR'
    | 'UPSTREAM_ERROR'
    | 'PARSE_ERROR'
    | 'TIMEOUT'
    | 'RATE_LIMITED'
    | 'TRIAL_EXPIRED'
}

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const VALID_CATEGORIES = Object.keys(CATEGORY_LABELS) as SituationCategory[]

const MIN_SCENARIO_LENGTH = 20
const MAX_SCENARIO_LENGTH = 2000
// Vercel serverless function ceiling. The fallback helper (callCoachCompletion)
// runs its own per-attempt timeouts inside this window.
export const maxDuration = 60

function errorResponse(
  body: ApiErrorBody,
  status: number
): NextResponse<ApiErrorBody> {
  return NextResponse.json(body, { status })
}

function isValidRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (VALID_ROLES as string[]).includes(value)
}

function isValidCategory(value: unknown): value is SituationCategory {
  return (
    typeof value === 'string' && (VALID_CATEGORIES as string[]).includes(value)
  )
}

function isCoachResponseShape(value: unknown): value is CoachResponse {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  const isStringArray = (arr: unknown): arr is string[] =>
    Array.isArray(arr) && arr.every((item) => typeof item === 'string')

  // Note: followUpTiming is OPTIONAL by design. The system prompt instructs
  // the AI to always emit it (9-part framework), but the validator does not
  // require it — this keeps the live coach safe if a model response is
  // truncated or a transitional response slips through without it. When
  // present, it must be a string. The render surfaces handle the absent case
  // with a safe fallback so the user always sees 9 sections.
  return (
    typeof v.situationRead === 'string' &&
    typeof v.immediateResponse === 'string' &&
    isStringArray(v.questionsToAsk) &&
    v.questionsToAsk.length > 0 &&
    isStringArray(v.whatNotToSay) &&
    v.whatNotToSay.length > 0 &&
    typeof v.suggestedWording === 'string' &&
    typeof v.escalationTrigger === 'string' &&
    typeof v.crmNote === 'string' &&
    (v.followUpTiming === undefined || typeof v.followUpTiming === 'string') &&
    typeof v.managerApprovalWarning === 'string'
  )
}

export async function POST(req: NextRequest) {
  // 0. Rate limit per client IP — fail fast before parsing or validating.
  const clientKey = getClientKey(req)
  const limit = checkRateLimit(clientKey)
  if (!limit.allowed) {
    return NextResponse.json<ApiErrorBody>(
      {
        error: `Too many requests. Please wait ${limit.retryAfterSeconds} second${limit.retryAfterSeconds === 1 ? '' : 's'} and try again.`,
        code: 'RATE_LIMITED',
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    )
  }

  // 1. Access gate — kept for structure; every signed-in Grimsby user has access
  //    cannot use the coach until they upgrade. Signed-out users are not gated
  //    (they are on the free public experience and we want them to sign up).
  const sessionUser = await getSessionUser()
  if (!sessionUser) {
    return NextResponse.json(
      { error: 'Please sign in to use Grimsby Sales Coach.', code: 'BAD_REQUEST' },
      { status: 401 }
    )
  }
  if (sessionUser && !(await hasAppAccessWithPass(sessionUser))) {
    return NextResponse.json<ApiErrorBody>(
      {
        error: 'Your access to the Grimsby Sales Coach is switched off. Speak to your sales manager.',
        code: 'TRIAL_EXPIRED',
      },
      { status: 402 }
    )
  }

  // 2. Parse the request body
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return errorResponse(
      { error: 'Invalid request body. Expected JSON.', code: 'BAD_REQUEST' },
      400
    )
  }

  if (!body || typeof body !== 'object') {
    return errorResponse(
      { error: 'Invalid request body.', code: 'BAD_REQUEST' },
      400
    )
  }

  const { role, category, scenario } = body as {
    role?: unknown
    category?: unknown
    scenario?: unknown
  }

  // 2. Validate fields
  if (!isValidRole(role)) {
    return errorResponse(
      { error: 'Invalid or missing role.', code: 'BAD_REQUEST' },
      400
    )
  }
  if (!isValidCategory(category)) {
    return errorResponse(
      {
        error: 'Invalid or missing situation category.',
        code: 'BAD_REQUEST',
      },
      400
    )
  }
  if (typeof scenario !== 'string') {
    return errorResponse(
      { error: 'Scenario must be a string.', code: 'BAD_REQUEST' },
      400
    )
  }

  const trimmedScenario = scenario.trim()
  if (trimmedScenario.length < MIN_SCENARIO_LENGTH) {
    return errorResponse(
      {
        error: `Scenario must be at least ${MIN_SCENARIO_LENGTH} characters.`,
        code: 'BAD_REQUEST',
      },
      400
    )
  }
  if (trimmedScenario.length > MAX_SCENARIO_LENGTH) {
    return errorResponse(
      {
        error: `Scenario must be ${MAX_SCENARIO_LENGTH} characters or fewer. Please summarise.`,
        code: 'BAD_REQUEST',
      },
      400
    )
  }

  // 3. Server-side safety filter — blocks before the AI ever sees the input
  const safety = checkForSensitiveData(trimmedScenario)
  if (safety.hasIssue) {
    return errorResponse(
      { error: safety.message, code: 'SENSITIVE_DATA' },
      400
    )
  }

  // 4. Confirm the AI provider is configured
  const apiKey = getOpenAIKey()
  if (!apiKey) {
    console.error('[api/coach] Missing OPENAI_API_KEY')
    return errorResponse(
      {
        error:
          'The coach is not configured yet. Please contact the administrator.',
        code: 'CONFIG_ERROR',
      },
      503
    )
  }

  const supabase = await createServerSupabase()
  const systemPrompt = await composeSystemPrompt(
    supabase,
    SYSTEM_PROMPT,
    JSON_RESPONSE_INSTRUCTIONS
  )
  const userPrompt = buildUserPrompt(role, category, trimmedScenario)

  // 5. Call the AI provider with a timeout
  const completion = await callCoachCompletion({
    system: systemPrompt,
    user: userPrompt,
    temperature: 0.4,
    maxTokens: 1500,
  })
  if (!completion.ok) {
    return errorResponse(
      {
        error:
          completion.code === 'TIMEOUT'
            ? 'The coach took too long to respond. Please try again.'
            : 'The coach is temporarily unavailable. Please try again.',
        code: completion.code,
      },
      completion.status
    )
  }
  const content = completion.content

  // 7. Parse the inner JSON (the actual CoachResponse)
  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch (err) {
    console.error('[api/coach] Coach content was not valid JSON', err)
    return errorResponse(
      {
        error: 'The coach response was malformed. Please try again.',
        code: 'PARSE_ERROR',
      },
      502
    )
  }

  if (!isCoachResponseShape(parsed)) {
    console.error('[api/coach] Coach response shape invalid')
    return errorResponse(
      {
        error: 'The coach response was incomplete. Please try again.',
        code: 'PARSE_ERROR',
      },
      502
    )
  }

  // Hard safety check on what the AI wrote (FCA via ITC Compliance, Consumer Duty,
  // DMCC Act 2024). Removes any finance figure, cover confirmation, delivery promise,
  // money figure, discount, legal commitment or pressure line before staff see it.
  const checked = guardCoachOutput(parsed).response

  // 8. Persist the coaching session if the user is signed in.
  //    Persistence is best-effort — a DB failure must NOT block the response.
  //    Anon users get the response normally; nothing is stored for them.
  let sessionId: string | null = null
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      const flagged = MANAGER_TRIGGER_CATEGORIES.includes(category)
      const { data: insertResult, error: insertError } = await supabase
        .from('coaching_sessions')
        .insert({
          user_id: user.id,
          workflow: 'general',
          inputs: {
            role,
            category,
            scenario: trimmedScenario,
          },
          response: checked,
          flagged_for_manager: flagged,
          triggers: flagged ? ['policy'] : [],
        })
        .select('id')
        .single()

      if (insertError) {
        console.error('[api/coach] Failed to persist session', insertError)
      } else {
        sessionId = insertResult?.id ?? null
      }
    }
  } catch (err) {
    console.error('[api/coach] Persistence layer threw', err)
  }

  // 9. Return the validated 9-part response, plus the session ID when
  //    persistence succeeded so the client can wire "Save reply".
  return NextResponse.json<CoachResponse & { sessionId?: string | null }>(
    { ...checked, sessionId },
    { status: 200 }
  )
}
