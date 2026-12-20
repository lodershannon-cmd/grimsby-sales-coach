/**
 * Grimsby Sales Coach — Manager Charts Data API
 * GET /api/dashboard/manager-charts
 *
 * Returns chart data for the ManagerDashboardCharts component:
 *   - outcomeTrend    : won/lost/active counts per day, last 30 days
 *   - objectionTrends : coaching situation categories, last 30 days
 *   - teamScores      : full team coaching priority scores (manager sees full names)
 *
 * UK GDPR: No customer personal information. Manager view shows team member
 * full names (manager knows their own team).
 *
 * Auth: requires manager or admin role.
 */

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getDealershipScores } from '@/lib/scoring'

export async function GET() {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  // Check role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, dealership_id')
    .eq('id', user.id)
    .single()

  if (!profile || !['manager', 'admin'].includes(profile.role)) {
    return NextResponse.json({ error: 'Manager access required' }, { status: 403 })
  }

  if (!profile.dealership_id) {
    return NextResponse.json({ error: 'No dealership linked' }, { status: 403 })
  }

  const dealershipId = profile.dealership_id
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  // ── Fetch all three data sets in parallel ────────────────────────────────
  const [leadSaveRows, sessionRows, teamScores] = await Promise.all([

    // 1. Lead save records for the last 30 days (outcome trend)
    supabase
      .from('lead_save_records')
      .select('outcome, created_at')
      .eq('dealership_id', dealershipId)
      .gte('created_at', since30),

    // 2. Coaching sessions for the last 30 days (objection trends)
    supabase
      .from('coaching_sessions')
      .select('situation_category, created_at')
      .eq('dealership_id', dealershipId)
      .gte('created_at', since30),

    // 3. Team coaching priority scores (full names — manager view)
    getDealershipScores(dealershipId),
  ])

  // ── Build outcomeTrend (group by date, last 30 days) ────────────────────
  const dateMap: Record<string, { won: number; lost: number; active: number }> = {}

  // Initialise all 30 days to zero so chart has no gaps
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
    const key = d.toISOString().slice(0, 10)
    dateMap[key] = { won: 0, lost: 0, active: 0 }
  }

  for (const row of leadSaveRows.data ?? []) {
    const key = row.created_at?.slice(0, 10)
    if (!key || !dateMap[key]) continue
    if (row.outcome === 'won') dateMap[key].won++
    else if (row.outcome === 'lost') dateMap[key].lost++
    else dateMap[key].active++
  }

  const outcomeTrend = Object.entries(dateMap).map(([date, counts]) => ({
    date,
    ...counts,
  }))

  // ── Build objectionTrends (category counts + percentage) ────────────────
  const categoryCount: Record<string, number> = {}
  let totalSessions = 0

  for (const row of sessionRows.data ?? []) {
    const cat = row.situation_category ?? 'general'
    categoryCount[cat] = (categoryCount[cat] ?? 0) + 1
    totalSessions++
  }

  const objectionTrends = Object.entries(categoryCount)
    .map(([category, count]) => ({
      category,
      count,
      percentOfTotal:
        totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)

  // ── Format team scores ───────────────────────────────────────────────────
  const formattedTeamScores = (teamScores ?? []).map((s) => ({
    userId: s.userId,
    fullName: s.fullName,
    score: s.score,
    level: s.level,
    interventionRequired: s.interventionRequired,
    recommendedAction: s.recommendedAction ?? '',
  }))

  return NextResponse.json({
    outcomeTrend,
    objectionTrends,
    teamScores: formattedTeamScores,
  })
}
