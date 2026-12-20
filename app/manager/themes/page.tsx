/**
 * Grimsby Sales Coach — Manager themes / breakdown report
 *
 * Anonymised dealership-level signal. Reads up to 500 sessions in the
 * last 30 days and renders breakdown cards.
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import Header from '@/components/Header'
import ThemeReport from '@/components/manager/ThemeReport'
import WeeklyReportButton from '@/components/manager/WeeklyReportButton'
import { getSessionUser } from '@/lib/auth/session'

export const metadata = {
  title: 'Themes & activity — Grimsby Sales Coach',
}

export default async function ManagerThemesPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/manager/themes')
  if (user.role !== 'manager' && user.role !== 'admin') redirect('/manager')
  if (!user.dealership_id) redirect('/manager')

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/manager" backLabel="Dashboard" />
      <main className="max-w-3xl lg:max-w-6xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Manager · Themes &amp; activity
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            What your team is dealing with
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed max-w-2xl">
            Dealership-level signal from the last 30 days — never any
            customer details. While your sales execs pay for their own seats this
            stays anonymous; it&apos;s their private coach. When the
            dealership funds the seats it becomes your management tool — the
            same signal, by name, so you know exactly who to help. Use it to
            see which workflows your team is leaning on, the objections and
            complaints that recur, and how you&apos;re acting on the approval
            queue.
          </p>
          <div className="mt-3">
            <WeeklyReportButton />
          </div>
        </header>

        <ThemeReport dealershipId={user.dealership_id} />

        <div className="mt-8 text-center">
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
