/**
 * Grimsby Sales Coach — Coaching Priority Score
 *
 * Calculates a weighted support score (0–10+) for each staff member.
 * Used by the Manager Dashboard and DP Dashboard to identify who needs attention.
 *
 * LANGUAGE RULES (non-negotiable):
 *   Never say "weak", "poor", "bad", "failing", "underperforming".
 *   Always use: "coaching priority", "support required", "development area".
 *
 * Score → Level:
 *   0–3  → low_support_required
 *   4–7  → medium_support_required
 *   8+   → high_support_required
 *
 * The DB function recalculate_coaching_priority_score() is the canonical
 * implementation — this TypeScript module is a read-layer wrapper used by
 * API routes, not a replacement for the DB calculation.
 */

import { createClient } from '@/lib/supabase/server'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type SupportLevel = 'low_support_required' | 'medium_support_required' | 'high_support_required'

export interface ScoreBreakdown {
  scoreLostLeads: number
  scoreRepeatedCategory: number
  scoreGhostedLeads: number
  scoreOverdueFollowups: number
  scoreAdviceNotUsed: number
  scoreManagerFlags: number
  scoreUnresolvedRecords: number
  scoreLowUsageHighLoss: number
}

export interface CoachingPriorityScore {
  userId: string
  dealershipId: string
  score: number
  level: SupportLevel
  breakdown: ScoreBreakdown
  recommendedAction: string
  interventionRequired: boolean
  calculatedAt: string
}

export interface TeamScoreRow {
  userId: string
  fullName: string
  role: string
  score: number
  level: SupportLevel
  interventionRequired: boolean
  recommendedAction: string
  calculatedAt: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Score label helpers
// ─────────────────────────────────────────────────────────────────────────────

export function scoreToLevel(score: number): SupportLevel {
  if (score <= 3) return 'low_support_required'
  if (score <= 7) return 'medium_support_required'
  return 'high_support_required'
}

export function levelToLabel(level: SupportLevel): string {
  switch (level) {
    case 'low_support_required':    return 'Low support required'
    case 'medium_support_required': return 'Medium support required'
    case 'high_support_required':   return 'High support required'
  }
}

export function levelToColour(level: SupportLevel): string {
  switch (level) {
    case 'low_support_required':    return '#22c55e'  // green-500
    case 'medium_support_required': return '#f59e0b'  // amber-500
    case 'high_support_required':   return '#ef4444'  // red-500
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Trigger DB recalculation for a single user
// (calls the PostgreSQL function — source of truth is the DB)
// ─────────────────────────────────────────────────────────────────────────────

export async function triggerScoreRecalculation(
  userId: string,
  dealershipId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient()

  const { error } = await supabase.rpc('recalculate_coaching_priority_score', {
    p_user_id: userId,
    p_dealership_id: dealershipId,
  })

  if (error) {
    console.error('[scoring] recalculate_coaching_priority_score error:', error)
    return { success: false, error: error.message }
  }

  return { success: true }
}

// ─────────────────────────────────────────────────────────────────────────────
// Read a single user's current score from coaching_priority_scores
// ─────────────────────────────────────────────────────────────────────────────

export async function getUserScore(
  userId: string,
  dealershipId: string
): Promise<CoachingPriorityScore | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('coaching_priority_scores')
    .select('*')
    .eq('user_id', userId)
    .eq('dealership_id', dealershipId)
    .maybeSingle()

  if (error) {
    console.error('[scoring] getUserScore error:', error)
    return null
  }
  if (!data) return null

  return mapDbRowToScore(data)
}

// ─────────────────────────────────────────────────────────────────────────────
// Read all staff scores for a dealership (manager view)
// Returns rows sorted: high support first, then medium, then low
// ─────────────────────────────────────────────────────────────────────────────

export async function getDealershipScores(
  dealershipId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client?: any,
): Promise<TeamScoreRow[]> {
  const supabase = client ?? await createClient()

  // NOTE: coaching_priority_scores.user_id and profiles.id both FK to
  // auth.users, so there is no direct FK between the two tables — PostgREST
  // cannot embed profiles (PGRST200). Fetch scores, then names, then join here.
  const { data, error } = await supabase
    .from('coaching_priority_scores')
    .select('user_id, score, level, intervention_required, recommended_action, calculated_at')
    .eq('dealership_id', dealershipId)
    .order('score', { ascending: false })

  if (error) {
    console.error('[scoring] getDealershipScores error:', error)
    return []
  }

  const rows = data ?? []
  const userIds = Array.from(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    new Set(rows.map((r: any) => r.user_id).filter(Boolean)),
  )

  const profileById = new Map<string, { display_name: string | null; role: string | null }>()
  if (userIds.length) {
    const { data: profs } = await supabase
      .from('profiles')
      .select('id, display_name, role')
      .in('id', userIds)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const p of (profs ?? []) as any[]) {
      profileById.set(p.id, { display_name: p.display_name, role: p.role })
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return rows.map((row: any) => ({
    userId: row.user_id,
    fullName: profileById.get(row.user_id)?.display_name ?? 'Unknown',
    role: profileById.get(row.user_id)?.role ?? 'staff',
    score: row.score,
    level: row.level as SupportLevel,
    interventionRequired: row.intervention_required,
    recommendedAction: row.recommended_action ?? '',
    calculatedAt: row.calculated_at,
  }))
}

// ─────────────────────────────────────────────────────────────────────────────
// Summary stats for DP dashboard — heatmap counts by level
// ─────────────────────────────────────────────────────────────────────────────

export interface DealershipScoreSummary {
  totalStaff: number
  lowCount: number
  mediumCount: number
  highCount: number
  interventionCount: number
  averageScore: number
}

export async function getDealershipScoreSummary(
  dealershipId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client?: any,
): Promise<DealershipScoreSummary> {
  const supabase = client ?? await createClient()

  const { data, error } = await supabase
    .from('coaching_priority_scores')
    .select('score, level, intervention_required')
    .eq('dealership_id', dealershipId)

  if (error || !data) {
    console.error('[scoring] getDealershipScoreSummary error:', error)
    return { totalStaff: 0, lowCount: 0, mediumCount: 0, highCount: 0, interventionCount: 0, averageScore: 0 }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scoreRows = data as any[]
  const totalStaff = scoreRows.length
  const lowCount = scoreRows.filter((r: any) => r.level === 'low_support_required').length
  const mediumCount = scoreRows.filter((r: any) => r.level === 'medium_support_required').length
  const highCount = scoreRows.filter((r: any) => r.level === 'high_support_required').length
  const interventionCount = scoreRows.filter((r: any) => r.intervention_required).length
  const averageScore = totalStaff > 0
    ? Math.round(scoreRows.reduce((sum: number, r: any) => sum + (r.score ?? 0), 0) / totalStaff * 10) / 10
    : 0

  return { totalStaff, lowCount, mediumCount, highCount, interventionCount, averageScore }
}

// ─────────────────────────────────────────────────────────────────────────────
// Internal mapper — DB row → TypeScript interface
// ─────────────────────────────────────────────────────────────────────────────

function mapDbRowToScore(row: any): CoachingPriorityScore {
  return {
    userId: row.user_id,
    dealershipId: row.dealership_id,
    score: row.score,
    level: row.level as SupportLevel,
    breakdown: {
      scoreLostLeads:         row.score_lost_leads         ?? 0,
      scoreRepeatedCategory:  row.score_repeated_category  ?? 0,
      scoreGhostedLeads:      row.score_ghosted_leads       ?? 0,
      scoreOverdueFollowups:  row.score_overdue_followups   ?? 0,
      scoreAdviceNotUsed:     row.score_advice_not_used     ?? 0,
      scoreManagerFlags:      row.score_manager_flags       ?? 0,
      scoreUnresolvedRecords: row.score_unresolved_records  ?? 0,
      scoreLowUsageHighLoss:  row.score_low_usage_high_loss ?? 0,
    },
    recommendedAction: row.recommended_action ?? '',
    interventionRequired: row.intervention_required ?? false,
    calculatedAt: row.calculated_at,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Quick score — compute from live data without touching coaching_priority_scores
// Used for immediate feedback after a new lead save record is submitted.
// Does NOT persist — use triggerScoreRecalculation() to persist.
// ─────────────────────────────────────────────────────────────────────────────

export async function quickScorePreview(
  userId: string,
  dealershipId: string,
  windowDays = 30
): Promise<{ score: number; level: SupportLevel; label: string }> {
  const supabase = await createClient()
  const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000).toISOString()

  // Parallel queries — all lightweight aggregates
  const [lostLeadsRes, flagsRes, unresolvedRes] = await Promise.all([
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('dealership_id', dealershipId)
      .eq('outcome', 'lost')
      .gte('created_at', since),

    supabase
      .from('manager_approval_queue')
      .select('id', { count: 'exact', head: true })
      .eq('requested_by', userId)
      .eq('dealership_id', dealershipId)
      .gte('created_at', since),

    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('dealership_id', dealershipId)
      .in('outcome', ['still_active', 'ghosted', 'follow_up_scheduled']),
  ])

  const lostCount   = lostLeadsRes.count   ?? 0
  const flagCount   = flagsRes.count       ?? 0
  const unresolvedCount = unresolvedRes.count ?? 0

  // Simplified scoring for preview — not persisted
  let score = 0
  if (lostCount >= 4) score += 4
  else if (lostCount >= 2) score += 2
  else if (lostCount >= 1) score += 1

  if (flagCount >= 3)    score += 3
  else if (flagCount >= 1) score += 1

  if (unresolvedCount >= 5) score += 2
  else if (unresolvedCount >= 3) score += 1

  const level = scoreToLevel(score)
  return { score, level, label: levelToLabel(level) }
}
