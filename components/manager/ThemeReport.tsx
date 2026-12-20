/**
 * Grimsby Sales Coach — Manager themes report
 *
 * Server component. Reads up to 500 recent coaching_sessions for the
 * dealership (last 30 days) plus the manager_approval_queue rows, then
 * renders anonymised aggregations:
 *
 *   - Workflow breakdown (counts + percentages)
 *   - Top objection types
 *   - Top complaint types
 *   - Top categories (generic coach)
 *   - Manager decisions in the period (approved / rewrite / declined / pending)
 *   - Daily activity sparkline
 *
 * Every aggregate is anonymous — no staff names surface here, no
 * customer-related text. This is dealership-level signal.
 */

import { createClient } from '@/lib/supabase/server'
import {
  CATEGORY_LABELS,
  OBJECTION_TYPE_LABELS,
  COMPLAINT_TYPE_LABELS,
  SituationCategory,
  ObjectionType,
  ComplaintType,
} from '@/lib/types'

const WORKFLOW_LABELS: Record<string, string> = {
  general: 'Sales Situation Coach',
  follow_up: 'Follow-up',
  objection: 'Objection',
  complaint: 'Complaint',
  habit: 'Habit',
  sales_process: 'Sales Process',
  practice: 'Practice',
  check_wording: 'Check wording',
  deal_check: 'Deal Check',
}

const DAYS_WINDOW = 30
const ACTIVITY_DAYS_WINDOW = 14

type SessionRow = {
  workflow: string
  inputs: Record<string, unknown> | null
  flagged_for_manager: boolean
  created_at: string
}

type ApprovalRow = {
  status: 'pending' | 'approved' | 'rewrite' | 'declined'
  reviewed_at: string | null
}

function startOfDayUtc(d: Date): Date {
  const x = new Date(d)
  x.setUTCHours(0, 0, 0, 0)
  return x
}

export default async function ThemeReport({
  dealershipId,
}: {
  dealershipId: string
}) {
  const supabase = await createClient()
  const since = new Date(Date.now() - DAYS_WINDOW * 86_400_000).toISOString()

  const [{ data: sessions }, { data: queue }] = await Promise.all([
    supabase
      .from('coaching_sessions')
      .select('workflow, inputs, flagged_for_manager, created_at')
      .eq('dealership_id', dealershipId)
      .gte('created_at', since)
      .limit(500),
    supabase
      .from('manager_approval_queue')
      .select('status, reviewed_at')
      .eq('dealership_id', dealershipId)
      .gte('created_at', since),
  ])

  const rows = (sessions ?? []) as SessionRow[]
  const queueRows = (queue ?? []) as ApprovalRow[]

  const total = rows.length
  const flaggedTotal = rows.filter((r) => r.flagged_for_manager).length

  // Workflow breakdown
  const workflowCounts: Record<string, number> = {}
  for (const r of rows) workflowCounts[r.workflow] = (workflowCounts[r.workflow] ?? 0) + 1
  const workflowList = Object.entries(workflowCounts).sort((a, b) => b[1] - a[1])

  // Top objection types (workflow=objection)
  const objectionCounts: Record<string, number> = {}
  for (const r of rows) {
    if (r.workflow !== 'objection') continue
    const t = r.inputs?.objectionType as string | undefined
    if (!t) continue
    objectionCounts[t] = (objectionCounts[t] ?? 0) + 1
  }
  const objectionList = Object.entries(objectionCounts).sort((a, b) => b[1] - a[1]).slice(0, 6)

  // Top complaint types
  const complaintCounts: Record<string, number> = {}
  for (const r of rows) {
    if (r.workflow !== 'complaint') continue
    const t = r.inputs?.complaintType as string | undefined
    if (!t) continue
    complaintCounts[t] = (complaintCounts[t] ?? 0) + 1
  }
  const complaintList = Object.entries(complaintCounts).sort((a, b) => b[1] - a[1]).slice(0, 6)

  // Top categories (generic coach)
  const categoryCounts: Record<string, number> = {}
  for (const r of rows) {
    if (r.workflow !== 'general') continue
    const c = r.inputs?.category as string | undefined
    if (!c) continue
    categoryCounts[c] = (categoryCounts[c] ?? 0) + 1
  }
  const categoryList = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]).slice(0, 6)

  // Manager decisions in window
  let approved = 0
  let rewrite = 0
  let declined = 0
  let pending = 0
  for (const q of queueRows) {
    if (q.status === 'approved') approved++
    else if (q.status === 'rewrite') rewrite++
    else if (q.status === 'declined') declined++
    else pending++
  }
  const decisionTotal = approved + rewrite + declined + pending

  // Daily activity sparkline (last 14 days)
  const today = startOfDayUtc(new Date())
  const days: { label: string; count: number }[] = []
  for (let i = ACTIVITY_DAYS_WINDOW - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86_400_000)
    const dStart = d.getTime()
    const dEnd = dStart + 86_400_000
    const count = rows.filter((r) => {
      const t = new Date(r.created_at).getTime()
      return t >= dStart && t < dEnd
    }).length
    days.push({
      label: d.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric' }),
      count,
    })
  }
  const maxCount = Math.max(...days.map((d) => d.count), 1)

  return (
    <div className="space-y-6">
      {/* Headline numbers */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Headline label={`Sessions · ${DAYS_WINDOW}d`} value={total} />
        <Headline label="Manager-flagged" value={flaggedTotal} accent="amber" />
        <Headline label="Approved" value={approved} accent="green" />
        <Headline label="Rewrite / decline" value={rewrite + declined} accent="red" />
      </section>

      {/* Daily activity */}
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Activity — last {ACTIVITY_DAYS_WINDOW} days
        </h2>
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
          {total === 0 ? (
            <p className="text-sm text-gray-500 text-center py-2">
              No coaching activity in this window yet.
            </p>
          ) : (
            <div className="flex items-end gap-1.5 h-24">
              {days.map((d, i) => {
                const heightPct = d.count === 0 ? 4 : (d.count / maxCount) * 100
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1" title={`${d.label}: ${d.count}`}>
                    <div
                      className={`w-full rounded-t ${
                        d.count > 0 ? 'bg-brand-navy' : 'bg-gray-200'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                )
              })}
            </div>
          )}
          <div className="flex items-center gap-1.5 mt-2">
            {days.map((d, i) => (
              <div
                key={i}
                className="flex-1 text-[9px] text-gray-400 text-center"
                title={`${d.count} session${d.count === 1 ? '' : 's'}`}
              >
                {d.label.split(' ')[1]}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow breakdown */}
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Workflow usage
        </h2>
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
          {workflowList.length === 0 ? (
            <p className="text-sm text-gray-500 text-center">No workflow activity yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {workflowList.map(([wf, count]) => (
                <BarRow
                  key={wf}
                  label={WORKFLOW_LABELS[wf] ?? wf}
                  count={count}
                  total={total}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Three side-by-side break-downs */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <BreakdownCard
          title="Top objections"
          rows={objectionList.map(([k, v]) => ({
            label: OBJECTION_TYPE_LABELS[k as ObjectionType] ?? humanise(k),
            count: v,
          }))}
        />
        <BreakdownCard
          title="Top complaints"
          rows={complaintList.map(([k, v]) => ({
            label: COMPLAINT_TYPE_LABELS[k as ComplaintType] ?? humanise(k),
            count: v,
          }))}
        />
        <BreakdownCard
          title="Top general categories"
          rows={categoryList.map(([k, v]) => ({
            label: CATEGORY_LABELS[k as SituationCategory] ?? humanise(k),
            count: v,
          }))}
        />
      </section>

      {/* Manager decisions */}
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Manager decisions — last {DAYS_WINDOW} days
        </h2>
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
          {decisionTotal === 0 ? (
            <p className="text-sm text-gray-500 text-center">
              No decisions recorded yet. Visit the approval queue from the
              dashboard to action flagged sessions.
            </p>
          ) : (
            <ul className="space-y-2">
              <DecisionRow label="Approved" count={approved} total={decisionTotal} color="green" />
              <DecisionRow label="Needs rewrite" count={rewrite} total={decisionTotal} color="amber" />
              <DecisionRow label="Declined" count={declined} total={decisionTotal} color="red" />
              <DecisionRow label="Pending" count={pending} total={decisionTotal} color="gray" />
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}

function humanise(s: string): string {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function Headline({
  label,
  value,
  accent,
}: {
  label: string
  value: number
  accent?: 'amber' | 'red' | 'green'
}) {
  const c =
    accent === 'amber'
      ? 'text-amber-700'
      : accent === 'red'
        ? 'text-red-700'
        : accent === 'green'
          ? 'text-green-700'
          : 'text-brand-navy'
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <p className={`text-2xl font-bold mt-1 leading-tight tabular-nums ${c}`}>
        {value}
      </p>
    </div>
  )
}

function BarRow({
  label,
  count,
  total,
}: {
  label: string
  count: number
  total: number
}) {
  const pct = total === 0 ? 0 : Math.round((count / total) * 100)
  return (
    <li>
      <div className="flex items-center justify-between gap-3 mb-1">
        <span className="text-sm text-gray-700">{label}</span>
        <span className="text-xs text-gray-500 tabular-nums">
          {count} <span className="text-gray-400">· {pct}%</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div
          className="h-full bg-brand-navy"
          style={{ width: `${Math.max(pct, 2)}%` }}
        />
      </div>
    </li>
  )
}

function BreakdownCard({
  title,
  rows,
}: {
  title: string
  rows: { label: string; count: number }[]
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="text-xs text-gray-400 italic">No data yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((r) => (
            <li key={r.label} className="flex items-center justify-between gap-3">
              <span className="text-sm text-gray-700 leading-snug">{r.label}</span>
              <span className="text-xs text-gray-500 tabular-nums">{r.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function DecisionRow({
  label,
  count,
  total,
  color,
}: {
  label: string
  count: number
  total: number
  color: 'green' | 'amber' | 'red' | 'gray'
}) {
  const pct = total === 0 ? 0 : Math.round((count / total) * 100)
  const bar =
    color === 'green'
      ? 'bg-green-500'
      : color === 'amber'
        ? 'bg-amber-500'
        : color === 'red'
          ? 'bg-red-500'
          : 'bg-gray-400'
  return (
    <li>
      <div className="flex items-center justify-between gap-3 mb-1">
        <span className="text-sm text-gray-700">{label}</span>
        <span className="text-xs text-gray-500 tabular-nums">
          {count} <span className="text-gray-400">· {pct}%</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div className={`h-full ${bar}`} style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
    </li>
  )
}
