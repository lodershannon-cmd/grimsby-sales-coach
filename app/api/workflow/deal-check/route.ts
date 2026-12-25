/**
 * Grimsby Sales Coach — Deal Check workflow API
 *
 * POST /api/workflow/deal-check
 *
 * Lost-deal process post-mortem. Receives the sales exec's self-check answers
 * (yes/no/partly per road-to-the-sale step) plus optional anonymised notes,
 * returns a DealCheckResponse, and persists:
 *   - a coaching_sessions row (workflow='deal_check') for dashboard parity
 *   - a deal_check_diagnostics row (structured answers + diagnosis) linked
 *     to the lost lead's lead_save_record_id
 *
 * The open-text notes are PII-scanned and used transiently — never stored.
 * Persistence is best-effort and never blocks the response.
 *
 * Required env: OPENAI_API_KEY · Optional: OPENAI_MODEL (default "gpt-4o")
 */

import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { guardCoachOutput } from '@/lib/outputGuard'
import {
  ROLE_LABELS,
  HABIT_AREA_LABELS,
  DEAL_CHECK_STEP_LABELS,
  DealCheckAnswer,
  DealCheckManagerInvolved,
  DealCheckPriceGap,
  DealCheckRequest,
  DealCheckResponse,
  DealCheckStep,
  UserRole,
} from '@/lib/types'
import {
  DEAL_CHECK_SYSTEM_PROMPT,
  DEAL_CHECK_JSON_INSTRUCTIONS,
  buildDealCheckUserPrompt,
} from '@/lib/prompts/dealCheck'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'
import { composeSystemPrompt } from '@/lib/prompts/dealershipRules'
import { callCoachCompletion } from '@/lib/ai/coachCompletion'

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const STEP_KEYS = Object.keys(DEAL_CHECK_STEP_LABELS) as DealCheckStep[]
const VALID_HABIT_AREAS = Object.keys(HABIT_AREA_LABELS)
const VALID_ANSWERS: DealCheckAnswer[] = ['yes', 'no', 'partly']

const MAX_NOTE_LENGTH = 600
// Vercel serverless function ceiling. The fallback helper (callCoachCompletion)
// runs its own per-attempt timeouts inside this window.
export const maxDuration = 60

// Map a DealCheckStep key to its deal_check_diagnostics column.
const STEP_COLUMN: Record<DealCheckStep, string> = {
  meet_greet: 'step_meet_greet',
  needs_analysis: 'step_needs_analysis',
  decision_maker: 'step_decision_maker',
  walk_around: 'step_walk_around',
  test_drive: 'step_test_drive',
  proposal: 'step_proposal',
  objection: 'step_objection',
  closing: 'step_closing',
  next_step: 'step_next_step',
}

function bad(error: string, status = 400) {
  return NextResponse.json({ error, code: 'BAD_REQUEST' }, { status })
}

const VALID_OUTCOMES = ['process_leak', 'price_gap_no_manager', 'clean_lost_on_price']

function isDealCheckResponseShape(v: unknown): v is DealCheckResponse {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  const isStringArr = (a: unknown): a is string[] =>
    Array.isArray(a) && a.every((x) => typeof x === 'string')

  // Common fields required for every outcome.
  if (
    typeof o.outcome !== 'string' ||
    !VALID_OUTCOMES.includes(o.outcome) ||
    typeof o.whatProbablyHappened !== 'string' ||
    !isStringArr(o.biggestLeaks) ||
    typeof o.saveThisDeal !== 'string' ||
    typeof o.nextStep !== 'string' ||
    typeof o.managerApprovalWarning !== 'string'
  ) {
    return false
  }

  // A real process leak: must name a road step + a skill to build.
  if (o.outcome === 'process_leak') {
    const skill = o.buildThisSkill as Record<string, unknown> | undefined
    return (
      o.biggestLeaks.length > 0 &&
      typeof o.primaryLeak === 'string' &&
      (STEP_KEYS as string[]).includes(o.primaryLeak) &&
      !!skill &&
      typeof skill.habitArea === 'string' &&
      VALID_HABIT_AREAS.includes(skill.habitArea as string) &&
      typeof skill.why === 'string'
    )
  }

  // price_gap_no_manager | clean_lost_on_price — clean road, no road-step leak,
  // no skill. Accept null or omitted for primaryLeak / buildThisSkill.
  return (
    (o.primaryLeak === null || o.primaryLeak === undefined) &&
    (o.buildThisSkill === null || o.buildThisSkill === undefined)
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

  const {
    role: rawRole,
    leadSaveRecordId,
    answers: rawAnswers,
    priceGap: rawPriceGap,
    managerInvolved: rawManagerInvolved,
    factFindNotes,
    speedsNotes,
  } = body as Record<string, unknown>

  // Role — default to beginner (Deal Check v1 is tuned for the green sales exec).
  const role: UserRole = (VALID_ROLES as string[]).includes(rawRole as string)
    ? (rawRole as UserRole)
    : 'beginner_sales_executive'

  // Answers — object of step -> yes/no/partly. Keep only valid keys/values.
  if (!rawAnswers || typeof rawAnswers !== 'object') {
    return bad('Missing self-check answers.')
  }
  const answers: Partial<Record<DealCheckStep, DealCheckAnswer>> = {}
  for (const [key, value] of Object.entries(rawAnswers as Record<string, unknown>)) {
    if (
      (STEP_KEYS as string[]).includes(key) &&
      (VALID_ANSWERS as string[]).includes(value as string)
    ) {
      answers[key as DealCheckStep] = value as DealCheckAnswer
    }
  }
  if (Object.keys(answers).length === 0) {
    return bad('Please answer at least one step of the self-check.')
  }

  // Optional anonymised notes — length-capped + PII-scanned, never stored.
  const factFind = typeof factFindNotes === 'string' ? factFindNotes.trim() : ''
  const speeds = typeof speedsNotes === 'string' ? speedsNotes.trim() : ''
  if (factFind.length > MAX_NOTE_LENGTH || speeds.length > MAX_NOTE_LENGTH) {
    return bad(`Notes must be ${MAX_NOTE_LENGTH} characters or fewer.`)
  }
  for (const note of [factFind, speeds]) {
    if (note) {
      const safety = checkForSensitiveData(note)
      if (safety.hasIssue) {
        return NextResponse.json(
          { error: safety.message, code: 'SENSITIVE_DATA' },
          { status: 400 }
        )
      }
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

  // Price-gap dimension — lets the Deal Check tell "you skipped a step" apart
  // from "you did the road right, it was a price call above your authority".
  const priceGap: DealCheckPriceGap | undefined =
    rawPriceGap === 'yes' || rawPriceGap === 'no' ? rawPriceGap : undefined
  const managerInvolved: DealCheckManagerInvolved | undefined =
    rawManagerInvolved === 'yes' ||
    rawManagerInvolved === 'partly' ||
    rawManagerInvolved === 'no'
      ? rawManagerInvolved
      : undefined

  const dcRequest: DealCheckRequest = {
    role,
    leadSaveRecordId:
      typeof leadSaveRecordId === 'string' ? leadSaveRecordId : undefined,
    answers,
    priceGap,
    managerInvolved,
    factFindNotes: factFind,
    speedsNotes: speeds,
  }

  const supabase = await createServerSupabase()
  const systemPrompt = await composeSystemPrompt(
    supabase,
    DEAL_CHECK_SYSTEM_PROMPT,
    DEAL_CHECK_JSON_INSTRUCTIONS,
    'lost deal post-mortem closing objections walk-around test drive'
  )
  const userPrompt = buildDealCheckUserPrompt(dcRequest)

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
  } catch {
    return NextResponse.json(
      { error: 'The coach response was malformed. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  if (!isDealCheckResponseShape(parsed)) {
    return NextResponse.json(
      { error: 'The coach response was incomplete. Please try again.', code: 'PARSE_ERROR' },
      { status: 502 }
    )
  }

  // Hard safety check on what the AI wrote (FCA via ITC Compliance, Consumer Duty,
  // DMCC Act 2024). Removes any finance figure, cover confirmation, delivery promise,
  // money figure, discount, legal commitment or pressure line before staff see it.
  const checked = guardCoachOutput(parsed).response

  // Persist — best-effort, never blocks the response. Stores categorised
  // answers + diagnosis only. The free-text notes are NOT stored.
  let sessionId: string | null = null
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      const flagged = checked.managerApprovalWarning.trim().length > 0

      const { data: profile } = await supabase
        .from('profiles')
        .select('dealership_id')
        .eq('id', user.id)
        .single()
      const dealershipId = (profile?.dealership_id as string | null) ?? null

      // coaching_sessions — dashboard parity with the other workflows.
      const { data: insertResult, error: sessionError } = await supabase
        .from('coaching_sessions')
        .insert({
          user_id: user.id,
          workflow: 'deal_check',
          inputs: { role, answers, priceGap, managerInvolved },
          response: checked,
          flagged_for_manager: flagged,
          triggers: flagged ? ['policy'] : [],
        })
        .select('id')
        .single()
      if (sessionError) {
        console.error('[api/workflow/deal-check] session persistence failed', sessionError)
      } else {
        sessionId = insertResult?.id ?? null
      }

      // deal_check_diagnostics — structured, skill-level signal for the dashboard.
      const diagnosticRow: Record<string, unknown> = {
        lead_save_record_id: dcRequest.leadSaveRecordId ?? null,
        user_id: user.id,
        dealership_id: dealershipId,
        primary_leak: checked.primaryLeak ?? null,
        biggest_leaks: checked.biggestLeaks,
        what_probably_happened: checked.whatProbablyHappened,
        save_action: checked.saveThisDeal,
        build_skill_area: checked.buildThisSkill?.habitArea ?? null,
      }
      for (const step of STEP_KEYS) {
        diagnosticRow[STEP_COLUMN[step]] = answers[step] ?? null
      }
      const { error: diagError } = await supabase
        .from('deal_check_diagnostics')
        .insert(diagnosticRow)
      if (diagError) {
        console.error('[api/workflow/deal-check] diagnostic persistence failed', diagError)
      }
    }
  } catch (err) {
    console.error('[api/workflow/deal-check] persistence threw', err)
  }

  return NextResponse.json<DealCheckResponse & { sessionId?: string | null }>(
    { ...checked, sessionId },
    { status: 200 }
  )
}
