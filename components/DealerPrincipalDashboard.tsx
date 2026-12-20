'use client'

/**
 * Grimsby Sales Coach — Dealer Principal Dashboard
 *
 * Dealership-level performance view for the Dealer Principal or Group Manager.
 * Shows aggregate data — no individual customer information, no raw prompt data.
 *
 * Sections:
 *   1. KPI cards (usage, save rate, active leads, ghosted)
 *   2. Coaching heatmap (low/medium/high support distribution)
 *   3. Lost lead reasons (30/60/90 day bar chart)
 *   4. Objection category trends
 *   5. Training recommendations
 *   6. Anonymised team score grid (initials only)
 *
 * UK GDPR: No customer PII. No individual sales executive data identifiable by non-managers.
 *        Team shown as initials only in this view.
 */

import React, { useEffect, useState, useCallback } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, Legend,
} from 'recharts'
import {
  TrendingUp, Users, Target, Ghost, AlertTriangle,
  CheckCircle, RefreshCw, Loader2,
} from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// Types (mirror the /api/dashboard/principal response)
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
  saveRate: number
  averageSessionsPerUser: number
}

interface HeatmapSummary {
  totalStaff: number
  lowCount: number
  mediumCount: number
  highCount: number
  interventionCount: number
  averageScore: number
}

interface LostReason {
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

interface TrainingRec {
  area: string
  staffCount: number
  urgency: 'immediate' | 'scheduled' | 'optional'
  description: string
}

interface TeamScore {
  initials: string
  score: number
  level: string
  interventionRequired: boolean
}

interface DPData {
  dealershipId: string
  generatedAt: string
  usage: UsageSummary
  heatmap: HeatmapSummary
  lostReasons: LostReason[]
  objectionTrends: ObjectionTrend[]
  dealCheckLeaks: DealCheckLeak[]
  trainingRecommendations: TrainingRec[]
  teamScores: TeamScore[]
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatReasonLabel(reason: string): string {
  const labels: Record<string, string> = {
    price_too_high:             'Price Too High',
    finance_declined:           'Finance Declined',
    finance_too_expensive:      'Finance Too Expensive',
    chose_competitor_vehicle:   'Chose Competitor Vehicle',
    chose_competitor_dealer:    'Chose Competitor Dealer',
    vehicle_not_available:      'Vehicle Not Available',
    customer_changed_mind:      'Customer Changed Mind',
    customer_not_ready_to_buy:  'Not Ready to Buy',
    trade_in_value_dispute:     'Trade-In Dispute',
    poor_customer_experience:   'Poor Experience',
    delivery_delay:             'Delivery Delay',
    lost_contact_ghosted:       'Lost Contact',
    other:                      'Other',
  }
  return labels[reason] ?? reason.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

const URGENCY_STYLE: Record<string, string> = {
  immediate: 'bg-red-50 border-red-200 text-red-800',
  scheduled: 'bg-amber-50 border-amber-200 text-amber-800',
  optional:  'bg-blue-50 border-blue-200 text-blue-800',
}

const URGENCY_LABEL: Record<string, string> = {
  immediate: 'Immediate',
  scheduled: 'Scheduled',
  optional:  'Optional',
}

const LEVEL_COLOUR: Record<string, string> = {
  low_support_required:    '#22c55e',
  medium_support_required: '#f59e0b',
  high_support_required:   '#ef4444',
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function KPICard({
  label,
  value,
  sub,
  icon,
  highlight = false,
}: {
  label: string
  value: string | number
  sub?: string
  icon: React.ReactNode
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-2xl border p-4 ${
        highlight ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200'
      }`}
    >
      <div className={`mb-2 ${highlight ? 'text-slate-300' : 'text-slate-400'}`}>{icon}</div>
      <div className={`text-2xl font-bold ${highlight ? 'text-white' : 'text-slate-900'}`}>
        {value}
      </div>
      <div className={`text-xs font-medium mt-0.5 ${highlight ? 'text-slate-300' : 'text-slate-600'}`}>
        {label}
      </div>
      {sub && (
        <div className={`text-xs mt-0.5 ${highlight ? 'text-slate-400' : 'text-slate-400'}`}>
          {sub}
        </div>
      )}
    </div>
  )
}

function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

export default function DealerPrincipalDashboard() {
  const [data, setData] = useState<DPData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/dashboard/principal')
      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error ?? 'Failed to load dashboard')
      }
      const json = await res.json()
      setData(json)
      setLastRefreshed(new Date())
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        <span className="ml-3 text-sm text-slate-400">Loading dealership overview…</span>
      </div>
    )
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error || !data) {
    return (
      <div className="rounded-2xl bg-red-50 border border-red-200 p-6 text-center">
        <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" />
        <p className="text-sm font-medium text-red-800">{error ?? 'No data available'}</p>
        <button
          onClick={fetchData}
          className="mt-3 px-4 py-2 rounded-xl bg-red-100 text-red-700 text-sm font-medium hover:bg-red-200 transition-colors"
        >
          Try again
        </button>
      </div>
    )
  }

  const { usage, heatmap, lostReasons, objectionTrends, dealCheckLeaks, trainingRecommendations, teamScores } = data

  // ── Lost reasons chart data ────────────────────────────────────────────────
  const lostChartData = lostReasons
    .filter((r) => r.count30d > 0)
    .slice(0, 8)
    .map((r) => ({
      name: formatReasonLabel(r.reason),
      '30 days': r.count30d,
      '60 days': r.count60d,
      '90 days': r.count90d,
    }))

  // ── Heatmap donut-style data ───────────────────────────────────────────────
  const heatmapData = [
    { name: 'Low',    value: heatmap.lowCount,    colour: '#22c55e' },
    { name: 'Medium', value: heatmap.mediumCount, colour: '#f59e0b' },
    { name: 'High',   value: heatmap.highCount,   colour: '#ef4444' },
  ].filter((d) => d.value > 0)

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Dealership Overview</h1>
          {lastRefreshed && (
            <p className="text-xs text-slate-400 mt-0.5">
              Last updated {lastRefreshed.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* ── KPI cards ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="Save Rate (30 days)"
          value={`${usage.saveRate}%`}
          sub={`${usage.wonCount} won / ${usage.lostCount} lost`}
          icon={<Target className="w-5 h-5" />}
          highlight={usage.saveRate >= 50}
        />
        <KPICard
          label="Coaching Sessions (30d)"
          value={usage.activeSessions30d}
          sub={`${usage.uniqueUsers30d} staff active`}
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <KPICard
          label="Active Leads"
          value={usage.activeCount}
          sub="In the coaching pipeline"
          icon={<Users className="w-5 h-5" />}
        />
        <KPICard
          label="Gone Quiet"
          value={usage.ghostedCount}
          sub="Needs follow-up rescue"
          icon={<Ghost className="w-5 h-5" />}
        />
      </div>

      {/* ── Coaching heatmap summary ────────────────────────────────────────── */}
      <SectionCard
        title="Team Coaching Priority"
        subtitle={`${heatmap.totalStaff} staff members — average score ${heatmap.averageScore}/10`}
      >
        {heatmap.totalStaff === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">
            No coaching priority scores yet. Scores are calculated daily once the team is active.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Horizontal bar breakdown */}
            <div className="flex rounded-xl overflow-hidden h-8">
              {heatmapData.map((d) => (
                <div
                  key={d.name}
                  style={{
                    width: `${(d.value / heatmap.totalStaff) * 100}%`,
                    backgroundColor: d.colour,
                  }}
                  className="flex items-center justify-center"
                  title={`${d.name}: ${d.value}`}
                >
                  {d.value > 0 && (
                    <span className="text-xs font-bold text-white drop-shadow-sm">
                      {d.value}
                    </span>
                  )}
                </div>
              ))}
            </div>
            {/* Legend */}
            <div className="flex gap-4">
              {[
                { label: 'Low support', count: heatmap.lowCount, colour: '#22c55e' },
                { label: 'Medium support', count: heatmap.mediumCount, colour: '#f59e0b' },
                { label: 'High support', count: heatmap.highCount, colour: '#ef4444' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.colour }} />
                  <span className="text-xs text-slate-500">{item.label}: {item.count}</span>
                </div>
              ))}
            </div>
            {/* Intervention alert */}
            {heatmap.interventionCount > 0 && (
              <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl">
                <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <p className="text-sm text-red-700">
                  <strong>{heatmap.interventionCount} team member{heatmap.interventionCount !== 1 ? 's' : ''}</strong>{' '}
                  require immediate manager intervention. Check the Manager Dashboard for details.
                </p>
              </div>
            )}
          </div>
        )}
      </SectionCard>

      {/* ── Lost lead reasons ───────────────────────────────────────────────── */}
      {lostChartData.length > 0 && (
        <SectionCard
          title="Lost Lead Reasons"
          subtitle="From completed lost lead audits — 30 / 60 / 90 day comparison"
        >
          <ResponsiveContainer width="100%" height={Math.max(180, lostChartData.length * 44)}>
            <BarChart
              data={lostChartData}
              layout="vertical"
              margin={{ top: 4, right: 40, bottom: 4, left: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} width={130} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
              />
              <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="30 days" fill="#1e293b" radius={[0, 3, 3, 0]} />
              <Bar dataKey="60 days" fill="#64748b" radius={[0, 3, 3, 0]} />
              <Bar dataKey="90 days" fill="#cbd5e1" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>
      )}

      {/* ── Deal Check: where deals leak ─────────────────────────────────────── */}
      {dealCheckLeaks.length > 0 && (
        <SectionCard
          title="Where Deals Leak (Deal Check)"
          subtitle="The road-to-the-sale step most often missed on lost deals — last 30 days"
        >
          <div className="space-y-2">
            {dealCheckLeaks.slice(0, 8).map((l) => {
              const max = dealCheckLeaks[0].count30d || 1
              return (
                <div key={l.leak} className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 w-40 flex-shrink-0">{l.label}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden">
                    <div
                      className="bg-slate-800 h-4 rounded-full"
                      style={{ width: `${Math.round((l.count30d / max) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-700 tabular-nums w-6 text-right">
                    {l.count30d}
                  </span>
                </div>
              )
            })}
          </div>
        </SectionCard>
      )}

      {/* ── Training recommendations ────────────────────────────────────────── */}
      {trainingRecommendations.length > 0 && (
        <SectionCard
          title="Training Recommendations"
          subtitle="Based on coaching patterns and lost lead analysis"
        >
          <div className="space-y-3">
            {trainingRecommendations.map((rec, idx) => (
              <div
                key={idx}
                className={`flex gap-3 p-4 rounded-xl border ${URGENCY_STYLE[rec.urgency]}`}
              >
                <div className="flex-shrink-0">
                  {rec.urgency === 'immediate' ? (
                    <AlertTriangle className="w-4 h-4 mt-0.5" />
                  ) : (
                    <CheckCircle className="w-4 h-4 mt-0.5" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{rec.area}</p>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white bg-opacity-60 flex-shrink-0">
                      {URGENCY_LABEL[rec.urgency]}
                    </span>
                  </div>
                  <p className="text-xs mt-1 leading-relaxed opacity-80">{rec.description}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* ── Anonymised team scores ──────────────────────────────────────────── */}
      {teamScores.length > 0 && (
        <SectionCard
          title="Team Score Distribution"
          subtitle="Anonymised — see Manager Dashboard for individual details"
        >
          <div className="flex flex-wrap gap-2">
            {teamScores.map((member, idx) => {
              const colour = LEVEL_COLOUR[member.level] ?? '#94a3b8'
              return (
                <div
                  key={idx}
                  className="flex flex-col items-center gap-1 p-3 rounded-xl border border-slate-200 bg-slate-50 min-w-[60px]"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ backgroundColor: colour }}
                  >
                    {member.initials}
                  </div>
                  <span className="text-xs font-medium text-slate-700">{member.score}</span>
                  {member.interventionRequired && (
                    <AlertTriangle className="w-3 h-3 text-red-500" />
                  )}
                </div>
              )
            })}
          </div>
          <p className="text-xs text-slate-400 mt-3">
            Green = low support required · Amber = medium · Red = high
          </p>
        </SectionCard>
      )}
    </div>
  )
}
