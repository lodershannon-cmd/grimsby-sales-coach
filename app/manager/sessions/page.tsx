/**
 * Grimsby Sales Coach — Manager sessions list
 *
 * Server component. Lists coaching sessions for the manager's dealership,
 * most recent first. Supports a ?flagged=1 URL param to show only sessions
 * flagged for manager attention.
 *
 * Route: /manager/sessions
 * Detail: /manager/sessions/[id]
 *
 * Privacy: no customer PII displayed — sessions only show anonymised
 * staff-member names, workflow type, and the scenario/inputs they typed.
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertTriangle } from 'lucide-react'
import Header from '@/components/Header'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { CATEGORY_LABELS, SituationCategory } from '@/lib/types'

export const metadata = {
  title: 'Team sessions — Grimsby Sales Coach',
}

const WORKFLOW_LABELS: Record<string, string> = {
  general: 'Sales Situation Coach',
  follow_up: 'Follow-up',
  objection: 'Objection',
  complaint: 'Complaint',
  habit: 'Habit',
  sales_process: 'Sales Process',
  practice: 'Practice',
  check_wording: 'Check wording',
  deal_check: 'Deal Check (lost deal)',
}

type SessionRow = {
  id: string
  user_id: string
  workflow: string
  inputs: Record<string, unknown> | null
  triggers: string[] | null
  flagged_for_manager: boolean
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
    year: 'numeric',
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
  if (row.workflow === 'general') {
    const cat = inputs.category as SituationCategory | undefined
    return {
      primary: cat
        ? (CATEGORY_LABELS[cat] ?? String(cat))
        : 'Sales Situation Coach',
      scenario: (inputs.scenario as string) || '',
    }
  }
  switch (row.workflow) {
    case 'follow_up':
      return {
        primary: `Follow-up — ${String(inputs.stage ?? '').replace(/_/g, ' ')}`,
        scenario:
          (inputs.notes as string) || (inputs.vehicleInterest as string) || '',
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
    case 'deal_check':
      return {
        primary: 'Deal check — lost deal',
        scenario: '',
      }
    default:
      return {
        primary: WORKFLOW_LABELS[row.workflow] ?? row.workflow,
        scenario: '',
      }
  }
}

export default async function ManagerSessionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const user = await getSessionUser()

  if (!user) {
    redirect('/sign-in?next=/manager/sessions')
  }

  if (user.role !== 'manager' && user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/manager" backLabel="Dashboard" />
        <main className="max-w-3xl mx-auto px-4 pb-16 pt-10">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Team sessions
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Manager access required
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            This page is only available to managers and admins.
          </p>
          <Link
            href="/home"
            className="inline-block mt-4 text-sm font-semibold text-brand-navy underline hover:text-brand-navy-dark"
          >
            ← Back to home
          </Link>
        </main>
      </div>
    )
  }

  if (!user.dealership_id) {
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/manager" backLabel="Dashboard" />
        <main className="max-w-3xl mx-auto px-4 pb-16 pt-10">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Team sessions
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            No dealership attached
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            Your manager account isn&apos;t linked to a dealership yet. Ask
            your admin to complete the setup.
          </p>
          <Link
            href="/manager"
            className="inline-block mt-4 text-sm font-semibold text-brand-navy underline hover:text-brand-navy-dark"
          >
            ← Back to dashboard
          </Link>
        </main>
      </div>
    )
  }

  // Resolve search params (Next.js 15 async API)
  const params = await searchParams
  const flaggedOnly = params.flagged === '1'

  const supabase = await createClient()

  let query = supabase
    .from('coaching_sessions')
    .select(
      'id, user_id, workflow, inputs, triggers, flagged_for_manager, created_at'
    )
    .eq('dealership_id', user.dealership_id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (flaggedOnly) {
    query = query.eq('flagged_for_manager', true)
  }

  const { data: sessions, error } = await query

  if (error) {
    console.error('[ManagerSessionsPage] DB read failed', error)
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/manager" backLabel="Dashboard" />
        <main className="max-w-3xl mx-auto px-4 pb-16 pt-10">
          <p className="text-sm text-gray-600">
            Could not load sessions right now. Please try again later.
          </p>
        </main>
      </div>
    )
  }

  const rows = (sessions ?? []) as SessionRow[]

  // Resolve display names in one round trip
  const userIds = Array.from(new Set(rows.map((r) => r.user_id)))
  const nameById: Record<string, string> = {}
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', userIds)
    for (const p of profiles ?? []) {
      nameById[p.id as string] = (p.display_name as string) ?? 'Team member'
    }
  }

  const flaggedCount = rows.filter((r) => r.flagged_for_manager).length

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/manager" backLabel="Dashboard" />
      <main className="max-w-3xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Manager dashboard
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Team sessions
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            {flaggedOnly
              ? 'Showing flagged sessions only. No customer PII is displayed.'
              : 'Most recent 50 sessions from your team. No customer PII is displayed.'}
          </p>

          {/* Filter toggle */}
          <div className="mt-3 flex items-center gap-2">
            <Link
              href="/manager/sessions"
              className={`text-xs font-semibold px-3 py-1 rounded-full border transition-colors ${
                !flaggedOnly
                  ? 'bg-brand-navy text-white border-brand-navy'
                  : 'text-brand-navy border-brand-navy/30 hover:border-brand-navy/60'
              }`}
            >
              All sessions
            </Link>
            <Link
              href="/manager/sessions?flagged=1"
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border transition-colors ${
                flaggedOnly
                  ? 'bg-red-600 text-white border-red-600'
                  : 'text-red-700 border-red-200 hover:border-red-400'
              }`}
            >
              <AlertTriangle className="w-3 h-3" />
              Flagged only
              {flaggedCount > 0 && !flaggedOnly && (
                <span className="ml-0.5 bg-red-100 text-red-700 rounded-full px-1.5 text-[10px]">
                  {flaggedCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        {rows.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-6 text-center">
            <p className="text-sm text-gray-600">
              {flaggedOnly
                ? 'No flagged sessions found.'
                : 'No sessions from your team yet.'}
            </p>
            {flaggedOnly && (
              <Link
                href="/manager/sessions"
                className="inline-block mt-3 text-xs font-semibold text-brand-navy underline hover:text-brand-navy-dark"
              >
                View all sessions →
              </Link>
            )}
          </div>
        ) : (
          <>
            <p className="text-xs text-gray-400 mb-2">
              {rows.length} session{rows.length === 1 ? '' : 's'}
              {flaggedOnly ? ' flagged' : ''}
            </p>
            <ul className="space-y-2">
              {rows.map((row) => {
                const summary = describeSession(row)
                const staffName = nameById[row.user_id] ?? 'Team member'
                return (
                  <li key={row.id}>
                    <Link
                      href={`/manager/sessions/${row.id}`}
                      className="block bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md hover:border-brand-navy/20 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3 mb-1">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-brand-navy uppercase tracking-wide">
                            {summary.primary}
                          </p>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {staffName}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {row.flagged_for_manager && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-red-700 bg-red-50 border border-red-200 rounded-full px-2 py-0.5">
                              <AlertTriangle className="w-3 h-3" />
                              Flagged
                            </span>
                          )}
                          <span className="text-[10px] text-gray-400">
                            {timeAgo(row.created_at)}
                          </span>
                        </div>
                      </div>

                      {summary.scenario && (
                        <p className="text-sm text-gray-700 leading-relaxed mt-1">
                          {truncate(summary.scenario)}
                        </p>
                      )}

                      {/* Trigger chips + open caret */}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 justify-between">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {row.triggers?.slice(0, 4).map((t) => (
                            <span
                              key={t}
                              className="inline-flex items-center text-[10px] font-medium uppercase tracking-wide text-gray-600 bg-gray-100 border border-gray-200 rounded px-1.5 py-0.5"
                            >
                              {t.replace(/_/g, ' ')}
                            </span>
                          ))}
                        </div>
                        <span className="text-[11px] text-brand-navy font-semibold">
                          Open →
                        </span>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/manager"
            className="text-xs text-brand-navy hover:text-brand-navy-dark underline"
          >
            ← Back to dashboard
          </Link>
        </div>
      </main>
    </div>
  )
}
