/**
 * Grimsby Sales Coach — Manager session detail page
 *
 * Server component, manager-gated. Displays:
 *   - workflow header + staff name + timestamp
 *   - the session's inputs and full response (workflow-aware)
 *   - manager actions bar (approve / rewrite / decline)
 *
 * RLS double-guards: only sessions where dealership_id matches the
 * manager's profile are visible.
 */

import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import Header from '@/components/Header'
import SessionDetailView from '@/components/manager/SessionDetailView'
import ManagerActionsBar from '@/components/manager/ManagerActionsBar'
import DealCheckManagerPanel from '@/components/manager/DealCheckManagerPanel'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

export const metadata = {
  title: 'Session detail — Grimsby Sales Coach',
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

export default async function ManagerSessionPage({
  params,
}: {
  params: { id: string }
}) {
  const user = await getSessionUser()
  if (!user) redirect(`/sign-in?next=/manager/sessions/${params.id}`)
  if (user.role !== 'manager' && user.role !== 'admin') {
    redirect('/manager')
  }
  if (!user.dealership_id) {
    redirect('/manager')
  }

  const supabase = await createClient()

  const { data: session, error } = await supabase
    .from('coaching_sessions')
    .select('id, user_id, dealership_id, workflow, inputs, response, triggers, flagged_for_manager, created_at')
    .eq('id', params.id)
    .single()

  if (error || !session) notFound()
  if (session.dealership_id !== user.dealership_id) notFound()

  // Pull staff member's display name
  const { data: staffProfile } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', session.user_id)
    .single()

  // Pull existing approval queue decision (if any)
  const { data: queueRow } = await supabase
    .from('manager_approval_queue')
    .select('status, manager_notes')
    .eq('session_id', session.id)
    .maybeSingle()

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/manager/sessions" backLabel="Sessions" />
      <main className="max-w-3xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Session detail
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            {(staffProfile?.display_name as string) ?? 'Team member'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {timeAgo(session.created_at as string)} ·{' '}
            {new Date(session.created_at as string).toLocaleString('en-ZA')}
          </p>
        </header>

        <SessionDetailView
          session={{
            id: session.id as string,
            workflow: session.workflow as string,
            inputs: session.inputs as Record<string, unknown> | null,
            response: session.response as Record<string, unknown> | null,
            triggers: session.triggers as string[] | null,
            flagged_for_manager: session.flagged_for_manager as boolean,
            created_at: session.created_at as string,
          }}
        />

        <div className="mt-6">
          {session.workflow === 'deal_check' ? (
            <DealCheckManagerPanel
              sessionId={session.id as string}
              existingStatus={queueRow?.status as 'pending' | 'approved' | 'rewrite' | 'declined' | null | undefined}
              existingNotes={queueRow?.manager_notes as string | null | undefined}
            />
          ) : (
            <ManagerActionsBar
              sessionId={session.id as string}
              existingStatus={queueRow?.status as 'pending' | 'approved' | 'rewrite' | 'declined' | null | undefined}
              existingNotes={queueRow?.manager_notes as string | null | undefined}
            />
          )}
        </div>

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
