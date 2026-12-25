/**
 * Grimsby Sales Coach — Lost Lead Audit submission
 * POST /api/lead-save/[id]/audit
 *
 * Stores the 5-question categorised audit for a lost lead.
 * All answers are CATEGORISED TEXT (selected from a list) — never free-text
 * responses — to prevent PII entering the audit trail.
 *
 * The private_note field is free text but capped at 300 chars and scanned
 * for PII before storage.
 *
 * UK GDPR: No customer personal information is stored in any field.
 * The audit is for management analysis only — never shown to customers.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { triggerScoreRecalculation } from '@/lib/scoring'
import { z } from 'zod'

// ─────────────────────────────────────────────────────────────────────────────
// Question answer options — all categorised, never free-text customer data
// ─────────────────────────────────────────────────────────────────────────────

const Q1_MAIN_REASON_OPTIONS = [
  'price_too_high',
  'finance_declined',
  'finance_too_expensive',
  'chose_competitor_vehicle',
  'chose_competitor_dealer',
  'vehicle_not_available',
  'customer_changed_mind',
  'customer_not_ready_to_buy',
  'trade_in_value_dispute',
  'poor_customer_experience',
  'delivery_delay',
  'lost_contact_ghosted',
  'other',
] as const

const Q2_COULD_HAVE_SAVED_OPTIONS = [
  'yes_different_price',
  'yes_better_finance_options',
  'yes_faster_follow_up',
  'yes_different_vehicle_shown',
  'yes_involved_manager_earlier',
  'yes_better_communication',
  'possibly_with_more_time',
  'no_customer_decision_was_final',
  'unknown',
] as const

const Q3_ADVICE_USED_OPTIONS = [
  'yes_used_all_advice',
  'yes_used_some_advice',
  'no_situation_changed',
  'no_did_not_have_time',
  'no_felt_it_would_not_help',
  'not_applicable',
] as const

const Q4_MANAGER_INVOLVED_OPTIONS = [
  'yes_early_in_process',
  'yes_after_customer_pushback',
  'yes_at_last_moment',
  'no_should_have_earlier',
  'no_not_required',
  'no_could_not_reach_manager',
] as const

const Q5_FOLLOW_UP_PLANNED_OPTIONS = [
  'yes_in_1_to_3_months',
  'yes_in_3_to_6_months',
  'yes_if_situation_changes',
  'no_customer_not_interested',
  'no_customer_went_elsewhere_permanently',
  'unknown',
] as const

// ─────────────────────────────────────────────────────────────────────────────
// Validation schema
// ─────────────────────────────────────────────────────────────────────────────

const LostLeadAuditSchema = z.object({
  q1MainReason: z.enum(Q1_MAIN_REASON_OPTIONS),
  q2CouldHaveSaved: z.enum(Q2_COULD_HAVE_SAVED_OPTIONS),
  q3AdviceUsed: z.enum(Q3_ADVICE_USED_OPTIONS),
  q4ManagerInvolved: z.enum(Q4_MANAGER_INVOLVED_OPTIONS),
  q5FollowUpPlanned: z.enum(Q5_FOLLOW_UP_PLANNED_OPTIONS),
  // Optional private note — scanned for PII, max 300 chars
  privateNote: z.string().max(300).optional().nullable(),
})

// ─────────────────────────────────────────────────────────────────────────────
// POST — submit lost lead audit
// ─────────────────────────────────────────────────────────────────────────────

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  const recordId = params.id
  if (!recordId) {
    return NextResponse.json({ error: 'Record ID required' }, { status: 400 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = LostLeadAuditSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 422 }
    )
  }

  const input = parsed.data

  // ── UK GDPR check on private note ──────────────────────────────────────────
  if (input.privateNote) {
    const safetyResult = checkForSensitiveData(input.privateNote)
    if (safetyResult.hasIssue) {
      return NextResponse.json(
        {
          error: 'Private note contains personal information that cannot be stored.',
          guidance: 'Do not include customer names, phone numbers, National Insurance numbers, or registration plates in audit notes.',
          detail: safetyResult.message,
        },
        { status: 422 }
      )
    }
  }

  // ── Verify the lead save record belongs to this user AND is 'lost' ────────
  const { data: record, error: fetchError } = await supabase
    .from('lead_save_records')
    .select('id, user_id, dealership_id, outcome')
    .eq('id', recordId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (fetchError) {
    console.error('[lead-save audit POST] fetch error:', fetchError)
    return NextResponse.json({ error: 'Failed to fetch record' }, { status: 500 })
  }

  if (!record) {
    return NextResponse.json({ error: 'Record not found' }, { status: 404 })
  }

  if (record.outcome !== 'lost') {
    return NextResponse.json(
      { error: 'Lost lead audit can only be submitted for records with outcome "lost".' },
      { status: 422 }
    )
  }

  // ── Check if an audit already exists for this record ─────────────────────
  const { data: existing } = await supabase
    .from('lost_lead_audits')
    .select('id')
    .eq('lead_save_record_id', recordId)
    .maybeSingle()

  if (existing) {
    return NextResponse.json(
      { error: 'An audit has already been submitted for this record.' },
      { status: 409 }
    )
  }

  // ── Insert the audit ──────────────────────────────────────────────────────
  const { data: audit, error: insertError } = await supabase
    .from('lost_lead_audits')
    .insert({
      lead_save_record_id: recordId,
      user_id: user.id,
      dealership_id: record.dealership_id,
      q1_main_reason: input.q1MainReason,
      q2_could_have_saved: input.q2CouldHaveSaved,
      q3_advice_used: input.q3AdviceUsed,
      q4_manager_involved: input.q4ManagerInvolved,
      q5_follow_up_planned: input.q5FollowUpPlanned,
      private_note: input.privateNote ?? null,
    })
    .select()
    .single()

  if (insertError) {
    console.error('[lead-save audit POST] insert error:', insertError)
    return NextResponse.json({ error: 'Failed to submit audit' }, { status: 500 })
  }

  // ── Trigger score recalculation (non-blocking) ────────────────────────────
  triggerScoreRecalculation(user.id, record.dealership_id).catch((err) =>
    console.error('[lead-save audit POST] score recalc error:', err)
  )

  return NextResponse.json({ audit }, { status: 201 })
}

// ─────────────────────────────────────────────────────────────────────────────
// GET — fetch existing audit for a record (for display in the UI)
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  const recordId = params.id

  // Verify the lead save record belongs to this user
  const { data: record } = await supabase
    .from('lead_save_records')
    .select('id')
    .eq('id', recordId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!record) {
    return NextResponse.json({ error: 'Record not found' }, { status: 404 })
  }

  const { data: audit, error } = await supabase
    .from('lost_lead_audits')
    .select('*')
    .eq('lead_save_record_id', recordId)
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch audit' }, { status: 500 })
  }

  return NextResponse.json({ audit: audit ?? null })
}
