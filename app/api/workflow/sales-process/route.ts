/**
 * Grimsby Sales Coach — Sales Process workflow API
 *
 * POST /api/workflow/sales-process
 *
 * Returns SalesProcessResponse. Persists to coaching_sessions with
 * workflow='sales_process'.
 */

import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { guardCoachOutput } from '@/lib/outputGuard'
import {
  ROLE_LABELS,
  SALES_STAGE_LABELS,
  SalesProcessRequest,
  SalesProcessResponse,
  SalesStage,
  UserRole,
} from '@/lib/types'
import {
  SALES_PROCESS_SYSTEM_PROMPT,
  SALES_PROCESS_JSON_INSTRUCTIONS,
  buildSalesProcessUserPrompt,
} from '@/lib/prompts/salesProcess'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'
import { composeSystemPrompt } from '@/lib/prompts/dealershipRules'
import { callCoachCompletion } from '@/lib/ai/coachCompletion'

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const VALID_STAGES = Object.keys(SALES_STAGE_LABELS) as SalesStage[]

const MAX_CONTEXT_LENGTH = 1200
// Vercel serverless function ceiling. The fallback helper (callCoachCompletion)
// runs its own per-attempt timeouts inside this window.
export const maxDuration = 60

// Stages that always touch commercial / finance / warranty / delivery elements
const FLAGGED_STAGES: SalesStage[] = [
  'trade_in',
  'finance_introduction',
  'negotiation',
  'closing',
  'delivery_handover',
]

function bad(error: string, status = 400) {
  return NextResponse.json({ error, code: 'BAD_REQUEST' }, { status })
}

function isSalesProcessResponseShape(v: unknown): v is SalesProcessResponse {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  const isStringArr = (a: unknown): a is string[] =>
    Array.isArray(a) && a.every((x) => typeof x === 'string')
  return (
    typeof o.stageObjective === 'string' &&
    isStringArr(o.stepByStep) &&
    o.stepByStep.length > 0 &&
    isStringArr(o.questionsToAsk) &&
    o.questionsToAsk.length > 0 &&
    isStringArr(o.whatToConfirm) &&
    o.whatToConfirm.length > 0 &&
    isStringArr(o.commonMistakes) &&
    o.commonMistakes.length > 0 &&
    typeof o.whatComesNext === 'string' &&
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

  const { role, stage, context } = body as Record<string, unknown>

  if (typeof role !== 'string' || !(VALID_ROLES as string[]).includes(role)) {
    return bad('Invalid or missing role.')
  }
  if (typeof stage !== 'string' || !(VALID_STAGES as string[]).includes(stage)) {
    return bad('Invalid or missing sales stage.')
  }
  const safeContext = typeof context === 'string' ? context.trim() : ''
  if (safeContext.length > MAX_CONTEXT_LENGTH) {
    return bad(`Context must be ${MAX_CONTEXT_LENGTH} characters or fewer.`)
  }

  if (safeContext) {
    const safety = checkForSensitiveData(safeContext)
    if (safety.hasIssue) {
      return NextResponse.json(
        { error: safety.message, code: 'SENSITIVE_DATA' },
        { status: 400 }
      )
    }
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

  const spRequest: SalesProcessRequest = {
    role: role as UserRole,
    stage: stage as SalesStage,
    context: safeContext,
  }

  const supabase = await createServerSupabase()
  const systemPrompt = await composeSystemPrompt(
    supabase,
    SALES_PROCESS_SYSTEM_PROMPT,
    SALES_PROCESS_JSON_INSTRUCTIONS,
    `${stage} ${safeContext}`
  )
  const userPrompt = buildSalesProcessUserPrompt(spRequest)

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
  } catch {
    return NextResponse.json(
      { error: 'The coach response was malformed. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  if (!isSalesProcessResponseShape(parsed)) {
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
        FLAGGED_STAGES.includes(spRequest.stage) ||
        checked.managerApprovalWarning.trim().length > 0
      const { data: insertResult, error: insertError } = await supabase
        .from('coaching_sessions')
        .insert({
          user_id: user.id,
          workflow: 'sales_process',
          inputs: spRequest,
          response: checked,
          flagged_for_manager: flagged,
          triggers: flagged ? ['policy'] : [],
        })
        .select('id')
        .single()
      if (insertError) {
        console.error('[api/workflow/sales-process] persistence failed', insertError)
      } else {
        sessionId = insertResult?.id ?? null
      }
    }
  } catch (err) {
    console.error('[api/workflow/sales-process] persistence threw', err)
  }

  return NextResponse.json<SalesProcessResponse & { sessionId?: string | null }>(
    { ...checked, sessionId },
    { status: 200 }
  )
}
