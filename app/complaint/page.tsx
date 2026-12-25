/**
 * Grimsby Sales Coach — Complaint workflow page
 *
 * Mandatory manager handover. The workflow page makes that clear up-front.
 */

import Link from 'next/link'
import Header from '@/components/Header'
import ComplaintForm from '@/components/workflows/ComplaintForm'
import { redirect } from 'next/navigation'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'

export const metadata = {
  title: 'Respond to a complaint — Grimsby Sales Coach',
  description:
    'Grimsby Sales Coach helps a D. M. Keith Grimsby staff member calmly handle a customer complaint and route to the right manager.',
}

export default async function ComplaintPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/complaint')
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
            Respond to a complaint
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            Calm wording, an empathic apology that does not admit fault,
            sequenced escalation steps, and a follow-up task. Every complaint
            response routes you to a manager.
          </p>
        </header>

        <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-3">
          <p className="text-xs text-gray-600 leading-relaxed">
            <strong className="text-brand-navy">Customer data cannot be entered or stored.</strong>{' '}
            Names, National Insurance numbers, phone numbers, registration numbers, VINs, finance
            details, and banking details are actively detected and blocked.
            Describe the complaint by situation — no customer details needed.
          </p>
        </div>

        <ComplaintForm />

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
