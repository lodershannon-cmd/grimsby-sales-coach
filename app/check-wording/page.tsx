/**
 * Grimsby Sales Coach — Check-wording workflow page
 *
 * Paste a draft, get a verdict + issues + safer version.
 */

import Link from 'next/link'
import Header from '@/components/Header'
import CheckWordingForm from '@/components/workflows/CheckWordingForm'
import { redirect } from 'next/navigation'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'

export const metadata = {
  title: 'Check my wording — Grimsby Sales Coach',
  description:
    'Paste your draft before sending. Grimsby Sales Coach reviews for commercial promises, fault admissions and missing manager-routing, and returns a safer version.',
}

export default async function CheckWordingPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/check-wording')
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
            Check my wording
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            About to send a WhatsApp, email or CRM note? Paste it here
            first. Grimsby Sales Coach checks for commercial promises, fault
            admissions, missing manager-routing and tone issues, then
            returns a safer version you can send with confidence.
          </p>
        </header>

        <CheckWordingForm />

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
