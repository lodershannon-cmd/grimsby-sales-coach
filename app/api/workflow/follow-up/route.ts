/**
 * Grimsby Sales Coach — Follow-up workflow API
 *
 * POST /api/workflow/follow-up
 *
 * Workflow-specific endpoint distinct from /api/coach. Takes structured
 * inputs and returns a 6-field FollowUpResponse (three message variants
 * + why + next step + manager-approval warning).
 *
 * Persists the session to coaching_sessions with workflow='follow_up' for
 * signed-in users. Anon users get the response without persistence.
 */

import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { guardCoachOutput } from '@/lib/outputGuard'
import {
  FOLLOW_UP_CHANNEL_LABELS,
  FOLLOW_UP_STAGE_LABELS,
  FOLLOW_UP_TONE_LABELS,
  FollowUpChannel,
  FollowUpRequest,
  FollowUpResponse,
  FollowUpStage,
  FollowUpTone,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import {
  FOLLOW_UP_SYSTEM_PROMPT,
  FOLLOW_UP_JSON_INSTRUCTIONS,
  buildFollowUpUserPrompt,
} from '@/lib/prompts/followUp'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'
import { composeSystemPrompt } from '@/lib/prompts/dealershipRules'
import { callCoachCompletion } from '@/lib/ai/coachCompletion'

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const VALID_STAGES = Object.keys(FOLLOW_UP_STAGE_LABELS) as FollowUpStage[]
const VALID_TONES = Object.keys(FOLLOW_UP_TONE_LABELS) as FollowUpTone[]
const VALID_CHANNELS = Object.keys(FOLLOW_UP_CHANNEL_LABELS) as FollowUpChannel[]

const MIN_NOTES_LENGTH = 10
const MAX_NOTES_LENGTH = 1200
const MAX_VEHICLE_LENGTH = 120
// Vercel serverless function ceiling. The fallback helper (callCoachCompletion)
// runs its own per-attempt timeouts inside this window.
export const maxDuration = 60

function bad(error: string, code = 'BAD_REQUEST', status = 400) {
  return NextResponse.json({ error, code }, { status })
}

function isFollowUpResponseShape(v: unknown): v is FollowUpResponse {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  return (
    typeof o.bestResponse === 'string' &&
    typeof o.warmerVariant === 'string' &&
    typeof o.shorterVariant === 'string' &&
    typeof o.whyItWorks === 'string' &&
    typeof o.nextStep === 'string' &&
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

  // Rate limit per IP (shared with /api/coach budget — same token bucket).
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

  if (!body || typeof body !== 'object') {
    return bad('Invalid request body.')
  }

  const { role, stage, tone, channel, vehicleInterest, notes } = body as {
    role?: unknown
    stage?: unknown
    tone?: unknown
    channel?: unknown
    vehicleInterest?: unknown
    notes?: unknown
  }

  if (typeof role !== 'string' || !(VALID_ROLES as string[]).includes(role)) {
    return bad('Invalid or missing role.')
  }
  if (typeof stage !== 'string' || !(VALID_STAGES as string[]).includes(stage)) {
    return bad('Invalid or missing follow-up stage.')
  }
  if (typeof tone !== 'string' || !(VALID_TONES as string[]).includes(tone)) {
    return bad('Invalid or missing tone.')
  }
  if (typeof channel !== 'string' || !(VALID_CHANNELS as string[]).includes(channel)) {
    return bad('Invalid or missing channel.')
  }
  if (typeof vehicleInterest !== 'string' || vehicleInterest.trim().length === 0) {
    return bad('Vehicle interest is required.')
  }
  if (vehicleInterest.length > MAX_VEHICLE_LENGTH) {
    return bad(`Vehicle interest must be ${MAX_VEHICLE_LENGTH} characters or fewer.`)
  }
  if (typeof notes !== 'string') {
    return bad('Notes must be a string.')
  }
  const trimmedNotes = notes.trim()
  if (trimmedNotes.length < MIN_NOTES_LENGTH) {
    return bad(`Add a few words of context (at least ${MIN_NOTES_LENGTH} characters).`)
  }
  if (trimmedNotes.length > MAX_NOTES_LENGTH) {
    return bad(`Notes must be ${MAX_NOTES_LENGTH} characters or fewer.`)
  }

  // Run safety filter on both vehicleInterest and notes
  const combinedForSafety = `${vehicleInterest} ${trimmedNotes}`
  const safety = checkForSensitiveData(combinedForSafety)
  if (safety.hasIssue) {
    return NextResponse.json(
      { error: safety.message, code: 'SENSITIVE_DATA' },
      { status: 400 }
    )
  }

  const apiKey = getOpenAIKey()
  if (!apiKey) {
    console.error('[api/workflow/follow-up] Missing OPENAI_API_KEY')
    return NextResponse.json(
      {
        error: 'The coach is not configured yet. Please contact the administrator.',
        code: 'CONFIG_ERROR',
      },
      { status: 503 }
    )
  }

  const followUpRequest: FollowUpRequest = {
    role: role as UserRole,
    stage: stage as FollowUpStage,
    tone: tone as FollowUpTone,
    channel: channel as FollowUpChannel,
    vehicleInterest: vehicleInterest.trim().slice(0, MAX_VEHICLE_LENGTH),
    notes: trimmedNotes,
  }

  const supabase = await createServerSupabase()
  const systemPrompt = await composeSystemPrompt(
    supabase,
    FOLLOW_UP_SYSTEM_PROMPT,
    FOLLOW_UP_JSON_INSTRUCTIONS,
    combinedForSafety
  )
  const userPrompt = buildFollowUpUserPrompt(followUpRequest)

  const completion = await callCoachCompletion({
    system: systemPrompt,
    user: userPrompt,
    temperature: 0.4,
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
  } catch (err) {
    console.error('[api/workflow/follow-up] content was not valid JSON', err)
    return NextResponse.json(
      { error: 'The coach response was malformed. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  if (!isFollowUpResponseShape(parsed)) {
    return NextResponse.json(
      { error: 'The coach response was incomplete. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  // Hard safety check on what the AI wrote (FCA via ITC Compliance, Consumer Duty,
  // DMCC Act 2024). Removes any finance figure, cover confirmation, delivery promise,
  // money figure, discount, legal commitment or pressure line before staff see it.
  const checked = guardCoachOutput(parsed).response

  // Persist for signed-in users — best-effort, don't block the response.
  // Reuses the supabase client created above for the rules lookup.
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
          workflow: 'follow_up',
          inputs: followUpRequest,
          response: checked,
          flagged_for_manager: flagged,
          triggers: flagged ? ['policy'] : [],
        })
        .select('id')
        .single()
      if (insertError) {
        console.error('[api/workflow/follow-up] persistence failed', insertError)
      } else {
        sessionId = insertResult?.id ?? null
      }
    }
  } catch (err) {
    console.error('[api/workflow/follow-up] persistence layer threw', err)
  }

  return NextResponse.json<FollowUpResponse & { sessionId?: string | null }>(
    { ...checked, sessionId },
    { status: 200 }
  )
}
