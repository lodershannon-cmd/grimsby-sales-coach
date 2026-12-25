/**
 * Grimsby Sales Coach — Weekly Manager Report
 * GET  /api/reports/weekly         — generate and return PDF as blob
 * POST /api/reports/weekly         — generate and email to manager (via Resend)
 *
 * Produces a weekly PDF report for the Sales Manager containing:
 *   - Usage summary (sessions, save rate, active leads)
 *   - Team coaching priority heatmap
 *   - Top 5 lost lead reasons
 *   - Top 5 objection categories
 *   - Intervention alerts
 *   - AI-generated narrative summary (GPT-4o at 0.3 temp)
 *
 * UK GDPR:
 *   - No customer PII in any report field
 *   - No raw coaching prompts included
 *   - No customer names, registration plates, VINs, National Insurance numbers
 *   - Staff names visible to manager only (manager knows their team)
 *
 * Scheduling: pg_cron triggers this endpoint every Monday at 07:00 SAST
 *             via a Supabase edge function wrapper (see docs/cron-setup.md)
 *
 * Requires: @react-pdf/renderer, resend
 */

import { getOpenAIKey } from '@/lib/ai/openaiKey'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getDealershipScores, getDealershipScoreSummary } from '@/lib/scoring'
import { renderToBuffer } from '@react-pdf/renderer'
import { createElement } from 'react'
import { Resend } from 'resend'
import OpenAI from 'openai'
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer'

// ─────────────────────────────────────────────────────────────────────────────
// PDF Design system — minimal, professional
// ─────────────────────────────────────────────────────────────────────────────

const COLOUR = {
  black:      '#0f172a',
  slate700:   '#334155',
  slate500:   '#64748b',
  slate300:   '#cbd5e1',
  slate100:   '#f1f5f9',
  green:      '#16a34a',
  amber:      '#d97706',
  red:        '#dc2626',
  white:      '#ffffff',
  brand:      '#1e293b',
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: COLOUR.black,
    backgroundColor: COLOUR.white,
    padding: 40,
  },
  header: {
    marginBottom: 24,
    borderBottomWidth: 2,
    borderBottomColor: COLOUR.brand,
    paddingBottom: 12,
  },
  brandLine: {
    fontSize: 7,
    color: COLOUR.slate500,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  reportTitle: {
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
    color: COLOUR.brand,
    marginBottom: 2,
  },
  reportMeta: {
    fontSize: 9,
    color: COLOUR.slate500,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: COLOUR.brand,
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLOUR.slate300,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLOUR.slate100,
    borderRadius: 6,
    padding: 10,
  },
  kpiValue: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: COLOUR.brand,
    marginBottom: 2,
  },
  kpiLabel: {
    fontSize: 8,
    color: COLOUR.slate500,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLOUR.slate100,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 5,
    paddingHorizontal: 8,
    backgroundColor: COLOUR.slate100,
    borderRadius: 4,
    marginBottom: 2,
  },
  tableCell: {
    fontSize: 9,
    color: COLOUR.slate700,
    flex: 1,
  },
  tableCellBold: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: COLOUR.black,
    flex: 1,
  },
  tableHeaderCell: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: COLOUR.slate500,
    flex: 1,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  aiSummaryBox: {
    backgroundColor: COLOUR.slate100,
    borderRadius: 6,
    padding: 12,
    marginTop: 4,
  },
  aiSummaryText: {
    fontSize: 9,
    color: COLOUR.slate700,
    lineHeight: 1.6,
  },
  alertRow: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderRadius: 6,
    padding: 10,
    marginBottom: 6,
  },
  alertDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLOUR.red,
    marginTop: 2,
  },
  alertText: {
    fontSize: 9,
    color: '#991b1b',
    flex: 1,
    lineHeight: 1.5,
  },
  alertName: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#991b1b',
  },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLOUR.slate300,
    paddingTop: 8,
  },
  footerText: {
    fontSize: 7,
    color: COLOUR.slate500,
  },
  levelBadge: {
    fontSize: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  // Fixed-width numeric columns. Deliberately carry NO `flex` — spreading a
  // base style that has `flex: 1` lets the engine override `width` and collapse
  // the column. These set an explicit width, no grow, no shrink, right-aligned.
  numHeaderCell: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: COLOUR.slate500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    flexGrow: 0,
    flexShrink: 0,
    textAlign: 'right',
  },
  numCell: {
    fontSize: 9,
    color: COLOUR.slate700,
    flexGrow: 0,
    flexShrink: 0,
    textAlign: 'right',
  },
})

// ─────────────────────────────────────────────────────────────────────────────
// Data fetching
// ─────────────────────────────────────────────────────────────────────────────

async function fetchReportData(dealershipId: string, supabase: any) {
  const d30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const d7  = new Date(Date.now() -  7 * 24 * 60 * 60 * 1000).toISOString()

  const [
    sessions7dRes,
    sessions30dRes,
    wonRes,
    lostRes,
    ghostedRes,
    activeRes,
    lostAuditsRes,
    objectionRes,
    heatmap,
    teamScores,
    leadRowsRes,
  ] = await Promise.all([
    supabase
      .from('coaching_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .gte('created_at', d7),
    supabase
      .from('coaching_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .gte('created_at', d30),
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .eq('outcome', 'won')
      .gte('created_at', d7),
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .eq('outcome', 'lost')
      .gte('created_at', d7),
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .eq('outcome', 'ghosted'),
    supabase
      .from('lead_save_records')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .eq('outcome', 'still_active'),
    supabase
      .from('lost_lead_audits')
      .select(`q1_main_reason, lead_save_records!inner(dealership_id, created_at)`)
      .eq('lead_save_records.dealership_id', dealershipId)
      .gte('lead_save_records.created_at', d7),
    supabase
      .from('coaching_sessions')
      .select('situation_category')
      .eq('dealership_id', dealershipId)
      .gte('created_at', d7)
      .not('situation_category', 'is', null),
    getDealershipScoreSummary(dealershipId, supabase),
    getDealershipScores(dealershipId, supabase),
    supabase
      .from('lead_save_records')
      .select('user_id, outcome, created_at, updated_at')
      .eq('dealership_id', dealershipId)
      .gte('created_at', d30),
  ])

  const sessions7d  = sessions7dRes.count  ?? 0
  const sessions30d = sessions30dRes.count ?? 0
  const wonCount    = wonRes.count          ?? 0
  const lostCount   = lostRes.count         ?? 0
  const ghosted     = ghostedRes.count      ?? 0
  const active      = activeRes.count       ?? 0
  const saveRate    = (wonCount + lostCount) > 0
    ? Math.round((wonCount / (wonCount + lostCount)) * 100)
    : 0

  // Lost reasons aggregation
  const reasons: Record<string, number> = {}
  for (const row of lostAuditsRes.data ?? []) {
    const r = row.q1_main_reason ?? 'other'
    reasons[r] = (reasons[r] ?? 0) + 1
  }
  const topLostReasons = Object.entries(reasons)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([reason, count]) => ({
      reason: reason.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      count,
    }))

  // Objection categories
  const cats: Record<string, number> = {}
  for (const row of objectionRes.data ?? []) {
    const c = row.situation_category ?? 'general'
    cats[c] = (cats[c] ?? 0) + 1
  }
  const topCategories = Object.entries(cats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([category, count]) => ({
      category: category.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      count,
    }))

  const atRisk = teamScores.filter((m) => m.interventionRequired)

  // Deal status traffic-light per team member (Shannon's rule):
  //   green  = won / closed
  //   amber  = open and on track — still_active / follow_up_scheduled /
  //            referred_to_manager, last touched within 2 days
  //   red    = lost, gone quiet (ghosted), or any open deal sitting > 2 days
  // The report already names the team for the manager. The funded-seat name
  // gate (seat_funding) will flip names on or off
  // across the whole report together — not just this section.
  const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000
  const OPEN_OUTCOMES = new Set([
    'still_active',
    'follow_up_scheduled',
    'referred_to_manager',
  ])
  type DealCounts = { won: number; open: number; risk: number }
  const byUser: Record<string, DealCounts> = {}
  const bump = (uid: string, k: keyof DealCounts) => {
    byUser[uid] = byUser[uid] ?? { won: 0, open: 0, risk: 0 }
    byUser[uid][k] += 1
  }
  for (const r of leadRowsRes.data ?? []) {
    const uid = r.user_id as string
    const outcome = r.outcome as string | null
    if (!uid || !outcome) continue
    if (outcome === 'won') {
      bump(uid, 'won')
    } else if (outcome === 'lost' || outcome === 'ghosted') {
      bump(uid, 'risk')
    } else if (OPEN_OUTCOMES.has(outcome)) {
      const last = new Date(
        (r.updated_at as string) ?? (r.created_at as string),
      ).getTime()
      bump(uid, Date.now() - last > TWO_DAYS_MS ? 'risk' : 'open')
    } else {
      bump(uid, 'open')
    }
  }

  const nameByUser: Record<string, string> = {}
  for (const m of teamScores) nameByUser[m.userId] = m.fullName

  const dealUserIds = Array.from(
    new Set([...teamScores.map((m) => m.userId), ...Object.keys(byUser)]),
  )
  const dealStatusRows = dealUserIds
    .map((uid) => ({
      userId: uid,
      name: nameByUser[uid] ?? 'Team member',
      ...(byUser[uid] ?? { won: 0, open: 0, risk: 0 }),
    }))
    .sort((a, b) => b.risk - a.risk || b.open - a.open || b.won - a.won)

  const dealTotals = dealStatusRows.reduce(
    (acc, r) => ({
      won: acc.won + r.won,
      open: acc.open + r.open,
      risk: acc.risk + r.risk,
    }),
    { won: 0, open: 0, risk: 0 },
  )

  return {
    sessions7d,
    sessions30d,
    wonCount,
    lostCount,
    ghosted,
    active,
    saveRate,
    topLostReasons,
    topCategories,
    heatmap,
    teamScores,
    atRisk,
    dealStatusRows,
    dealTotals,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// AI narrative summary
// ─────────────────────────────────────────────────────────────────────────────

async function generateNarrativeSummary(reportData: any): Promise<string> {
  const openai = new OpenAI({ apiKey: getOpenAIKey()! })

  const prompt = `You are generating a weekly manager coaching summary for D. M. Keith Grimsby, a UK motor dealership.
Write 2-3 short paragraphs (max 120 words total) summarising the week. Be direct and practical.
Never mention customer names. Never say "weak", "poor", "bad", or "failing" about staff — use "coaching priority" or "development area".
British English spelling.

Data:
- Coaching sessions this week: ${reportData.sessions7d}
- Win/Loss this week: ${reportData.wonCount} won, ${reportData.lostCount} lost (${reportData.saveRate}% save rate)
- Active leads in pipeline: ${reportData.active}
- Gone quiet / ghosted: ${reportData.ghosted}
- Deals at risk right now (lost, gone quiet, or open longer than 2 days): ${reportData.dealTotals.risk}
- Deals open and on track: ${reportData.dealTotals.open}
- Deals won (recorded): ${reportData.dealTotals.won}
- Team: ${reportData.heatmap.lowCount} low support, ${reportData.heatmap.mediumCount} medium, ${reportData.heatmap.highCount} high
- Intervention required: ${reportData.atRisk.length} team member(s)
- Top lost reason: ${reportData.topLostReasons[0]?.reason ?? 'none recorded'}
- Top coaching situation: ${reportData.topCategories[0]?.category ?? 'none recorded'}

Write the summary now:`

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.3,
      max_tokens: 200,
      messages: [{ role: 'user', content: prompt }],
    })
    return response.choices[0]?.message?.content?.trim() ?? ''
  } catch (err) {
    console.error('[weekly-report] coaching summary error:', err)
    return 'Unable to generate the coaching summary this week. Please review the data above.'
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF document component
// ─────────────────────────────────────────────────────────────────────────────

function WeeklyReportPDF({
  reportData,
  aiSummary,
  weekOf,
  dealershipName,
}: {
  reportData: any
  aiSummary: string
  weekOf: string
  dealershipName: string
}) {
  const levelColour = (level: string) => {
    if (level === 'high_support_required') return COLOUR.red
    if (level === 'medium_support_required') return COLOUR.amber
    return COLOUR.green
  }

  return createElement(
    Document,
    {},
    createElement(
      Page,
      { size: 'A4', style: styles.page },

      // Header
      createElement(View, { style: styles.header },
        createElement(Text, { style: styles.brandLine }, 'GRIMSBY SALES COACH — CONFIDENTIAL'),
        createElement(Text, { style: styles.reportTitle }, 'Weekly Manager Report'),
        createElement(Text, { style: styles.reportMeta }, `${dealershipName} · Week of ${weekOf}`),
      ),

      // KPI row
      createElement(View, { style: styles.section },
        createElement(Text, { style: styles.sectionTitle }, 'Weekly Summary'),
        createElement(View, { style: styles.kpiRow },
          createElement(View, { style: styles.kpiCard },
            createElement(Text, { style: styles.kpiValue }, String(reportData.sessions7d)),
            createElement(Text, { style: styles.kpiLabel }, 'Coaching Sessions'),
          ),
          createElement(View, { style: styles.kpiCard },
            createElement(Text, { style: styles.kpiValue }, `${reportData.saveRate}%`),
            createElement(Text, { style: styles.kpiLabel }, 'Save Rate'),
          ),
          createElement(View, { style: styles.kpiCard },
            createElement(Text, { style: styles.kpiValue }, String(reportData.wonCount)),
            createElement(Text, { style: styles.kpiLabel }, 'Won This Week'),
          ),
          createElement(View, { style: styles.kpiCard },
            createElement(Text, { style: styles.kpiValue }, String(reportData.lostCount)),
            createElement(Text, { style: styles.kpiLabel }, 'Lost This Week'),
          ),
        ),
      ),

      // AI Summary
      aiSummary ? createElement(View, { style: styles.section },
        createElement(Text, { style: styles.sectionTitle }, 'Manager Summary'),
        createElement(View, { style: styles.aiSummaryBox },
          createElement(Text, { style: styles.aiSummaryText }, aiSummary),
        ),
      ) : null,

      // Deal status by team member — traffic light
      reportData.dealStatusRows.length > 0 ? createElement(View, { style: styles.section },
        createElement(Text, { style: styles.sectionTitle }, 'Deal Status by Team Member'),
        createElement(View, { style: styles.tableHeaderRow },
          createElement(Text, { style: styles.tableHeaderCell }, 'Team Member'),
          createElement(Text, { style: { ...styles.numHeaderCell, width: 55 } }, 'Won'),
          createElement(Text, { style: { ...styles.numHeaderCell, width: 55 } }, 'Open'),
          createElement(Text, { style: { ...styles.numHeaderCell, width: 80 } }, 'At Risk'),
        ),
        ...reportData.dealStatusRows.map((row: any) =>
          createElement(View, { style: styles.tableRow, key: row.userId },
            createElement(Text, { style: styles.tableCellBold }, row.name),
            createElement(Text, {
              style: { ...styles.numCell, width: 55, color: row.won > 0 ? COLOUR.green : COLOUR.slate500 },
            }, String(row.won)),
            createElement(Text, {
              style: { ...styles.numCell, width: 55, color: row.open > 0 ? COLOUR.amber : COLOUR.slate500 },
            }, String(row.open)),
            createElement(Text, {
              style: {
                ...styles.numCell,
                width: 80,
                color: row.risk > 0 ? COLOUR.red : COLOUR.slate500,
                fontFamily: row.risk > 0 ? 'Helvetica-Bold' : 'Helvetica',
              },
            }, String(row.risk)),
          )
        ),
        createElement(Text, {
          style: { fontSize: 8, color: COLOUR.slate500, marginTop: 6, lineHeight: 1.5 },
        },
          'Green = won. Amber = open and on track (touched within 2 days). '
          + 'Red = lost, gone quiet, or an open deal sitting longer than 2 days — chase these first.'
        ),
      ) : null,

      // Intervention alerts
      reportData.atRisk.length > 0 ? createElement(View, { style: styles.section },
        createElement(Text, { style: styles.sectionTitle },
          `Intervention Required (${reportData.atRisk.length})`
        ),
        ...reportData.atRisk.map((member: any) =>
          createElement(View, { style: styles.alertRow, key: member.userId },
            createElement(View, { style: styles.alertDot }),
            createElement(View, { style: { flex: 1 } },
              createElement(Text, { style: styles.alertName }, member.fullName),
              createElement(Text, { style: styles.alertText },
                member.recommendedAction || 'Schedule a coaching conversation this week.'
              ),
            ),
          )
        ),
      ) : null,

      // Team scores table
      reportData.teamScores.length > 0 ? createElement(View, { style: styles.section },
        createElement(Text, { style: styles.sectionTitle }, 'Team Coaching Priority'),
        createElement(View, { style: styles.tableHeaderRow },
          createElement(Text, { style: styles.tableHeaderCell }, 'Team Member'),
          createElement(Text, { style: styles.tableHeaderCell }, 'Score'),
          createElement(Text, { style: styles.tableHeaderCell }, 'Level'),
        ),
        ...reportData.teamScores.map((member: any) =>
          createElement(View, { style: styles.tableRow, key: member.userId },
            createElement(Text, { style: styles.tableCellBold }, member.fullName),
            createElement(Text, { style: styles.tableCell }, String(member.score)),
            createElement(Text, {
              style: [styles.tableCell, { color: levelColour(member.level) }],
            },
              member.level === 'high_support_required' ? 'High' :
              member.level === 'medium_support_required' ? 'Medium' : 'Low'
            ),
          )
        ),
      ) : null,

      // Top lost reasons
      reportData.topLostReasons.length > 0 ? createElement(View, { style: styles.section },
        createElement(Text, { style: styles.sectionTitle }, 'Top Lost Lead Reasons (This Week)'),
        createElement(View, { style: styles.tableHeaderRow },
          createElement(Text, { style: styles.tableHeaderCell }, 'Reason'),
          createElement(Text, { style: { ...styles.numHeaderCell, width: 40 } }, 'Count'),
        ),
        ...reportData.topLostReasons.map((item: any, idx: number) =>
          createElement(View, { style: styles.tableRow, key: idx },
            createElement(Text, { style: styles.tableCell }, item.reason),
            createElement(Text, { style: { ...styles.numCell, width: 40 } }, String(item.count)),
          )
        ),
      ) : null,

      // Top objection categories
      reportData.topCategories.length > 0 ? createElement(View, { style: styles.section },
        createElement(Text, { style: styles.sectionTitle }, 'Top Coaching Situations (This Week)'),
        createElement(View, { style: styles.tableHeaderRow },
          createElement(Text, { style: styles.tableHeaderCell }, 'Situation Category'),
          createElement(Text, { style: { ...styles.numHeaderCell, width: 40 } }, 'Count'),
        ),
        ...reportData.topCategories.map((item: any, idx: number) =>
          createElement(View, { style: styles.tableRow, key: idx },
            createElement(Text, { style: styles.tableCell }, item.category),
            createElement(Text, { style: { ...styles.numCell, width: 40 } }, String(item.count)),
          )
        ),
      ) : null,

      // Footer
      createElement(View, { style: styles.footer },
        createElement(Text, { style: styles.footerText },
          'Grimsby Sales Coach — Confidential. Not for distribution outside dealership management.'
        ),
        createElement(Text, { style: styles.footerText },
          `Generated ${new Date().toLocaleDateString('en-ZA')}`
        ),
      ),
    )
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Route handlers
// ─────────────────────────────────────────────────────────────────────────────

async function getManagerContext(supabase: any) {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, dealership_id')
    .eq('id', user.id)
    .single()

  if (!profile || !['manager', 'admin'].includes(profile.role)) return null
  if (!profile.dealership_id) return null

  const { data: dealership } = await supabase
    .from('dealerships')
    .select('name')
    .eq('id', profile.dealership_id)
    .single()

  return {
    userId: user.id,
    email: user.email,
    dealershipId: profile.dealership_id,
    dealershipName: dealership?.name ?? 'Your Dealership',
  }
}

/** GET — return PDF as downloadable blob */
export async function GET(_request: NextRequest) {
  const supabase = await createClient()
  const ctx = await getManagerContext(supabase)
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  const reportData = await fetchReportData(ctx.dealershipId, supabase)
  const aiSummary  = await generateNarrativeSummary(reportData)
  const weekOf     = new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfBuffer = await renderToBuffer(
    createElement(WeeklyReportPDF, {
      reportData,
      aiSummary,
      weekOf,
      dealershipName: ctx.dealershipName,
    }) as any
  )

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="grimsby-sales-coach-weekly-${weekOf.replace(/\s/g, '-')}.pdf"`,
    },
  })
}

/**
 * Shared: build the weekly report PDF for one dealership.
 * Used by the POST handler (single manager) and the Monday cron (all managers).
 */
export async function buildReportPdf(
  dealershipId: string,
  dealershipName: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
) {
  const reportData = await fetchReportData(dealershipId, supabase)
  const aiSummary  = await generateNarrativeSummary(reportData)
  const weekOf     = new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfBuffer = await renderToBuffer(
    createElement(WeeklyReportPDF, {
      reportData,
      aiSummary,
      weekOf,
      dealershipName,
    }) as any
  )

  return { reportData, aiSummary, weekOf, pdfBuffer }
}

/**
 * Shared: email a built weekly report to one recipient, from the Coach domain.
 * Returns the Resend send result ({ error } on failure).
 */
export async function emailWeeklyReport(
  toEmail: string,
  dealershipName: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  built: { reportData: any; aiSummary: string; weekOf: string; pdfBuffer: Buffer },
) {
  const resend = new Resend(process.env.RESEND_API_KEY)
  const fromEmail = process.env.RESEND_FROM_EMAIL ?? ''
  const { reportData, weekOf, pdfBuffer } = built

  return resend.emails.send({
    from: `Grimsby Sales Coach <${fromEmail}>`,
    to: toEmail,
    subject: `Weekly Manager Report — ${dealershipName} — ${weekOf}`,
    html: `
      <p>Good morning,</p>
      <p>Please find your weekly Grimsby Sales Coach manager report attached for the week of <strong>${weekOf}</strong>.</p>
      <p><strong>Quick snapshot:</strong></p>
      <ul>
        <li>${reportData.sessions7d} coaching sessions this week</li>
        <li>Save rate: ${reportData.saveRate}%</li>
        <li>${reportData.atRisk.length} team member${reportData.atRisk.length !== 1 ? 's' : ''} requiring intervention</li>
      </ul>
      <p>The full breakdown is in the attached PDF.</p>
      <p>— Grimsby Sales Coach</p>
      <hr/>
      <p style="font-size:11px;color:#64748b;">
        This report is confidential and intended for dealership management only.
        No customer personal information is included in this report.
      </p>
    `,
    attachments: [
      {
        filename: `grimsby-sales-coach-weekly-${weekOf.replace(/\s/g, '-')}.pdf`,
        content: Buffer.from(pdfBuffer).toString('base64'),
      },
    ],
  })
}

/** POST — generate and email PDF to the requesting manager */
export async function POST(_request: NextRequest) {
  const supabase = await createClient()
  const ctx = await getManagerContext(supabase)
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'Email service not configured' }, { status: 503 })
  }

  const reportData = await fetchReportData(ctx.dealershipId, supabase)
  const aiSummary  = await generateNarrativeSummary(reportData)
  const weekOf     = new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfBuffer = await renderToBuffer(
    createElement(WeeklyReportPDF, {
      reportData,
      aiSummary,
      weekOf,
      dealershipName: ctx.dealershipName,
    }) as any
  )

  const resend = new Resend(process.env.RESEND_API_KEY)
  const fromEmail = process.env.RESEND_FROM_EMAIL ?? ''

  const { error: emailError } = await resend.emails.send({
    from: `Grimsby Sales Coach <${fromEmail}>`,
    to: ctx.email ?? '',
    subject: `Weekly Manager Report — ${ctx.dealershipName} — ${weekOf}`,
    html: `
      <p>Good morning,</p>
      <p>Please find your weekly Grimsby Sales Coach manager report attached for the week of <strong>${weekOf}</strong>.</p>
      <p><strong>Quick snapshot:</strong></p>
      <ul>
        <li>${reportData.sessions7d} coaching sessions this week</li>
        <li>Save rate: ${reportData.saveRate}%</li>
        <li>${reportData.atRisk.length} team member${reportData.atRisk.length !== 1 ? 's' : ''} requiring intervention</li>
      </ul>
      <p>The full breakdown is in the attached PDF.</p>
      <p>— Grimsby Sales Coach</p>
      <hr/>
      <p style="font-size:11px;color:#64748b;">
        This report is confidential and intended for dealership management only.
        No customer personal information is included in this report.
      </p>
    `,
    attachments: [
      {
        filename: `grimsby-sales-coach-weekly-${weekOf.replace(/\s/g, '-')}.pdf`,
        content: Buffer.from(pdfBuffer).toString('base64'),
      },
    ],
  })

  if (emailError) {
    console.error('[weekly-report POST] email error:', emailError)
    return NextResponse.json({ error: 'Failed to send email report' }, { status: 500 })
  }

  return NextResponse.json({ success: true, sentTo: ctx.email })
}
