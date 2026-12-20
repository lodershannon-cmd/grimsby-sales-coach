/**
 * Grimsby Sales Coach — Manager dashboard stats strip
 *
 * Server component. Pulls anonymised aggregates from coaching_sessions for
 * the current manager's dealership: total sessions this week, sessions
 * flagged for manager, top categories, top workflows.
 */

import { createClient } from '@/lib/supabase/server'
import { CATEGORY_LABELS, SituationCategory } from '@/lib/types'

const WORKFLOW_LABELS: Record<string, string> = {
  general: 'Sales Situation Coach',
  follow_up: 'Follow-up',
  objection: 'Objection',
  complaint: 'Complaint',
  habit: 'Habit',
  sales_process: 'Sales Process',
  practice: 'Practice',
  check_wording: 'Check wording',
}

export default async function ManagerStats({
  dealershipId,
}: {
  dealershipId: string
}) {
  const supabase = await createClient()

  // Last 7 days window
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const { data: sessions } = await supabase
    .from('coaching_sessions')
    .select('id, workflow, flagged_for_manager, inputs, created_at')
    .eq('dealership_id', dealershipId)
    .gte('created_at', since)

  const rows = sessions ?? []
  const total = rows.length
  const flagged = rows.filter((r) => r.flagged_for_manager).length

  const workflowCounts: Record<string, number> = {}
  const categoryCounts: Record<string, number> = {}
  for (const r of rows) {
    const wf = (r.workflow as string) || 'general'
    workflowCounts[wf] = (workflowCounts[wf] ?? 0) + 1
    const inputs = (r.inputs as Record<string, unknown> | null) ?? null
    const cat = (inputs?.category as string | undefined) ?? null
    if (cat) categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1
  }

  const topWorkflows = Object.entries(workflowCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)

  return (
    <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      <StatCard label="Sessions (7 days)" value={total} />
      <StatCard label="Manager-flagged" value={flagged} accent="amber" />
      <StatCard
        label="Top workflow"
        value={
          topWorkflows[0]
            ? WORKFLOW_LABELS[topWorkflows[0][0]] ?? topWorkflows[0][0]
            : '—'
        }
        valueClass="text-base"
      />
      <StatCard
        label="Top category"
        value={
          topCategories[0]
            ? CATEGORY_LABELS[topCategories[0][0] as SituationCategory] ??
              topCategories[0][0]
            : '—'
        }
        valueClass="text-base"
      />
    </section>
  )
}

function StatCard({
  label,
  value,
  accent,
  valueClass,
}: {
  label: string
  value: number | string
  accent?: 'amber' | 'red'
  valueClass?: string
}) {
  const accentClass =
    accent === 'amber'
      ? 'text-amber-700'
      : accent === 'red'
        ? 'text-red-700'
        : 'text-brand-navy'
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <p className={`font-bold mt-1 leading-tight ${valueClass ?? 'text-2xl'} ${accentClass}`}>
        {value}
      </p>
    </div>
  )
}
