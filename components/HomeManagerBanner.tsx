/**
 * Grimsby Sales Coach — HomeManagerBanner
 *
 * Server component. Shown only to manager and admin users at the top of
 * the /home page. Pulls 7-day team stats from coaching_sessions for a
 * quick glance, then links to the full manager dashboard.
 *
 * If dealership_id is null the banner still renders but without stats —
 * the manager has role=manager but hasn't been fully scoped to a
 * dealership yet (possible during setup).
 *
 * Privacy: only anonymised aggregates are shown — no staff names, no
 * customer details, no individual session content.
 */

import Link from 'next/link'
import { BarChart2, AlertCircle, ChevronRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'

interface Props {
  dealershipId: string | null
  dealershipName: string | null
  jobTitle: string | null
}

export default async function HomeManagerBanner({
  dealershipId,
  dealershipName,
  jobTitle,
}: Props) {
  let sessions7d = 0
  let flagged7d = 0
  let pendingApprovals = 0

  if (dealershipId) {
    const supabase = await createClient()
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

    const { data: sessions } = await supabase
      .from('coaching_sessions')
      .select('id, flagged_for_manager')
      .eq('dealership_id', dealershipId)
      .gte('created_at', since)

    const rows = sessions ?? []
    sessions7d = rows.length
    flagged7d = rows.filter((r) => r.flagged_for_manager).length

    // Pending approvals from manager_approval_queue
    const { count } = await supabase
      .from('manager_approval_queue')
      .select('id', { count: 'exact', head: true })
      .eq('dealership_id', dealershipId)
      .eq('status', 'pending')

    pendingApprovals = count ?? 0
  }

  const roleLabel =
    jobTitle === 'dealer_principal'
      ? 'Dealer Principal'
      : jobTitle === 'sales_manager'
        ? 'Sales Manager'
        : jobTitle === 'transaction_manager'
          ? 'Transaction Manager'
          : 'Manager'

  return (
    <section className="mb-5 bg-brand-navy rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-200 uppercase tracking-wide">
              {roleLabel} view
            </p>
            <p className="font-bold text-white text-base leading-tight mt-0.5">
              {dealershipName ?? 'Your dealership'}
            </p>
          </div>
          <BarChart2 className="w-6 h-6 text-blue-300" />
        </div>
      </div>

      {/* Stats strip */}
      {dealershipId ? (
        <div className="grid grid-cols-3 border-t border-white/10">
          <div className="px-4 py-3 border-r border-white/10 text-center">
            <p className="text-2xl font-bold text-white">{sessions7d}</p>
            <p className="text-[10px] text-blue-300 leading-tight mt-0.5">
              Sessions<br />this week
            </p>
          </div>
          <div className="px-4 py-3 border-r border-white/10 text-center">
            <p
              className={`text-2xl font-bold ${
                flagged7d > 0 ? 'text-amber-300' : 'text-white'
              }`}
            >
              {flagged7d}
            </p>
            <p className="text-[10px] text-blue-300 leading-tight mt-0.5">
              Manager-<br />flagged
            </p>
          </div>
          <div className="px-4 py-3 text-center">
            <p
              className={`text-2xl font-bold ${
                pendingApprovals > 0 ? 'text-amber-300' : 'text-white'
              }`}
            >
              {pendingApprovals}
            </p>
            <p className="text-[10px] text-blue-300 leading-tight mt-0.5">
              Pending<br />approvals
            </p>
          </div>
        </div>
      ) : (
        <div className="border-t border-white/10 px-4 py-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-200 leading-relaxed">
              Your account isn&apos;t linked to a dealership yet. Team stats
              and approvals will appear once your dealership is set up.
            </p>
          </div>
        </div>
      )}

      {/* CTA */}
      <div className="border-t border-white/10 px-4 py-3">
        <Link
          href="/manager"
          className="flex items-center justify-between group"
        >
          <span className="text-sm font-bold text-white group-hover:text-blue-200 transition-colors">
            Open manager dashboard
          </span>
          <ChevronRight className="w-4 h-4 text-blue-300 group-hover:text-white transition-colors" />
        </Link>
      </div>
    </section>
  )
}
