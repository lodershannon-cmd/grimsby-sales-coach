/**
 * Grimsby Sales Coach — Dealer Principal dashboard page
 *
 * Server component, role-gated to manager + admin.
 * Renders the DealerPrincipalDashboard client component which fetches
 * from /api/dashboard/principal on mount.
 *
 * This page is distinct from /manager (the daily manager view).
 * It is designed for the Dealer Principal / HOB who wants an aggregate
 * view across the whole dealership — not individual approval queues.
 *
 * Access: manager role + non-null dealership_id
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import Header from '@/components/Header'
import DealerPrincipalDashboard from '@/components/DealerPrincipalDashboard'
import { getSessionUser } from '@/lib/auth/session'

export const metadata = {
  title: 'Dealership overview — Grimsby Sales Coach',
}

export default async function PrincipalPage() {
  const user = await getSessionUser()

  if (!user) {
    redirect('/sign-in?next=/manager/principal')
  }

  if (user.role !== 'manager' && user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/manager" backLabel="Dashboard" />
        <main className="max-w-2xl mx-auto px-4 pb-16 pt-10">
          <header className="mb-6">
            <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
              Dealership overview
            </p>
            <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
              Manager access required
            </h1>
            <p className="text-sm text-gray-600 mt-2 leading-relaxed">
              The dealership overview is for sales managers and dealer
              principals. Your account is currently configured as staff.
            </p>
          </header>
          <Link
            href="/home"
            className="inline-block text-sm font-semibold text-brand-navy underline hover:text-brand-navy-dark"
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
        <main className="max-w-2xl mx-auto px-4 pb-16 pt-10">
          <header className="mb-6">
            <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
              Dealership overview
            </p>
            <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
              No dealership attached yet
            </h1>
            <p className="text-sm text-gray-600 mt-2 leading-relaxed">
              Your manager role is active but you haven&apos;t been linked to
              a dealership. Once set up, the full dealership view will appear here.
            </p>
          </header>
          <Link
            href="/home"
            className="inline-block text-sm font-semibold text-brand-navy underline hover:text-brand-navy-dark"
          >
            ← Back to home
          </Link>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/manager" backLabel="Dashboard" />
      <main className="max-w-4xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Dealership overview
          </p>
          <div className="flex items-start justify-between gap-4 mt-1">
            <div>
              <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                Aggregate performance across your dealership. No individual
                customer data — coaching pattern analysis only.
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/manager"
              className="font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors"
            >
              ← Manager dashboard
            </Link>
            <Link
              href="/manager/templates"
              className="font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors"
            >
              Approved templates →
            </Link>
          </div>
        </header>

        <DealerPrincipalDashboard />

        <div className="mt-8 text-center">
          <Link
            href="/manager"
            className="text-xs text-brand-navy hover:text-brand-navy-dark underline"
          >
            ← Back to manager dashboard
          </Link>
        </div>
      </main>
    </div>
  )
}
