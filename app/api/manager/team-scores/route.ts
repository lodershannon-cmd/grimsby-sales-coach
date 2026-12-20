/**
 * Grimsby Sales Coach — GET /api/manager/team-scores
 *
 * Returns coaching priority scores for every staff member in the
 * manager's dealership, ordered by score descending (highest priority first).
 *
 * Joined with profiles to include display_name and role.
 * Excludes managers and admins — scores are for coached staff only.
 *
 * Privacy:
 *   - No customer PII. Scores are calculated from aggregate patterns only.
 *   - No scenario text or AI response text is returned.
 *   - Manager can see the recommended_action (auto-generated, no PII).
 *   - Score breakdown is returned for transparency — never shown to staff.
 *
 * UK GDPR / language rules:
 *   - Never include words like "weak", "poor", "bad", "failing".
 *   - All labels use: "low support required / medium / high support required".
 */

import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

export type TeamScoreRow = {
  user_id: string
  display_name: string
  role: string
  score: number
  level: 'low' | 'medium' | 'high'
  recommended_action: string | null
  intervention_required: boolean
  calculated_at: string
  score_lost_leads: number
  score_repeated_category: number
  score_ghosted_leads: number
  score_overdue_followups: number
  score_advice_not_used: number
  score_manager_flags: number
  score_unresolved_records: number
  score_low_usage_high_loss: number
}

export type TeamScoresResponse = {
  scores: TeamScoreRow[]
  dealership_id: string
  high_priority_count: number
  intervention_required_count: number
}

export async function GET() {
  const user = await getSessionUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 })
  }
  if (user.role !== 'manager' && user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Manager role required.' },
      { status: 403 }
    )
  }
  if (!user.dealership_id) {
    return NextResponse.json(
      { error: 'No dealership attached to this account.' },
      { status: 403 }
    )
  }

  const supabase = await createClient()

  // Read coaching_priority_scores for this dealership
  const { data: scoreRows, error: scoresError } = await supabase
    .from('coaching_priority_scores')
    .select(
      `user_id,
       score,
       level,
       recommended_action,
       intervention_required,
       calculated_at,
       score_lost_leads,
       score_repeated_category,
       score_ghosted_leads,
       score_overdue_followups,
       score_advice_not_used,
       score_manager_flags,
       score_unresolved_records,
       score_low_usage_high_loss`
    )
    .eq('dealership_id', user.dealership_id)
    .order('score', { ascending: false })

  if (scoresError) {
    console.error('[team-scores] scores read failed', scoresError)
    return NextResponse.json(
      { error: 'Could not load team scores.' },
      { status: 500 }
    )
  }

  if (!scoreRows || scoreRows.length === 0) {
    return NextResponse.json<TeamScoresResponse>({
      scores: [],
      dealership_id: user.dealership_id,
      high_priority_count: 0,
      intervention_required_count: 0,
    })
  }

  // Pull display names and roles for scored users in one round trip
  const userIds = scoreRows.map((r) => r.user_id as string)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, display_name, role')
    .in('id', userIds)

  const profileById: Record<string, { display_name: string; role: string }> = {}
  for (const p of profiles ?? []) {
    profileById[p.id as string] = {
      display_name: (p.display_name as string) ?? 'Team member',
      role: (p.role as string) ?? 'staff',
    }
  }

  // Merge and exclude managers/admins from the list
  const scores: TeamScoreRow[] = []
  for (const r of scoreRows) {
    const uid = r.user_id as string
    const profile = profileById[uid]
    // Skip managers and admins — they aren't scored
    if (profile?.role === 'manager' || profile?.role === 'admin') continue

    scores.push({
      user_id: uid,
      display_name: profile?.display_name ?? 'Team member',
      role: profile?.role ?? 'staff',
      score: (r.score as number) ?? 0,
      level: (r.level as 'low' | 'medium' | 'high') ?? 'low',
      recommended_action: (r.recommended_action as string | null) ?? null,
      intervention_required: (r.intervention_required as boolean) ?? false,
      calculated_at: (r.calculated_at as string) ?? '',
      score_lost_leads: (r.score_lost_leads as number) ?? 0,
      score_repeated_category: (r.score_repeated_category as number) ?? 0,
      score_ghosted_leads: (r.score_ghosted_leads as number) ?? 0,
      score_overdue_followups: (r.score_overdue_followups as number) ?? 0,
      score_advice_not_used: (r.score_advice_not_used as number) ?? 0,
      score_manager_flags: (r.score_manager_flags as number) ?? 0,
      score_unresolved_records: (r.score_unresolved_records as number) ?? 0,
      score_low_usage_high_loss: (r.score_low_usage_high_loss as number) ?? 0,
    })
  }

  const high_priority_count = scores.filter((s) => s.level === 'high').length
  const intervention_required_count = scores.filter(
    (s) => s.intervention_required
  ).length

  return NextResponse.json<TeamScoresResponse>({
    scores,
    dealership_id: user.dealership_id,
    high_priority_count,
    intervention_required_count,
  })
}
