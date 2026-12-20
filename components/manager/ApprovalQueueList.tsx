/**
 * Grimsby Sales Coach — Manager dashboard approval queue
 *
 * Server component. Reads coaching_sessions flagged for manager from the
 * dealership, joined with profiles for the staff member's display name.
 * RLS guarantees the manager can only read sessions where dealership_id
 * matches and flagged_for_manager is true.
 */

import { createClient } from '@/lib/supabase/server'
import { CATEGORY_LABELS, SituationCategory } from '@/lib/types'
import ApprovalQueueGroups, {
  type QueueGroup,
} from './ApprovalQueueGroups'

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

type SessionRow = {
  id: string
  user_id: string
  workflow: string
  inputs: Record<string, unknown> | null
  triggers: string[] | null
  created_at: string
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} ${h === 1 ? 'hour' : 'hours'} ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d} ${d === 1 ? 'day' : 'days'} ago`
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
  })
}

function truncate(text: string, max = 160): string {
  if (text.length <= max) return text
  return `${text.slice(0, max).trim()}…`
}

function describeSession(row: SessionRow): {
  primary: string
  scenario: string
} {
  const inputs = row.inputs ?? {}
  // Generic coach
  if (row.workflow === 'general') {
    const cat = inputs.category as SituationCategory | undefined
    return {
      primary: cat ? CATEGORY_LABELS[cat] ?? String(cat) : 'Sales Situation Coach',
      scenario: (inputs.scenario as string) || '',
    }
  }
  // Workflow-specific summaries
  switch (row.workflow) {
    case 'follow_up':
      return {
        primary: `Follow-up — ${String(inputs.stage ?? '').replace(/_/g, ' ')}`,
        scenario: (inputs.notes as string) || (inputs.vehicleInterest as string) || '',
      }
    case 'objection':
      return {
        primary: `Objection — ${String(inputs.objectionType ?? '').replace(/_/g, ' ')}`,
        scenario:
          (inputs.customerWords as string) || (inputs.notes as string) || '',
      }
    case 'complaint':
      return {
        primary: `Complaint — ${String(inputs.complaintType ?? '').replace(/_/g, ' ')}`,
        scenario: (inputs.notes as string) || '',
      }
    case 'habit':
      return {
        primary: `Habit — ${String(inputs.habitArea ?? '').replace(/_/g, ' ')}`,
        scenario: (inputs.challenge as string) || '',
      }
    case 'sales_process':
      return {
        primary: `Sales process — ${String(inputs.stage ?? '').replace(/_/g, ' ')}`,
        scenario: (inputs.context as string) || '',
      }
    case 'practice':
      return {
        primary: `Practice — ${String(inputs.moment ?? '').replace(/_/g, ' ')}`,
        scenario: (inputs.customerScenario as string) || '',
      }
    case 'check_wording':
      return {
        primary: `Check wording — ${String(inputs.draftType ?? '').replace(/_/g, ' ')}`,
        scenario: (inputs.draftText as string) || '',
      }
    default:
      return {
        primary: WORKFLOW_LABELS[row.workflow] ?? row.workflow,
        scenario: '',
      }
  }
}

export default async function ApprovalQueueList({
  dealershipId,
}: {
  dealershipId: string
}) {
  const supabase = await createClient()
  const { data: sessions, error } = await supabase
    .from('coaching_sessions')
    .select('id, user_id, workflow, inputs, triggers, created_at')
    .eq('dealership_id', dealershipId)
    .eq('flagged_for_manager', true)
    .order('created_at', { ascending: false })
    .limit(30)

  if (error) {
    console.error('[ApprovalQueueList] DB read failed', error)
    return (
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Approval queue
        </h2>
        <p className="text-sm text-gray-600">
          Could not load the approval queue right now. Please refresh.
        </p>
      </section>
    )
  }

  const allFlagged = (sessions ?? []) as SessionRow[]

  // Only show what still needs the manager. Once a manager has decided on a
  // session (Reviewed / approved / rewrite / declined) it gets a reviewed_at
  // timestamp in manager_approval_queue — we exclude those here so the queue
  // doesn't grow forever. flagged_for_manager stays true as a permanent marker
  // on the session itself, so this is a read-time filter only — nothing is
  // mutated and the decision history is untouched.
  let rows = allFlagged
  if (allFlagged.length > 0) {
    const { data: decided } = await supabase
      .from('manager_approval_queue')
      .select('session_id')
      .eq('dealership_id', dealershipId)
      .not('reviewed_at', 'is', null)
    const decidedIds = new Set(
      (decided ?? []).map((d) => d.session_id as string),
    )
    rows = allFlagged.filter((r) => !decidedIds.has(r.id))
  }

  if (rows.length === 0) {
    return (
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Approval queue
          </h2>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-5 text-center">
          <p className="text-sm text-gray-600">
            No sessions flagged for manager attention in the last few days.
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Flagged sessions appear here when staff coaching touches pricing,
            finance, warranty, part-exchange, delivery, refund, complaint or
            policy elements.
          </p>
        </div>
      </section>
    )
  }

  // Pull user display names in a single round trip
  const userIds = Array.from(new Set(rows.map((r) => r.user_id)))
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, display_name')
    .in('id', userIds)
  const nameById: Record<string, string> = {}
  for (const p of profiles ?? []) {
    nameById[p.id as string] = (p.display_name as string) ?? 'Team member'
  }

  // Group still-open flagged sessions by rep + situation so repeats collapse
  // into one expandable row (e.g. "Objection — Price too high ×4"). Nothing is
  // hidden — every flagged session is still reachable; this is a display fold
  // only, so what gets flagged is unchanged.
  type GroupAccumulator = QueueGroup & { latestAt: string }
  const groupMap = new Map<string, GroupAccumulator>()
  for (const row of rows) {
    const summary = describeSession(row)
    const name = nameById[row.user_id] ?? 'Team member'
    const key = `${row.user_id}::${summary.primary}`
    let g = groupMap.get(key)
    if (!g) {
      g = {
        key,
        primary: summary.primary,
        name,
        count: 0,
        latestLabel: '',
        latestAt: row.created_at,
        sessions: [],
      }
      groupMap.set(key, g)
    }
    g.count += 1
    if (row.created_at > g.latestAt) g.latestAt = row.created_at
    g.sessions.push({
      id: row.id,
      scenario: summary.scenario ? truncate(summary.scenario) : '',
      timeLabel: timeAgo(row.created_at),
      triggers: (row.triggers ?? []).slice(0, 4).map((t) => t.replace(/_/g, ' ')),
    })
  }
  const groups: QueueGroup[] = Array.from(groupMap.values())
    .map((g) => ({ ...g, latestLabel: timeAgo(g.latestAt) }))
    .sort((a, b) => b.count - a.count || (a.latestAt < b.latestAt ? 1 : -1))
    .map(({ latestAt: _latestAt, ...rest }) => rest)

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Approval queue — {rows.length} flagged
        </h2>
      </div>
      <ApprovalQueueGroups groups={groups} />
    </section>
  )
}
