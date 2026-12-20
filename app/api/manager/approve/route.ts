/**
 * Grimsby Sales Coach — Manager approval action
 *
 * POST /api/manager/approve
 *   { session_id, action: 'approve' | 'rewrite' | 'decline', manager_notes? }
 *
 * Verifies the caller is a manager of the dealership that owns the session,
 * then writes an entry to manager_approval_queue with status, reviewed_by,
 * reviewed_at and manager_notes. Idempotent — if a queue row already exists
 * for this session it's updated; otherwise it's inserted.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type ActionVerb = 'approve' | 'rewrite' | 'decline'
const VALID_ACTIONS: ActionVerb[] = ['approve', 'rewrite', 'decline']

const ACTION_TO_STATUS: Record<ActionVerb, 'approved' | 'rewrite' | 'declined'> = {
  approve: 'approved',
  rewrite: 'rewrite',
  decline: 'declined',
}

const MAX_NOTES_LENGTH = 1000

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status })
}

export async function POST(req: NextRequest) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return bad('Invalid JSON body.')
  }
  if (!body || typeof body !== 'object') return bad('Invalid request body.')

  const { session_id, action, manager_notes } = body as {
    session_id?: unknown
    action?: unknown
    manager_notes?: unknown
  }

  if (typeof session_id !== 'string' || session_id.length === 0) {
    return bad('Missing session_id.')
  }
  if (typeof action !== 'string' || !(VALID_ACTIONS as string[]).includes(action)) {
    return bad('Invalid action.')
  }
  if (manager_notes !== null && manager_notes !== undefined && typeof manager_notes !== 'string') {
    return bad('manager_notes must be a string.')
  }
  const notes =
    typeof manager_notes === 'string' ? manager_notes.trim().slice(0, MAX_NOTES_LENGTH) : null

  // For rewrite / decline, require a non-empty note.
  if ((action === 'rewrite' || action === 'decline') && (!notes || notes.length < 3)) {
    return bad('Add a short note for the staff member.')
  }

  const supabase = await createClient()

  // 1. Verify caller is signed in
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return bad('Sign in to act on the approval queue.', 401)

  // 2. Verify caller is a manager / admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, dealership_id')
    .eq('id', user.id)
    .single()

  const role = (profile?.role as string | undefined) ?? 'staff'
  if (role !== 'manager' && role !== 'admin') {
    return bad('Manager access required.', 403)
  }
  const managerDealershipId = (profile?.dealership_id as string | null) ?? null
  if (!managerDealershipId) return bad('No dealership attached to your profile.', 403)

  // 3. Verify the session exists and belongs to the same dealership
  const { data: session, error: sessionErr } = await supabase
    .from('coaching_sessions')
    .select('id, user_id, dealership_id, flagged_for_manager, triggers')
    .eq('id', session_id)
    .single()

  if (sessionErr || !session) {
    return bad('Session not found.', 404)
  }
  if (session.dealership_id !== managerDealershipId) {
    // RLS would have hidden it from a SELECT, but double-check.
    return bad('Session is not in your dealership.', 403)
  }

  const newStatus = ACTION_TO_STATUS[action as ActionVerb]
  const trigger =
    (session.triggers && session.triggers.length > 0
      ? (session.triggers[0] as string)
      : 'policy')

  // 4. Upsert into manager_approval_queue — idempotent. We do this manually
  //    because the table doesn't have a unique constraint on session_id.
  const { data: existingQueueRow } = await supabase
    .from('manager_approval_queue')
    .select('id')
    .eq('session_id', session.id)
    .maybeSingle()

  const reviewedAt = new Date().toISOString()

  if (existingQueueRow?.id) {
    const { error: updateErr } = await supabase
      .from('manager_approval_queue')
      .update({
        status: newStatus,
        manager_notes: notes,
        reviewed_by_user_id: user.id,
        reviewed_at: reviewedAt,
      })
      .eq('id', existingQueueRow.id)
    if (updateErr) {
      console.error('[api/manager/approve] update failed', updateErr)
      return bad('Could not save the decision. Please try again.', 500)
    }
  } else {
    const { error: insertErr } = await supabase.from('manager_approval_queue').insert({
      session_id: session.id,
      user_id: session.user_id,
      dealership_id: session.dealership_id,
      trigger,
      status: newStatus,
      manager_notes: notes,
      reviewed_by_user_id: user.id,
      reviewed_at: reviewedAt,
    })
    if (insertErr) {
      console.error('[api/manager/approve] insert failed', insertErr)
      return bad('Could not save the decision. Please try again.', 500)
    }
  }

  // 5. Audit log entry
  try {
    await supabase.from('audit_log').insert({
      actor_user_id: user.id,
      action: `manager_${action}`,
      entity_type: 'coaching_session',
      entity_id: session.id,
      metadata: { status: newStatus, notes_length: notes?.length ?? 0 },
    })
  } catch (err) {
    console.error('[api/manager/approve] audit log failed (non-fatal)', err)
  }

  return NextResponse.json({ ok: true, status: newStatus, reviewed_at: reviewedAt })
}
