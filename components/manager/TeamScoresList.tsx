/**
 * Grimsby Sales Coach — Team coaching priority scores
 *
 * Server component. Reads coaching_priority_scores joined with profiles
 * for the manager's dealership and renders a ranked list.
 *
 * Shown on the manager dashboard below ManagerStats.
 * Only visible to managers and admins — never shown to staff.
 *
 * LANGUAGE RULES (non-negotiable):
 *   Never say "weak", "poor", "bad", "failing", "underperforming".
 *   Always: "coaching priority", "support required", "development focus".
 *
 * Privacy:
 *   - Score breakdown shown to manager only for transparency.
 *   - recommended_action is auto-generated text — no customer PII.
 *   - Staff members are never shown their own score.
 */

import { AlertTriangle, TrendingUp } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'

const LEVEL_META: Record<
  string,
  { label: string; bg: string; text: string; border: string; bar: string }
> = {
  low: {
    label: 'Low support required',
    bg: 'bg-green-50',
    text: 'text-green-700',
    border: 'border-green-200',
    bar: 'bg-green-400',
  },
  medium: {
    label: 'Medium support required',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    bar: 'bg-amber-400',
  },
  high: {
    label: 'High support required',
    bg: 'bg-red-50',
    text: 'text-red-700',
    border: 'border-red-200',
    bar: 'bg-red-500',
  },
}

// Breakdown labels — readable without shaming language
const BREAKDOWN_LABELS: Record<string, string> = {
  score_lost_leads: 'Lost leads',
  score_repeated_category: 'Repeated situations',
  score_ghosted_leads: 'Ghosted leads',
  score_overdue_followups: 'Overdue follow-ups',
  score_advice_not_used: 'Advice not applied',
  score_manager_flags: 'Manager flags',
  score_unresolved_records: 'Unresolved records',
  score_low_usage_high_loss: 'Low coaching / high loss',
}

type ScoreRow = {
  user_id: string
  display_name: string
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

function ScoreBar({ score }: { score: number }) {
  // Cap visual at 10 for bar proportion
  const pct = Math.min(100, Math.round((score / 10) * 100))
  const colour =
    score >= 8 ? 'bg-red-500' : score >= 4 ? 'bg-amber-400' : 'bg-green-400'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${colour} transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[11px] font-bold text-gray-700 w-5 text-right">
        {score}
      </span>
    </div>
  )
}

export default async function TeamScoresList({
  dealershipId,
}: {
  dealershipId: string
}) {
  const supabase = await createClient()

  // Fetch scores
  const { data: rawScores, error } = await supabase
    .from('coaching_priority_scores')
    .select(
      `user_id, score, level, recommended_action, intervention_required,
       calculated_at, score_lost_leads, score_repeated_category,
       score_ghosted_leads, score_overdue_followups, score_advice_not_used,
       score_manager_flags, score_unresolved_records, score_low_usage_high_loss`
    )
    .eq('dealership_id', dealershipId)
    .order('score', { ascending: false })

  if (error) {
    console.error('[TeamScoresList] DB read failed', error)
    return null // soft fail — don't break the dashboard
  }

  if (!rawScores || rawScores.length === 0) {
    return (
      <section className="mb-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Team coaching priority
        </h2>
        <div className="bg-white rounded-xl border border-gray-100 p-5 text-center">
          <TrendingUp className="w-6 h-6 text-gray-300 mx-auto mb-2" />
          <p className="text-sm text-gray-600">
            No coaching priority scores yet.
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Scores are calculated from lead outcomes, follow-up patterns, and
            session data. They appear once team members start recording
            outcomes.
          </p>
        </div>
      </section>
    )
  }

  // Resolve display names
  const userIds = rawScores.map((r) => r.user_id as string)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, display_name, role')
    .in('id', userIds)

  const profileById: Record<string, { display_name: string; role: string }> =
    {}
  for (const p of profiles ?? []) {
    profileById[p.id as string] = {
      display_name: (p.display_name as string) ?? 'Team member',
      role: (p.role as string) ?? 'staff',
    }
  }

  // Filter out managers/admins and build typed rows
  const scores: ScoreRow[] = []
  for (const r of rawScores) {
    const uid = r.user_id as string
    const profile = profileById[uid]
    if (profile?.role === 'manager' || profile?.role === 'admin') continue
    scores.push({
      user_id: uid,
      display_name: profile?.display_name ?? 'Team member',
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

  if (scores.length === 0) return null

  const highCount = scores.filter((s) => s.level === 'high').length
  const interventionCount = scores.filter((s) => s.intervention_required).length

  return (
    <section className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Team coaching priority
        </h2>
        {interventionCount > 0 && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-red-700 bg-red-50 border border-red-200 rounded-full px-2 py-0.5">
            <AlertTriangle className="w-3 h-3" />
            {interventionCount} need{interventionCount === 1 ? 's' : ''}{' '}
            intervention
          </span>
        )}
      </div>

      {highCount > 0 && (
        <div className="mb-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <p className="text-sm text-amber-800">
            <span className="font-semibold">{highCount}</span> team member
            {highCount === 1 ? '' : 's'} currently{' '}
            {highCount === 1 ? 'shows' : 'show'} a high coaching priority.
            Review the recommended actions below and consider a 1-to-1
            this week.
          </p>
        </div>
      )}

      <ul className="space-y-2">
        {scores.map((row) => {
          const meta = LEVEL_META[row.level] ?? LEVEL_META.low
          // Non-zero breakdown items only
          const breakdownItems = Object.entries(BREAKDOWN_LABELS)
            .map(([key, label]) => ({
              label,
              value: row[key as keyof ScoreRow] as number,
            }))
            .filter((b) => b.value > 0)
            .sort((a, b) => b.value - a.value)

          return (
            <li key={row.user_id}>
              <details className="group">
                <summary
                  className={`list-none cursor-pointer rounded-xl border p-4 shadow-sm transition-colors ${meta.bg} ${meta.border}`}
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      {row.intervention_required && (
                        <AlertTriangle className={`w-3.5 h-3.5 flex-shrink-0 ${meta.text}`} />
                      )}
                      <span className="text-sm font-semibold text-brand-navy truncate">
                        {row.display_name}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide border rounded-full px-2 py-0.5 flex-shrink-0 ${meta.bg} ${meta.text} ${meta.border}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <ScoreBar score={row.score} />

                  <p className="text-[10px] text-gray-500 mt-1.5 group-open:hidden">
                    Click to see breakdown and recommended action
                  </p>
                </summary>

                {/* Expanded breakdown */}
                <div className={`rounded-b-xl border-x border-b px-4 py-3 -mt-1 ${meta.border} bg-white`}>
                  {row.recommended_action && (
                    <div className="mb-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
                        Recommended action
                      </p>
                      <p className="text-sm text-gray-800 leading-relaxed">
                        {row.recommended_action}
                      </p>
                    </div>
                  )}

                  {breakdownItems.length > 0 && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-2">
                        Score breakdown (manager view only)
                      </p>
                      <ul className="space-y-1.5">
                        {breakdownItems.map((b) => (
                          <li
                            key={b.label}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="text-gray-600">{b.label}</span>
                            <span className="font-semibold text-gray-800 ml-3">
                              +{b.value}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="mt-3 text-[10px] text-gray-400">
                    Last calculated:{' '}
                    {row.calculated_at
                      ? new Date(row.calculated_at).toLocaleDateString(
                          'en-ZA',
                          { day: 'numeric', month: 'short', year: 'numeric' }
                        )
                      : '—'}
                    . Score not visible to staff.
                  </p>
                </div>
              </details>
            </li>
          )
        })}
      </ul>

      <p className="mt-2 text-[10px] text-gray-400 text-right">
        Scores recalculated daily. No customer information is used.
      </p>
    </section>
  )
}
