/**
 * Grimsby Sales Coach — Profile / account settings page
 *
 * Route: /profile
 *
 * Server component page frame. Reads the current user's profile and
 * passes it to ProfileForm (client component) which handles the
 * display_name PATCH without a full page reload.
 *
 * What users can do here:
 *   - See their email, role, dealership, and seat status (read-only)
 *   - Update their display name (shown to managers in team dashboard)
 *   - Sign out
 *
 * Role and dealership changes are admin-only — not surfaced here.
 */

import Link from 'next/link'
import Header from '@/components/Header'
import ProfileForm from '@/components/ProfileForm'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export const metadata = {
  title: 'My profile — Grimsby Sales Coach',
}

export default async function ProfilePage() {
  const user = await getSessionUser()

  if (!user) {
    redirect('/sign-in?next=/profile')
  }

  // Fetch dealership name if attached
  let dealershipName: string | null = null
  if (user.dealership_id) {
    const supabase = await createClient()
    const { data: dealership } = await supabase
      .from('dealerships')
      .select('name')
      .eq('id', user.dealership_id)
      .single()
    dealershipName = (dealership?.name as string) ?? null
  }

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Account
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            My profile
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            Update your display name and view your account details.
          </p>
        </header>

        <ProfileForm
          initialDisplayName={user.display_name}
          email={user.email}
          role={user.role}
          seatStatus={user.seat_status}
          dealershipName={dealershipName}
        />

        <div className="mt-6 text-center">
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
