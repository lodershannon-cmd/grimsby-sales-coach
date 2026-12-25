/**
 * Grimsby Sales Coach — Lead Save Record API
 * GET  /api/lead-save  — list current user's lead save records
 * POST /api/lead-save  — create a new lead save record
 *
 * UK GDPR rules:
 *   - internal_ref stores CRM lead ID / enquiry number / stock number only
 *   - NEVER stores customer name, registration plate, VIN, National Insurance number, phone
 *   - vehicle_interest stores anonymised category only (e.g. "SUV under £30k")
 *   - notes field is limited and stripped of detected PII server-side
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { triggerScoreRecalculation } from '@/lib/scoring'
import { z } from 'zod'

// ─────────────────────────────────────────────────────────────────────────────
// Validation schema
// ─────────────────────────────────────────────────────────────────────────────

const VALID_OUTCOMES = [
  'won',
  'lost',
  'still_active',
  'ghosted',
  'follow_up_scheduled',
  'referred_to_manager',
] as const

const CreateLeadSaveSchema = z.object({
  // sessionId is optional — links to a coaching_sessions row if this record
  // follows a coaching session. Can be null for manually-entered records.
  sessionId: z.string().uuid().optional().nullable(),

  // CRM lead ID / enquiry number / stock number — never customer name or reg
  internalRef: z
    .string()
    .min(1, 'Internal reference required')
    .max(100)
    .refine(
      (val) => {
        // Block obvious registration plate patterns as internal refs
        const regPattern = /^[A-Z]{2}\s?\d{2,3}\s?[A-Z]{2,3}\s?[A-Z]{2}$/i
        return !regPattern.test(val.trim())
      },
      { message: 'Use CRM lead ID or enquiry number — not a registration plate' }
    ),

  // Anonymised vehicle interest — no personal data, no registration, no VIN
  vehicleInterest: z.string().max(100).optional().nullable(),

  // Situation category — from existing 17-value enum in lib/types.ts
  situationCategory: z.string().max(60).optional().nullable(),

  // Initial outcome at time of record creation
  outcome: z.enum(VALID_OUTCOMES).default('still_active'),

  // Next follow-up action date (ISO 8601 date string)
  nextActionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),

  // Short free-text note — PII-scanned before storage
  notes: z.string().max(500).optional().nullable(),

  // Did the sales executive use the AI-generated advice?
  adviceUsed: z.boolean().optional().nullable(),

  // Was this escalated to a manager?
  escalatedToManager: z.boolean().optional().nullable(),
})

// ─────────────────────────────────────────────────────────────────────────────
// GET — list current user's lead save records
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const limit = Math.min(Number(searchParams.get('limit') ?? '50'), 100)
  const offset = Number(searchParams.get('offset') ?? '0')
  const outcomeFilter = searchParams.get('outcome')

  let query = supabase
    .from('lead_save_records')
    .select('*', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (outcomeFilter && VALID_OUTCOMES.includes(outcomeFilter as any)) {
    query = query.eq('outcome', outcomeFilter)
  }

  const { data, error, count } = await query

  if (error) {
    console.error('[lead-save GET] error:', error)
    return NextResponse.json({ error: 'Failed to fetch records' }, { status: 500 })
  }

  return NextResponse.json({
    records: data ?? [],
    total: count ?? 0,
    limit,
    offset,
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// POST — create a new lead save record
// ─────────────────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  // Parse and validate body
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = CreateLeadSaveSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 422 }
    )
  }

  const input = parsed.data

  // ── UK GDPR check on the notes field ──────────────────────────────────────
  if (input.notes) {
    const safetyResult = checkForSensitiveData(input.notes)
    if (safetyResult.hasIssue) {
      return NextResponse.json(
        {
          error: 'Notes contain personal information that cannot be stored.',
          guidance: 'Use CRM lead ID or anonymised references only. Do not include customer names, phone numbers, National Insurance numbers, or vehicle registration plates.',
          detail: safetyResult.message,
        },
        { status: 422 }
      )
    }
  }

  // ── UK GDPR check on vehicleInterest ───────────────────────────────────────
  if (input.vehicleInterest) {
    const safetyResult = checkForSensitiveData(input.vehicleInterest)
    if (safetyResult.hasIssue) {
      return NextResponse.json(
        {
          error: 'Vehicle interest field contains personal information.',
          guidance: 'Use anonymised descriptions only, e.g. "SUV under £30k" — never a registration plate or VIN.',
          detail: safetyResult.message,
        },
        { status: 422 }
      )
    }
  }

  // ── Get user's dealership_id from profile ────────────────────────────────
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('dealership_id')
    .eq('id', user.id)
    .single()

  if (profileError || !profile?.dealership_id) {
    return NextResponse.json(
      { error: 'No dealership linked to your account. Contact your manager.' },
      { status: 403 }
    )
  }

  const dealershipId = profile.dealership_id

  // ── Verify session belongs to this user if sessionId provided ────────────
  if (input.sessionId) {
    const { data: session } = await supabase
      .from('coaching_sessions')
      .select('id')
      .eq('id', input.sessionId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (!session) {
      return NextResponse.json(
        { error: 'Coaching session not found or does not belong to you.' },
        { status: 404 }
      )
    }
  }

  // ── Insert lead save record ───────────────────────────────────────────────
  const { data: record, error: insertError } = await supabase
    .from('lead_save_records')
    .insert({
      user_id: user.id,
      dealership_id: dealershipId,
      session_id: input.sessionId ?? null,
      internal_ref: input.internalRef,
      vehicle_interest: input.vehicleInterest ?? null,
      situation_category: input.situationCategory ?? null,
      outcome: input.outcome,
      next_action_date: input.nextActionDate ?? null,
      notes: input.notes ?? null,
      advice_used: input.adviceUsed ?? null,
      escalated_to_manager: input.escalatedToManager ?? false,
    })
    .select()
    .single()

  if (insertError) {
    console.error('[lead-save POST] insert error:', insertError)
    return NextResponse.json({ error: 'Failed to create record' }, { status: 500 })
  }

  // ── Trigger async score recalculation (best-effort, non-blocking) ─────────
  triggerScoreRecalculation(user.id, dealershipId).catch((err) =>
    console.error('[lead-save POST] score recalc error:', err)
  )

  return NextResponse.json({ record }, { status: 201 })
}
