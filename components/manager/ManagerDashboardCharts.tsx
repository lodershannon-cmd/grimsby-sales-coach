'use client'

/**
 * Grimsby Sales Coach — Manager Dashboard Charts
 *
 * Recharts visualisations added to the existing Manager Dashboard.
 * This component is a PURE ADDITION — it does NOT replace or modify
 * any existing manager dashboard components.
 *
 * Import and render alongside the existing manager dashboard content.
 *
 * Charts included:
 *   1. OutcomeTrendChart   — won/lost/active over the last 30 days
 *   2. TopObjectionsChart  — horizontal bar, top 8 situation categories
 *   3. TeamHeatmap         — coaching priority score per team member
 *   4. AtRiskAlerts        — intervention-required cards
 *
 * UK GDPR: No customer PII. No sales executive full names in DP-visible contexts.
 *        Manager view shows full team names (manager knows their team).
 */

import React, { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, Cell,
} from 'recharts'
import { AlertTriangle, TrendingUp, TrendingDown, Minus, Loader2 } from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// Types (matching the dashboard/manager API response)
// ─────────────────────────────────────────────────────────────────────────────

interface OutcomeDataPoint {
  date: string
  won: number
  lost: number
  active: number
}

interface ObjectionDataPoint {
  category: string
  count: number
  percentOfTotal: number
}

interface TeamScoreRow {
  userId: string
  fullName: string
  score: number
  level: string
  interventionRequired: boolean
  recommendedAction: string
}

interface ManagerDashboardChartsProps {
  outcomeTrend?: OutcomeDataPoint[]
  objectionTrends?: ObjectionDataPoint[]
  teamScores?: TeamScoreRow[]
  loading?: boolean
}

// ─────────────────────────────────────────────────────────────────────────────
// Colour helpers
// ─────────────────────────────────────────────────────────────────────────────

const LEVEL_COLOUR: Record<string, string> = {
  low_support_required:    '#22c55e',
  medium_support_required: '#f59e0b',
  high_support_required:   '#ef4444',
}

const LEVEL_BG: Record<string, string> = {
  low_support_required:    'bg-green-50 border-green-200',
  medium_support_required: 'bg-amber-50 border-amber-200',
  high_support_required:   'bg-red-50 border-red-200',
}

const LEVEL_TEXT: Record<string, string> = {
  low_support_required:    'text-green-700',
  medium_support_required: 'text-amber-700',
  high_support_required:   'text-red-700',
}

const LEVEL_LABEL: Record<string, string> = {
  low_support_required:    'Low',
  medium_support_required: 'Medium',
  high_support_required:   'High',
}

const CATEGORY_LABELS: Record<string, string> = {
  price_objection: 'Price Objection',
  finance: 'Finance',
  trade_in: 'Trade-In',
  follow_up: 'Follow-Up',
  competitor: 'Competitor',
  delivery: 'Delivery',
  complaint: 'Complaint',
  general: 'General',
  objection: 'Objection',
  habit: 'Habit / Discipline',
  sales_process: 'Sales Process',
  practice: 'Practice / Role-Play',
  check_wording: 'Wording Check',
}

function formatCategory(cat: string): string {
  return CATEGORY_LABELS[cat] ?? cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function ChartCard({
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

// ─── 1. Outcome trend line chart ─────────────────────────────────────────────

function OutcomeTrendChart({ data }: { data: OutcomeDataPoint[] }) {
  if (!data?.length) {
    return (
      <ChartCard title="Lead Outcome Trend" subtitle="Last 30 days">
        <p className="text-sm text-slate-400 text-center py-8">
          No outcome data yet. Complete some lead save records to see the trend.
        </p>
      </ChartCard>
    )
  }

  return (
    <ChartCard title="Lead Outcome Trend" subtitle="Last 30 days — by day">
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            tickFormatter={(val: string) => {
              const d = new Date(val)
              return `${d.getDate()}/${d.getMonth() + 1}`
            }}
          />
          <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
            labelFormatter={(val) => new Date(String(val)).toLocaleDateString('en-ZA')}
          />
          <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
          <Line type="monotone" dataKey="won"  stroke="#22c55e" strokeWidth={2} dot={false} name="Won"    />
          <Line type="monotone" dataKey="lost" stroke="#ef4444" strokeWidth={2} dot={false} name="Lost"   />
          <Line type="monotone" dataKey="active" stroke="#3b82f6" strokeWidth={1.5} dot={false} name="Active" strokeDasharray="4 2" />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

// ─── 2. Top objections horizontal bar ────────────────────────────────────────

function TopObjectionsChart({ data }: { data: ObjectionDataPoint[] }) {
  const top8 = (data ?? []).slice(0, 8)

  if (!top8.length) {
    return (
      <ChartCard title="Top Coaching Situations" subtitle="Last 30 days">
        <p className="text-sm text-slate-400 text-center py-8">
          No coaching sessions yet. Situations will appear here as the team uses Grimsby Sales Coach.
        </p>
      </ChartCard>
    )
  }

  const chartData = top8.map((d) => ({
    name: formatCategory(d.category),
    count: d.count,
    pct: d.percentOfTotal,
  }))

  return (
    <ChartCard title="Top Coaching Situations" subtitle="Last 30 days — by frequency">
      <ResponsiveContainer width="100%" height={Math.max(180, top8.length * 36)}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: 40, bottom: 4, left: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} width={120} />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            formatter={((val: number, _name: string, props: any) => [
              `${val} session${val !== 1 ? 's' : ''} (${props?.payload?.pct ?? 0}%)`,
              'Count',
            ]) as any}
          />
          <Bar dataKey="count" radius={[0, 4, 4, 0]}>
            {chartData.map((_, idx) => (
              <Cell
                key={idx}
                fill={idx === 0 ? '#1e293b' : idx < 3 ? '#475569' : '#94a3b8'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

// ─── 3. Team heatmap (score cards) ───────────────────────────────────────────

function TeamHeatmap({ teamScores }: { teamScores: TeamScoreRow[] }) {
  if (!teamScores?.length) {
    return (
      <ChartCard title="Team Coaching Priority" subtitle="Updated daily">
        <p className="text-sm text-slate-400 text-center py-8">
          Coaching priority scores will appear here once the team starts using Grimsby Sales Coach.
        </p>
      </ChartCard>
    )
  }

  // Sort: intervention required first, then by score descending
  const sorted = [...teamScores].sort((a, b) => {
    if (a.interventionRequired && !b.interventionRequired) return -1
    if (!a.interventionRequired && b.interventionRequired) return 1
    return b.score - a.score
  })

  return (
    <ChartCard
      title="Team Coaching Priority"
      subtitle="Updated daily — sorted by support level"
    >
      <div className="space-y-2">
        {sorted.map((member) => {
          const colour = LEVEL_COLOUR[member.level] ?? '#94a3b8'
          const bgClass = LEVEL_BG[member.level] ?? 'bg-slate-50 border-slate-200'
          const textClass = LEVEL_TEXT[member.level] ?? 'text-slate-600'
          const label = LEVEL_LABEL[member.level] ?? member.level

          return (
            <div
              key={member.userId}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border ${bgClass}`}
            >
              {/* Score bar */}
              <div className="flex-shrink-0 w-10 text-right">
                <span className={`text-base font-bold ${textClass}`}>
                  {member.score}
                </span>
              </div>
              {/* Visual bar */}
              <div className="flex-shrink-0 w-20 bg-white rounded-full h-2 border border-slate-200">
                <div
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, (member.score / 10) * 100)}%`,
                    backgroundColor: colour,
                  }}
                />
              </div>
              {/* Name + level */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-900 truncate">
                    {member.fullName}
                  </span>
                  {member.interventionRequired && (
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                  )}
                </div>
                <span className={`text-xs ${textClass}`}>{label} support required</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-4 pt-3 border-t border-slate-100">
        {Object.entries(LEVEL_LABEL).map(([level, label]) => (
          <div key={level} className="flex items-center gap-1.5">
            <div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: LEVEL_COLOUR[level] }}
            />
            <span className="text-xs text-slate-500">{label}</span>
          </div>
        ))}
      </div>
    </ChartCard>
  )
}

// ─── 4. At-risk deal alerts ────────────────────────────────────────────────────

function AtRiskAlerts({ teamScores }: { teamScores: TeamScoreRow[] }) {
  const atRisk = (teamScores ?? []).filter((m) => m.interventionRequired)

  if (!atRisk.length) {
    return (
      <ChartCard title="Intervention Alerts" subtitle="Team members requiring immediate attention">
        <div className="flex items-center gap-2 py-4 text-green-600">
          <TrendingUp className="w-5 h-5" />
          <span className="text-sm font-medium">No interventions required — team is in good shape.</span>
        </div>
      </ChartCard>
    )
  }

  return (
    <ChartCard
      title={`Intervention Alerts (${atRisk.length})`}
      subtitle="Requires your attention this week"
    >
      <div className="space-y-3">
        {atRisk.map((member) => (
          <div
            key={member.userId}
            className="flex gap-3 p-3 bg-red-50 border border-red-200 rounded-xl"
          >
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-800">{member.fullName}</p>
              <p className="text-xs text-red-700 mt-0.5 leading-relaxed">
                {member.recommendedAction || 'Schedule a one-on-one coaching conversation this week.'}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-xs text-red-600 font-medium">
                  Score: {member.score}/10+
                </span>
                <span className="text-xs text-red-400">·</span>
                <span className="text-xs text-red-600">High support required</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </ChartCard>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────

export default function ManagerDashboardCharts({
  outcomeTrend = [],
  objectionTrends = [],
  teamScores = [],
  loading = false,
}: ManagerDashboardChartsProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        <span className="ml-3 text-sm text-slate-400">Loading dashboard data…</span>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Intervention alerts always first */}
      <AtRiskAlerts teamScores={teamScores} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <OutcomeTrendChart data={outcomeTrend} />
        <TopObjectionsChart data={objectionTrends} />
      </div>

      <TeamHeatmap teamScores={teamScores} />
    </div>
  )
}

// Named exports for individual use
export { OutcomeTrendChart, TopObjectionsChart, TeamHeatmap, AtRiskAlerts }
