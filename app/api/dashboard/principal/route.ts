/**
 * Grimsby Sales Coach — Dealer Principal Dashboard API
 * GET /api/dashboard/principal
 *
 * Returns dealership-level aggregates for the Dealer Principal view:
 *   - Usage summary (sessions, users, save rate)
 *   - Lost lead reason breakdown (30/60/90 days)
 *   - Coaching heatmap counts (low/medium/high support required)
 *   - Training recommendations from scoring data
 *   - Objection category trends
 *
 * Access: manager and admin roles only (enforced by profile check + RLS)
 * UK GDPR: No individual sales executive names are exposed — only aggregates.
 *        No customer data is included.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  getDealershipScores,
  getDealershipScoreSummary,
} from '@/lib/scoring'
import { DEAL_CHECK_STEP_LABELS, DealCheckStep } from '@/lib/types'

// ─────────────────────────────────────────────────────────────────────────────
// Types for the DP dashboard response
// ─────────────────────────────────────────────────────────────────────────────

interface UsageSummary {
  totalSessions: number
  activeSessions30d: number
  uniqueUsers30d: number
  totalLeadSaveRecords: number
  wonCount: number
  lostCount: number
  activeCount: number
  ghostedCount: number
  saveRate: number            // won / (won + lost) — as a percentage
  averageSessionsPerUser: number
}

interface LostReasonBreakdown {
  reason: string
  count30d: number
  count60d: number
  count90d: number
}

interface ObjectionTrend {
  category: string
  count: number
  percentOfTotal: number
}

interface DealCheckLeak {
  leak: string
  label: string
  count30d: number
}

interface TrainingRecommendation {
  area: string
  staffCount: number
  urgency: 'immediate' | 'scheduled' | 'optional'
  description: string
}

interface DPDashboardResponse {
  dealershipId: string
  generatedAt: string
  usage: UsageSummary
  heatmap: {
    lowCount: number
    mediumCount: number
    highCount: number
    interventionCount: number
    totalStaff: number
    averageScore: number
  }
  lostReasons: LostReasonBreakdown[]
  objectionTrends: ObjectionTrend[]
  dealCheckLeaks: DealCheckLeak[]
  trainingRecommendations: TrainingRecommendation[]
  teamScores: Array<{
    // Anonymised — initials only, not full name
    initials: string
    score: number
    level: string
    interventionRequired: boolean
  }>
}

// ─────────────────────────────────────────────────────────────────────────────
// GET handler
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  // Verify the user is a manager or admin
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, dealership_id')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
  }

  if (!['manager', 'admin'].includes(profile.role)) {
    return NextResponse.json(
      { error: 'Dealer Principal dashboard requires manager or admin role.' },
      { status: 403 }
    )
  }

  if (!profile.dealership_id) {
    return NextResponse.json(
      { error: 'No dealership linked to your account.' },
      { status: 403 }
    )
  }

  const dealershipId = profile.dealership_id

  // ── Date windows ──────────────────────────────────────────────────────────
  const now = new Date()
  const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const d60 = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString()
  const d90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString()

  // ── Run queries in parallel ───────────────────────────────────────────────
  const [
    sessionsResult,
    sessions30dResult,
    uniqueUsersResult,
    leadSaveResult,
    wonResult,
    lostResult,
    activeResult,
    ghostedResult,
    lostAudits30dResult,
    lostAudits60dResult,
    lostAudits90dResult,
    objectionResult,
    dealCheckResult,
    heatmapSummary,
    teamScores,
  ] = await Promise.all([
    // Total sessions ever
    supabase
      .from('coaching_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId),

    // Sessions in last 30 days
    supabase
      .from('coaching_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .gte('created_at', d30),

    // Unique users in last 30 days
    supabase
      .from('coaching_sessions')
      .select('user_id')
      .eq('dealership_id', dealershipId)
      .gte('created_at', d30),

    // Total lead save records
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId),

    // Won
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .eq('outcome', 'won'),

    // Lost
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .eq('outcome', 'lost'),

    // Active
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .eq('outcome', 'still_active'),

    // Ghosted
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .eq('outcome', 'ghosted'),

    // Lost lead audits — 30d
    supabase
      .from('lost_lead_audits')
      .select(`
        q1_main_reason,
        lead_save_records!inner(dealership_id, created_at)
      `)
      .eq('lead_save_records.dealership_id', dealershipId)
      .gte('lead_save_records.created_at', d30),

    // Lost lead audits — 60d
    supabase
      .from('lost_lead_audits')
      .select(`
        q1_main_reason,
        lead_save_records!inner(dealership_id, created_at)
      `)
      .eq('lead_save_records.dealership_id', dealershipId)
      .gte('lead_save_records.created_at', d60),

    // Lost lead audits — 90d
    supabase
      .from('lost_lead_audits')
      .select(`
        q1_main_reason,
        lead_save_records!inner(dealership_id, created_at)
      `)
      .eq('lead_save_records.dealership_id', dealershipId)
      .gte('lead_save_records.created_at', d90),

    // Objection/situation category breakdown (30d)
    supabase
      .from('coaching_sessions')
      .select('situation_category')
      .eq('dealership_id', dealershipId)
      .gte('created_at', d30)
      .not('situation_category', 'is', null),

    // Deal Check leaks — which road-to-the-sale step the team skips most (30d)
    supabase
      .from('deal_check_diagnostics')
      .select('primary_leak')
      .eq('dealership_id', dealershipId)
      .gte('created_at', d30)
      .not('primary_leak', 'is', null),

    // Heatmap summary from scoring lib
    getDealershipScoreSummary(dealershipId),

    // Team scores (anonymised)
    getDealershipScores(dealershipId),
  ])

  // ── Compute usage ─────────────────────────────────────────────────────────
  const totalSessions       = sessionsResult.count       ?? 0
  const activeSessions30d   = sessions30dResult.count    ?? 0
  const totalLeadSaveRecords = leadSaveResult.count      ?? 0
  const wonCount             = wonResult.count            ?? 0
  const lostCount            = lostResult.count           ?? 0
  const activeCount          = activeResult.count         ?? 0
  const ghostedCount         = ghostedResult.count        ?? 0

  // Unique users: de-duplicate user_id array
  const uniqueUserIds = new Set(
    (uniqueUsersResult.data ?? []).map((row: any) => row.user_id)
  )
  const uniqueUsers30d = uniqueUserIds.size
  const saveRate = (wonCount + lostCount) > 0
    ? Math.round((wonCount / (wonCount + lostCount)) * 100)
    : 0
  const averageSessionsPerUser = uniqueUsers30d > 0
    ? Math.round((activeSessions30d / uniqueUsers30d) * 10) / 10
    : 0

  // ── Lost reason breakdown ─────────────────────────────────────────────────
  const countByReason = (audits: any[]): Record<string, number> => {
    const counts: Record<string, number> = {}
    for (const row of audits) {
      const reason = row.q1_main_reason ?? 'other'
      counts[reason] = (counts[reason] ?? 0) + 1
    }
    return counts
  }

  const reasons30 = countByReason(lostAudits30dResult.data ?? [])
  const reasons60 = countByReason(lostAudits60dResult.data ?? [])
  const reasons90 = countByReason(lostAudits90dResult.data ?? [])

  // Union all reason keys
  const allReasons = new Set([
    ...Object.keys(reasons30),
    ...Object.keys(reasons60),
    ...Object.keys(reasons90),
  ])

  const lostReasons: LostReasonBreakdown[] = Array.from(allReasons)
    .map((reason) => ({
      reason,
      count30d: reasons30[reason] ?? 0,
      count60d: reasons60[reason] ?? 0,
      count90d: reasons90[reason] ?? 0,
    }))
    .sort((a, b) => b.count30d - a.count30d)

  // ── Objection trends ──────────────────────────────────────────────────────
  const categoryCounts: Record<string, number> = {}
  for (const row of objectionResult.data ?? []) {
    const cat = row.situation_category ?? 'general'
    categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1
  }
  const totalCategoryCount = Object.values(categoryCounts).reduce((a, b) => a + b, 0)
  const objectionTrends: ObjectionTrend[] = Object.entries(categoryCounts)
    .map(([category, count]) => ({
      category,
      count,
      percentOfTotal: totalCategoryCount > 0
        ? Math.round((count / totalCategoryCount) * 100)
        : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // ── Deal Check leak patterns (what the team keeps skipping) ───────────────
  const leakCounts: Record<string, number> = {}
  for (const row of dealCheckResult.data ?? []) {
    const leak = (row as any).primary_leak as string | null
    if (leak) leakCounts[leak] = (leakCounts[leak] ?? 0) + 1
  }
  const dealCheckLeaks: DealCheckLeak[] = Object.entries(leakCounts)
    .map(([leak, count30d]) => ({
      leak,
      label: DEAL_CHECK_STEP_LABELS[leak as DealCheckStep] ?? leak,
      count30d,
    }))
    .sort((a, b) => b.count30d - a.count30d)

  // ── Training recommendations from scoring data ────────────────────────────
  const trainingRecommendations: TrainingRecommendation[] = []

  if (heatmapSummary.highCount > 0) {
    trainingRecommendations.push({
      area: 'Objection Handling',
      staffCount: heatmapSummary.highCount,
      urgency: 'immediate',
      description: `${heatmapSummary.highCount} team member${heatmapSummary.highCount !== 1 ? 's' : ''} require high-priority coaching support. Schedule individual coaching sessions this week.`,
    })
  }

  if (heatmapSummary.mediumCount > 0) {
    trainingRecommendations.push({
      area: 'Follow-Up Discipline',
      staffCount: heatmapSummary.mediumCount,
      urgency: 'scheduled',
      description: `${heatmapSummary.mediumCount} team member${heatmapSummary.mediumCount !== 1 ? 's' : ''} are showing patterns that benefit from structured follow-up review.`,
    })
  }

  // Recommendation based on top lost reason
  if (lostReasons.length > 0) {
    const topReason = lostReasons[0]
    const reasonLabels: Record<string, string> = {
      price_too_high: 'Value Proposition and Pricing Discussion',
      finance_declined: 'Finance Alternatives and F&I Process',
      finance_too_expensive: 'Finance Structuring and Affordability Conversations',
      chose_competitor_vehicle: 'Product Knowledge and Competitor Awareness',
      chose_competitor_dealer: 'Customer Experience and Relationship Building',
      lost_contact_ghosted: 'Follow-Up Systems and Lead Rescue',
      trade_in_value_dispute: 'Trade-In Process and Customer Expectation Setting',
    }
    const area = reasonLabels[topReason.reason] ?? 'General Sales Process'
    if (topReason.count30d >= 2) {
      trainingRecommendations.push({
        area,
        staffCount: heatmapSummary.totalStaff,
        urgency: 'scheduled',
        description: `"${formatReason(topReason.reason)}" is the leading lost lead reason (${topReason.count30d} in 30 days). Consider a team session on ${area}.`,
      })
    }
  }

  // ── Anonymise team scores for DP view ────────────────────────────────────
  // DP sees initials only — not full names. Names only visible to manager.
  const anonymisedTeam = teamScores.map((row, idx) => ({
    initials: getInitials(row.fullName, idx),
    score: row.score,
    level: row.level,
    interventionRequired: row.interventionRequired,
  }))

  // ── Build response ────────────────────────────────────────────────────────
  const response: DPDashboardResponse = {
    dealershipId,
    generatedAt: new Date().toISOString(),
    usage: {
      totalSessions,
      activeSessions30d,
      uniqueUsers30d,
      totalLeadSaveRecords,
      wonCount,
      lostCount,
      activeCount,
      ghostedCount,
      saveRate,
      averageSessionsPerUser,
    },
    heatmap: heatmapSummary,
    lostReasons,
    objectionTrends,
    dealCheckLeaks,
    trainingRecommendations,
    teamScores: anonymisedTeam,
  }

  return NextResponse.json(response)
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function getInitials(fullName: string, fallbackIdx: number): string {
  const parts = fullName.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  if (parts.length === 1 && parts[0].length > 0) {
    return parts[0][0].toUpperCase()
  }
  return `S${fallbackIdx + 1}` // Staff 1, Staff 2, etc.
}

function formatReason(reason: string): string {
  return reason.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
