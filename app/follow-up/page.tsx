/**
 * Grimsby Sales Coach — Follow-up workflow page
 *
 * Server wrapper: renders the header + intro, then delegates to the
 * FollowUpForm client component for the actual interactive form and
 * response. Available to signed-in and anon users (anons can use the
 * coach but their session isn't persisted).
 */

import Link from 'next/link'
import Header from '@/components/Header'
import FollowUpForm from '@/components/workflows/FollowUpForm'
import { redirect } from 'next/navigation'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'

export const metadata = {
  title: 'Write a follow-up — Grimsby Sales Coach',
  description:
    'Grimsby Sales Coach helps you write a professional follow-up message for a D. M. Keith Grimsby customer.',
}

export default async function FollowUpPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/follow-up')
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
            Write a follow-up
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            Three message variants for text, email or phone-call
            script — calibrated for the stage of your customer and the tone
            you want. No personal details, no commercial promises.
          </p>
        </header>

        <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-3">
          <p className="text-xs text-gray-600 leading-relaxed">
            <strong className="text-brand-navy">Customer data cannot be entered or stored.</strong>{' '}
            Names, National Insurance numbers, phone numbers, registration numbers, VINs, finance
            details, and banking details are actively detected and blocked.
            Describe the situation by type — no customer details needed.
          </p>
        </div>

        <FollowUpForm />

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
