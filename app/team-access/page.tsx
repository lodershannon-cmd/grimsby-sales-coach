/**
 * Grimsby Sales Coach — Team access (Dealer Principal only)
 *
 * Route: /team-access
 * The Dealer Principal adds salespeople by email and switches them on or off.
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import Header from '@/components/Header'
import TeamAccessManager from '@/components/TeamAccessManager'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

export const metadata = {
  title: 'Team access — Grimsby Sales Coach',
}

export default async function TeamAccessPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/team-access')

  const supabase = await createClient()
  const { data: isAdmin } = await supabase.rpc('is_access_admin')

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">Dealer Principal</p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">Team access</h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            Only the people on this list, switched on, can sign in. Switching someone off locks them
            out straight away on their phone and laptop.
          </p>
        </header>

        {isAdmin === true ? (
          <TeamAccessManager myEmail={user.email ?? ''} />
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-sm text-gray-700">
              Only the Dealer Principal can change who has access.
            </p>
            <Link href="/home" className="inline-block mt-3 text-sm font-semibold text-brand-navy underline">
              Back to home
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}
