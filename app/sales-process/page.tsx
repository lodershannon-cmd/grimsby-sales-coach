/**
 * Grimsby Sales Coach — Sales Process workflow page
 *
 * Server wrapper for the Sales Process form. Form supports ?stage=...
 * deep links from /home quick action cards.
 */

import Link from 'next/link'
import Header from '@/components/Header'
import SalesProcessForm from '@/components/workflows/SalesProcessForm'
import { redirect } from 'next/navigation'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'

export const metadata = {
  title: 'Sales process guide — Grimsby Sales Coach',
  description:
    'Stage-by-stage coaching for the D. M. Keith Grimsby sales process — from greeting to handover.',
}

export default async function SalesProcessPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/sales-process')
  if (!(await hasAppAccessWithPass(user))) redirect('/home')
  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Workflow
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Sales process guide
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            Pick a stage of the sale and get a structured walk-through —
            what good looks like, the steps, the right questions, what to
            confirm with your manager, and common traps at this stage.
          </p>
        </header>

        <SalesProcessForm />

        <div className="mt-8 text-center">
          <Link
            href="/home"
            className="text-xs text-brand-navy hover:text-brand-navy-dark underline"
          >
            ← Back to home
          </Link>
        </div>
      </main>
    </div>
  )
}
