/**
 * Grimsby Sales Coach — /onboard
 *
 * New-user onboarding page. Shown to signed-in users who haven't completed
 * the onboarding wizard yet.
 *
 * Server-side guards:
 *   - Not signed in → redirect to /sign-in?next=/onboard
 *   - Already completed onboarding → redirect to /home
 *
 * The interactive wizard is a client component (OnboardingWizard).
 * On completion it calls router.push('/home') and router.refresh() so the
 * server components re-read the updated session.
 */

import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSessionUser } from '@/lib/auth/session'
import OnboardingWizardWrapper from '@/components/OnboardingWizardWrapper'

export const metadata = {
  title: 'Set up your account — Grimsby Sales Coach',
  description: 'Tell us about your role and dealership so Grimsby Sales Coach can personalise your coaching.',
  robots: 'noindex',
}

export default async function OnboardPage() {
  const user = await getSessionUser()

  if (!user) {
    redirect('/sign-in?next=/onboard')
  }

  if (user.onboarding_complete) {
    redirect('/home')
  }

  return (
    <div className="min-h-screen bg-brand-cream flex flex-col">
      {/* Nav */}
      <nav className="bg-brand-navy text-white">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="block">
            <div className="font-bold text-base tracking-tight leading-tight">
              Grimsby Sales Coach
            </div>
            <div className="text-xs text-blue-200 leading-tight">
              Dealership coaching
            </div>
          </Link>
          <span className="text-xs text-blue-200">Setting up your account</span>
        </div>
      </nav>

      <main className="flex-1 px-4 pt-8 pb-16">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="mb-6">
            <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-1">
              Welcome to Grimsby Sales Coach
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              Takes less than a minute. We&apos;ll use these details to make the
              coaching relevant to your dealership and your role.
            </p>
          </div>

          {/* Wizard */}
          <OnboardingWizardWrapper />
        </div>
      </main>
    </div>
  )
}
