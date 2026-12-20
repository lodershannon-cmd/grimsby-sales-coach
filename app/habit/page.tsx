/**
 * Grimsby Sales Coach — Habit coaching workflow page
 *
 * Server wrapper for the Habit form + response.
 */

import Link from 'next/link'
import Header from '@/components/Header'
import HabitForm from '@/components/workflows/HabitForm'
import { redirect } from 'next/navigation'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'

export const metadata = {
  title: 'Learn a dealership habit — Grimsby Sales Coach',
  description:
    'Practical coaching on the daily dealership-floor habits that separate strong sales executives from average.',
}

export default async function HabitPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/habit')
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
            Learn a dealership habit
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            Pick the habit you want to work on. Grimsby Sales Coach gives you one
            thing to do today, a checklist for the week, and the pitfalls
            you should watch for. Respectful, dealership-floor practical.
          </p>
        </header>

        <HabitForm />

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
