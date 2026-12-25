/**
 * Grimsby Sales Coach — Complaint workflow API
 *
 * POST /api/workflow/complaint
 *
 * Returns ComplaintResponse. Persists to coaching_sessions with
 * workflow='complaint'. Complaints are ALWAYS flagged for manager.
 */

import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { guardCoachOutput } from '@/lib/outputGuard'
import {
  COMPLAINT_OUTCOME_LABELS,
  COMPLAINT_STATUS_LABELS,
  COMPLAINT_TYPE_LABELS,
  COMPLAINT_URGENCY_LABELS,
  ComplaintDesiredOutcome,
  ComplaintRequest,
  ComplaintResponse,
  ComplaintStatus,
  ComplaintType,
  ComplaintUrgency,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import {
  COMPLAINT_SYSTEM_PROMPT,
  COMPLAINT_JSON_INSTRUCTIONS,
  buildComplaintUserPrompt,
} from '@/lib/prompts/complaint'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'
import { composeSystemPrompt } from '@/lib/prompts/dealershipRules'
import { callCoachCompletion } from '@/lib/ai/coachCompletion'

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const VALID_TYPES = Object.keys(COMPLAINT_TYPE_LABELS) as ComplaintType[]
const VALID_STATUSES = Object.keys(COMPLAINT_STATUS_LABELS) as ComplaintStatus[]
const VALID_OUTCOMES = Object.keys(COMPLAINT_OUTCOME_LABELS) as ComplaintDesiredOutcome[]
const VALID_URGENCIES = Object.keys(COMPLAINT_URGENCY_LABELS) as ComplaintUrgency[]

const MIN_NOTES_LENGTH = 10
const MAX_NOTES_LENGTH = 1500
// Vercel serverless function ceiling. The fallback helper (callCoachCompletion)
// runs its own per-attempt timeouts inside this window.
export const maxDuration = 60

function bad(error: string, status = 400) {
  return NextResponse.json({ error, code: 'BAD_REQUEST' }, { status })
}

function isComplaintResponseShape(v: unknown): v is ComplaintResponse {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  const isStringArr = (a: unknown): a is string[] =>
    Array.isArray(a) && a.every((x) => typeof x === 'string')
  return (
    typeof o.situationRead === 'string' &&
    typeof o.calmResponse === 'string' &&
    typeof o.apologyWithoutAdmission === 'string' &&
    isStringArr(o.questionsToAsk) &&
    o.questionsToAsk.length > 0 &&
    isStringArr(o.whatNotToSay) &&
    o.whatNotToSay.length > 0 &&
    isStringArr(o.escalationSteps) &&
    o.escalationSteps.length > 0 &&
    typeof o.followUpTask === 'string' &&
    typeof o.managerApprovalWarning === 'string' &&
    o.managerApprovalWarning.trim().length > 0  // MANDATORY for complaints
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

  const { role, complaintType, status, desiredOutcome, urgency, notes } =
    body as Record<string, unknown>

  if (typeof role !== 'string' || !(VALID_ROLES as string[]).includes(role)) {
    return bad('Invalid or missing role.')
  }
  if (typeof complaintType !== 'string' || !(VALID_TYPES as string[]).includes(complaintType)) {
    return bad('Invalid or missing complaint type.')
  }
  if (typeof status !== 'string' || !(VALID_STATUSES as string[]).includes(status)) {
    return bad('Invalid or missing complaint status.')
  }
  if (typeof desiredOutcome !== 'string' || !(VALID_OUTCOMES as string[]).includes(desiredOutcome)) {
    return bad('Invalid or missing desired outcome.')
  }
  if (typeof urgency !== 'string' || !(VALID_URGENCIES as string[]).includes(urgency)) {
    return bad('Invalid or missing urgency.')
  }
  if (typeof notes !== 'string') return bad('Notes must be a string.')
  const trimmedNotes = notes.trim()
  if (trimmedNotes.length < MIN_NOTES_LENGTH) {
    return bad(`Tell the coach what happened (at least ${MIN_NOTES_LENGTH} characters).`)
  }
  if (trimmedNotes.length > MAX_NOTES_LENGTH) {
    return bad(`Notes must be ${MAX_NOTES_LENGTH} characters or fewer.`)
  }

  const safety = checkForSensitiveData(trimmedNotes)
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

  const complaintRequest: ComplaintRequest = {
    role: role as UserRole,
    complaintType: complaintType as ComplaintType,
    status: status as ComplaintStatus,
    desiredOutcome: desiredOutcome as ComplaintDesiredOutcome,
    urgency: urgency as ComplaintUrgency,
    notes: trimmedNotes,
  }

  const supabase = await createServerSupabase()
  const systemPrompt = await composeSystemPrompt(
    supabase,
    COMPLAINT_SYSTEM_PROMPT,
    COMPLAINT_JSON_INSTRUCTIONS,
    `${complaintType} ${trimmedNotes}`
  )
  const userPrompt = buildComplaintUserPrompt(complaintRequest)

  const completion = await callCoachCompletion({
    system: systemPrompt,
    user: userPrompt,
    temperature: 0.35,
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
  } catch (err) {
    console.error('[api/workflow/complaint] content was not valid JSON', err)
    return NextResponse.json(
      { error: 'The coach response was malformed. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  if (!isComplaintResponseShape(parsed)) {
    return NextResponse.json(
      { error: 'The coach response was incomplete. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  // Hard safety check on what the AI wrote (FCA via ITC Compliance, Consumer Duty,
  // DMCC Act 2024). Removes any finance figure, cover confirmation, delivery promise,
  // money figure, discount, legal commitment or pressure line before staff see it.
  const checked = guardCoachOutput(parsed).response

  // Complaints are ALWAYS flagged for manager — mandatory routing.
  let sessionId: string | null = null
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user) {
      const { data: insertResult, error: insertError } = await supabase
        .from('coaching_sessions')
        .insert({
          user_id: user.id,
          workflow: 'complaint',
          inputs: complaintRequest,
          response: checked,
          flagged_for_manager: true,
          triggers: ['complaint'],
        })
        .select('id')
        .single()
      if (insertError) {
        console.error('[api/workflow/complaint] persistence failed', insertError)
      } else {
        sessionId = insertResult?.id ?? null
      }
    }
  } catch (err) {
    console.error('[api/workflow/complaint] persistence threw', err)
  }

  return NextResponse.json<ComplaintResponse & { sessionId?: string | null }>(
    { ...checked, sessionId },
    { status: 200 }
  )
}
