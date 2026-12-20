/**
 * Grimsby Sales Coach — Lead Save Record: Outcome Update
 * PATCH /api/lead-save/[id]/outcome
 *
 * Updates the outcome of an existing lead save record.
 * Called from the OutcomeCapture component — must complete in under 30 seconds
 * (typically under 2 seconds — single DB update, no AI call).
 *
 * If outcome = 'lost', the client should redirect to the LostLeadAudit flow.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { triggerScoreRecalculation } from '@/lib/scoring'
import { z } from 'zod'

const OutcomeUpdateSchema = z.object({
  outcome: z.enum([
    'won',
    'lost',
    'still_active',
    'ghosted',
    'follow_up_scheduled',
    'referred_to_manager',
  ]),
  nextActionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  adviceUsed: z.boolean().optional().nullable(),
  escalatedToManager: z.boolean().optional().nullable(),
})

export async function PATCH(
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

  const parsed = OutcomeUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 422 }
    )
  }

  const input = parsed.data

  // Verify the record belongs to this user (RLS enforces this too, but
  // explicit check gives a clear 404 rather than a silent empty result)
  const { data: existing, error: fetchError } = await supabase
    .from('lead_save_records')
    .select('id, user_id, dealership_id, outcome')
    .eq('id', recordId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (fetchError) {
    console.error('[lead-save outcome PATCH] fetch error:', fetchError)
    return NextResponse.json({ error: 'Failed to fetch record' }, { status: 500 })
  }

  if (!existing) {
    return NextResponse.json({ error: 'Record not found' }, { status: 404 })
  }

  // Build update payload
  const updatePayload: Record<string, unknown> = {
    outcome: input.outcome,
  }

  if (input.nextActionDate !== undefined) {
    updatePayload.next_action_date = input.nextActionDate
  }
  if (input.adviceUsed !== undefined) {
    updatePayload.advice_used = input.adviceUsed
  }
  if (input.escalatedToManager !== undefined) {
    updatePayload.escalated_to_manager = input.escalatedToManager
  }

  const { data: updated, error: updateError } = await supabase
    .from('lead_save_records')
    .update(updatePayload)
    .eq('id', recordId)
    .eq('user_id', user.id)
    .select()
    .single()

  if (updateError) {
    console.error('[lead-save outcome PATCH] update error:', updateError)
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500 })
  }

  // Trigger score recalculation after outcome change (non-blocking)
  triggerScoreRecalculation(user.id, existing.dealership_id).catch((err) =>
    console.error('[lead-save outcome PATCH] score recalc error:', err)
  )

  return NextResponse.json({
    record: updated,
    // Hint to the client: if outcome is 'lost', prompt the lost lead audit
    requiresAudit: input.outcome === 'lost',
  })
}
