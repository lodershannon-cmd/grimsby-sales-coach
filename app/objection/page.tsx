/**
 * Grimsby Sales Coach — Objection workflow page
 *
 * Server wrapper for the Objection workflow form + response. Available to
 * anon users too — persistence requires sign-in but the coaching call works.
 */

import Link from 'next/link'
import Header from '@/components/Header'
import ObjectionForm from '@/components/workflows/ObjectionForm'
import { redirect } from 'next/navigation'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'

export const metadata = {
  title: 'Handle an objection — Grimsby Sales Coach',
  description:
    'Grimsby Sales Coach helps a D. M. Keith Grimsby sales executive respond to a live customer objection.',
}

export default async function ObjectionPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/objection')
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
            Handle an objection
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            Get a structured read on what the customer may really mean,
            the best response wording, probing questions, traps to avoid,
            and when to escalate. Calibrated for the stage of your deal.
          </p>
        </header>

        <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-3">
          <p className="text-xs text-gray-600 leading-relaxed">
            <strong className="text-brand-navy">Customer data cannot be entered or stored.</strong>{' '}
            Names, National Insurance numbers, phone numbers, registration numbers, VINs, finance
            details, and banking details are actively detected and blocked.
            Describe the objection by situation — no customer details needed.
          </p>
        </div>

        <ObjectionForm />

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
