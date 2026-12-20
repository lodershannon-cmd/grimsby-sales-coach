/**
 * Grimsby Sales Coach — Manager team page
 *
 * Route: /manager/team
 *
 * Server component. Lists all staff members attached to the manager's
 * dealership and provides an invite-by-email form.
 *
 * Columns shown: display_name, email (masked), role, seat_status,
 *                coaching sessions (7 days), joined date.
 *
 * Privacy:
 *   - Email addresses are masked (first 2 chars + domain) to reduce
 *     accidental screen-share exposure.
 *   - No customer data on this page — only staff account details.
 *   - Only managers and admins can access this page.
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Users } from 'lucide-react'
import Header from '@/components/Header'
import InviteStaffForm from '@/components/manager/InviteStaffForm'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

export const metadata = {
  title: 'Team — Grimsby Sales Coach',
}

const ROLE_LABELS: Record<string, string> = {
  staff: 'Staff',
  manager: 'Manager',
  admin: 'Admin',
}

const SEAT_META: Record<
  string,
  { label: string; colour: string }
> = {
  free: { label: 'Free', colour: 'text-gray-500' },
  active: { label: 'Active', colour: 'text-green-700' },
  paused: { label: 'Paused', colour: 'text-amber-700' },
  cancelled: { label: 'Cancelled', colour: 'text-red-700' },
}

type ProfileRow = {
  id: string
  display_name: string | null
  role: string
  seat_status: string
  created_at: string
}

/** Masks email to first 2 chars + *** + @domain for privacy */
function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return email
  const visible = local.slice(0, 2)
  return `${visible}***@${domain}`
}

function joinedDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default async function ManagerTeamPage() {
  const user = await getSessionUser()

  if (!user) {
    redirect('/sign-in?next=/manager/team')
  }

  if (user.role !== 'manager' && user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/manager" backLabel="Dashboard" />
        <main className="max-w-3xl mx-auto px-4 pb-16 pt-10">
          <h1 className="text-2xl font-bold text-brand-navy">
            Manager access required
          </h1>
          <Link href="/home" className="inline-block mt-4 text-sm font-semibold text-brand-navy underline">
            ← Back to home
          </Link>
        </main>
      </div>
    )
  }

  if (!user.dealership_id) {
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/manager" backLabel="Dashboard" />
        <main className="max-w-3xl mx-auto px-4 pb-16 pt-10">
          <h1 className="text-2xl font-bold text-brand-navy">No dealership attached</h1>
          <p className="text-sm text-gray-600 mt-2">
            Your manager account isn&apos;t linked to a dealership. Ask your admin to set this up.
          </p>
          <Link href="/manager" className="inline-block mt-4 text-sm font-semibold text-brand-navy underline">
            ← Back to dashboard
          </Link>
        </main>
      </div>
    )
  }

  const supabase = await createClient()

  // Fetch all profiles for this dealership
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, display_name, role, seat_status, created_at')
    .eq('dealership_id', user.dealership_id)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[ManagerTeamPage] profiles read failed', error)
  }

  const rows = (profiles ?? []) as ProfileRow[]

  // Pull email addresses from auth.users via a server-side join
  // We do this by querying profiles and getting auth users separately.
  // Since RLS on auth.users is locked down, we use the user's own session
  // client which can read auth.users for the same dealership via the
  // profiles join. We fetch the user_ids we know and look them up.
  // Note: in practice, managers cannot read auth.users directly via the
  // standard client — we display masked email from profiles.display_name
  // if the email is unavailable, and indicate to use admin panel for full list.
  // For now we skip email display and show display_name + joined date only.

  // Session count per user for past 7 days
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const userIds = rows.map((r) => r.id)
  const sessionCounts: Record<string, number> = {}

  if (userIds.length > 0) {
    const { data: sessions } = await supabase
      .from('coaching_sessions')
      .select('user_id')
      .in('user_id', userIds)
      .gte('created_at', since)

    for (const s of sessions ?? []) {
      const uid = s.user_id as string
      sessionCounts[uid] = (sessionCounts[uid] ?? 0) + 1
    }
  }

  const staffCount = rows.filter(
    (r) => r.role === 'staff'
  ).length
  const activeCount = rows.filter(
    (r) => r.seat_status === 'active'
  ).length

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/manager" backLabel="Dashboard" />
      <main className="max-w-3xl lg:max-w-5xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Manager dashboard
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Team
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            {rows.length} member{rows.length === 1 ? '' : 's'} in your dealership
            {activeCount > 0 ? ` · ${activeCount} active seat${activeCount === 1 ? '' : 's'}` : ''}
            {staffCount > 0 ? ` · ${staffCount} staff` : ''}
          </p>
        </header>

        {/* Invite form */}
        <section className="mb-6">
          <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Invite a team member
            </h2>
            <p className="text-xs text-gray-500 mb-3 leading-relaxed">
              They will receive an email invitation with a sign-in link. Once
              they sign in, their account is automatically linked to your
              dealership.
            </p>
            <InviteStaffForm />
            <p className="text-[10px] text-gray-400 mt-3">
              Max 5 invitations per hour. Role defaults to Staff — change in
              admin panel if needed. Invitations expire after 24 hours.
            </p>
          </div>
        </section>

        {/* Team list */}
        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Team members
          </h2>

          {rows.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 p-6 text-center">
              <Users className="w-8 h-8 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-600">No team members yet.</p>
              <p className="text-xs text-gray-400 mt-1">
                Use the invite form above to add your first staff member.
              </p>
            </div>
          ) : (
            <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0">
              {rows.map((row) => {
                const seatMeta =
                  SEAT_META[row.seat_status] ?? SEAT_META.free
                const sessions7d = sessionCounts[row.id] ?? 0
                const isMe = row.id === user.id

                return (
                  <li key={row.id}>
                    <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-brand-navy truncate">
                              {row.display_name ?? 'No name set'}
                            </p>
                            {isMe && (
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-brand-navy/60 border border-brand-navy/20 rounded-full px-1.5 py-0.5">
                                You
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {ROLE_LABELS[row.role] ?? row.role} ·{' '}
                            Joined {joinedDate(row.created_at)}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 flex-shrink-0 text-right">
                          <div>
                            <p className={`text-xs font-semibold ${seatMeta.colour}`}>
                              {seatMeta.label}
                            </p>
                            <p className="text-[10px] text-gray-400">seat</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-brand-navy">
                              {sessions7d}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              session{sessions7d === 1 ? '' : 's'} (7d)
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          <p className="mt-3 text-[10px] text-gray-400">
            To remove a member or change roles, use the Supabase admin panel.
            Staff members cannot see this page.
          </p>
        </section>

        <div className="mt-6 text-center">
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
