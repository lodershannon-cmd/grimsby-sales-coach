/**
 * Grimsby Sales Coach — Home page: Recent coaching summary
 *
 * Server component. Shows a single compact summary row rather than a
 * growing list of session cards. Heavy users shouldn't see a wall of
 * entries on their home screen — the full history is one tap away.
 */

import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'

type SessionRow = {
  id: string
  workflow: string
  inputs: Record<string, string> | null
  flagged_for_manager: boolean
  created_at: string
}

const WORKFLOW_LABELS: Record<string, string> = {
  objection:     'Objection handled',
  follow_up:     'Follow-up written',
  complaint:     'Complaint response',
  sales_process: 'Sales process step',
  check_wording: 'Wording checked',
  practice:      'Greeting practised',
  habit:         'Dealership habit',
  coach:         'Coaching session',
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })
}

function todayCount(rows: SessionRow[]): number {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  return rows.filter(r => new Date(r.created_at) >= startOfDay).length
}

export default async function HomeRecentCoaching() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const { data: sessions, error } = await supabase
    .from('coaching_sessions')
    .select('id, workflow, inputs, flagged_for_manager, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    console.error('[HomeRecentCoaching] DB read failed', error)
    return null
  }

  const rows = (sessions ?? []) as SessionRow[]

  if (rows.length === 0) return null

  const latest = rows[0]
  const latestLabel = WORKFLOW_LABELS[latest.workflow] ?? 'Coaching session'
  const sessionsTodayCount = todayCount(rows)
  const flagged = rows.slice(0, 10).filter(r => r.flagged_for_manager)

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Recent coaching
        </h2>
        <Link
          href="/history"
          className="text-xs text-brand-navy hover:text-brand-navy-dark"
        >
          View all →
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 px-4 py-3 shadow-sm flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-brand-navy">
            {latestLabel}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">
            {timeAgo(latest.created_at)}
            {sessionsTodayCount > 1 && (
              <span className="ml-2 text-gray-400">
                · {sessionsTodayCount} sessions today
              </span>
            )}
            {rows.length > 1 && sessionsTodayCount <= 1 && (
              <span className="ml-2 text-gray-400">
                · {rows.length} total sessions
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {flagged.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-red-700 bg-red-50 border border-red-200 rounded-full px-2 py-0.5">
              <AlertTriangle className="w-3 h-3" />
              {flagged.length} flagged
            </span>
          )}
          <Link
            href="/history"
            className="text-xs text-gray-400 hover:text-brand-navy"
          >
            →
          </Link>
        </div>
      </div>
    </section>
  )
}
