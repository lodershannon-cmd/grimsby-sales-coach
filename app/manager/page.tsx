/**
 * Grimsby Sales Coach — Manager dashboard
 *
 * Server component, role-gated. Renders the approval queue plus
 * 7-day stats for the manager's dealership. RLS ensures the manager
 * can only see sessions from their own dealership.
 *
 * Setup: a manager must have profiles.role = 'manager' AND a non-null
 * profiles.dealership_id. See docs/manager-setup.md for the SQL.
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import Header from '@/components/Header'
import ManagerStats from '@/components/manager/ManagerStats'
import ApprovalQueueList from '@/components/manager/ApprovalQueueList'
import ManagerChartsWrapper from '@/components/manager/ManagerChartsWrapper'
import TeamScoresList from '@/components/manager/TeamScoresList'
import HelpTooltip from '@/components/HelpTooltip'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

export const metadata = {
  title: 'Manager dashboard — Grimsby Sales Coach',
}

export default async function ManagerPage() {
  const user = await getSessionUser()

  if (!user) {
    redirect('/sign-in?next=/manager')
  }

  if (user.role !== 'manager' && user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header />
        <main className="max-w-2xl mx-auto px-4 pb-16 pt-10">
          <header className="mb-6">
            <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
              Manager dashboard
            </p>
            <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
              Manager access required
            </h1>
            <p className="text-sm text-gray-600 mt-2 leading-relaxed">
              The manager dashboard is for sales managers and dealer
              principals attached to a dealership. Your account is currently
              configured as staff. If your dealership has signed up for the
              Dealership plan, ask the dealer principal or admin to assign
              you the manager role.
            </p>
          </header>
          <Link
            href="/objection"
            className="inline-block text-sm font-semibold text-brand-navy underline hover:text-brand-navy-dark"
          >
            Use coaching tools →
          </Link>
        </main>
      </div>
    )
  }

  if (!user.dealership_id) {
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header />
        <main className="max-w-2xl mx-auto px-4 pb-16 pt-10">
          <header className="mb-6">
            <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
              Manager dashboard
            </p>
            <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
              No dealership attached yet
            </h1>
            <p className="text-sm text-gray-600 mt-2 leading-relaxed">
              Your manager role is active but you haven&apos;t been attached to
              a dealership yet. Once a dealership is set up and your profile
              is linked, your team&apos;s flagged sessions will appear here.
            </p>
          </header>
          <Link
            href="/objection"
            className="inline-block text-sm font-semibold text-brand-navy underline hover:text-brand-navy-dark"
          >
            Use coaching tools →
          </Link>
        </main>
      </div>
    )
  }

  // Fetch dealership name for the header
  const supabase = await createClient()
  const { data: dealership } = await supabase
    .from('dealerships')
    .select('name')
    .eq('id', user.dealership_id)
    .single()

  const accessClient = await createClient()
  const { data: accessAdminData } = await accessClient.rpc('is_access_admin')
  const isAccessAdmin = accessAdminData === true

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header />
      <main className="max-w-3xl lg:max-w-6xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Manager dashboard
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            {(dealership?.name as string) ?? 'Your dealership'}
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed max-w-2xl">
            Team usage and flagged sessions from the last seven days. Any
            coaching that touches price, finance, warranty, part-exchange,
            delivery, a complaint or policy is flagged here. Salespeople are
            shown by name to sales managers, Transaction Managers and the
            Dealer Principal.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {isAccessAdmin && (
              <Link
                href="/team-access"
                className="font-semibold text-white bg-brand-navy hover:bg-brand-navy-dark rounded-full px-3 py-1 transition-colors"
              >
                Team access →
              </Link>
            )}
            <span className="inline-flex items-center gap-0.5">
              <Link
                href="/manager/templates"
                className="font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors"
              >
                Approved templates →
              </Link>
              <HelpTooltip text="Write reusable wording your team can copy for common situations — follow-ups, objections, complaints, part-exchanges. Your team sees these on their home screen." />
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Link
                href="/manager/rules"
                className="font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors"
              >
                Dealership rules →
              </Link>
              <HelpTooltip text="Write plain-English policies that shape every coaching response for your team. Example: 'We only do part-exchange valuations through the sales manager.'" />
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Link
                href="/manager/themes"
                className="font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors"
              >
                Themes &amp; activity →
              </Link>
              <HelpTooltip text="30-day anonymised breakdown of which workflows your team used most, which objections recur, and how your approval queue is being handled. No customer names." />
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Link
                href="/manager/sessions"
                className="font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors"
              >
                Team sessions →
              </Link>
              <HelpTooltip text="All coaching sessions from your team, most recent first. Filter to 'Flagged only' to see sessions that touched pricing, complaints, finance, or other sensitive topics." />
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Link
                href="/manager/team"
                className="font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors"
              >
                Team &amp; invites →
              </Link>
              <HelpTooltip text="See your team members and invite new staff by email. Invited staff receive a sign-in link and are automatically linked to your dealership." />
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Link
                href="/manager/principal"
                className="font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors"
              >
                Dealership overview →
              </Link>
              <HelpTooltip text="30-day aggregate view for the dealer principal — overall usage, patterns, and team health. No individual staff or customer details." />
            </span>
          </div>
        </header>

        <ManagerStats dealershipId={user.dealership_id} />

        <div className="lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
          <ApprovalQueueList dealershipId={user.dealership_id} />
          <TeamScoresList dealershipId={user.dealership_id} />
        </div>

        <ManagerChartsWrapper dealershipId={user.dealership_id} />

        <div className="mt-8 text-center">
          <Link
            href="/home?view=staff"
            className="text-xs text-brand-navy hover:text-brand-navy-dark underline"
          >
            View as staff member →
          </Link>
        </div>
      </main>
    </div>
  )
}
