/**
 * Grimsby Sales Coach — Notifications page
 *
 * Server component for page frame + initial data fetch. Passes notifications
 * to NotificationsList (client) which handles mark-all-read without a
 * full page reload.
 *
 * Route: /notifications
 */

import Link from 'next/link'
import Header from '@/components/Header'
import NotificationsList from '@/components/NotificationsList'
import { createClient } from '@/lib/supabase/server'
import type { NotificationRow } from '@/app/api/notifications/route'

export const metadata = {
  title: 'Notifications — Grimsby Sales Coach',
}

export default async function NotificationsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/home" backLabel="Home" />
        <main className="max-w-2xl mx-auto px-4 pb-16">
          <section className="pt-10 text-center">
            <h1 className="text-2xl font-bold text-brand-navy">Notifications</h1>
            <p className="text-sm text-gray-600 mt-3 max-w-md mx-auto">
              Sign in to view your follow-up alerts and reminders.
            </p>
            <Link
              href="/sign-in"
              className="inline-block mt-5 bg-brand-navy text-white font-bold px-6 py-3 rounded-xl text-sm hover:bg-brand-navy-dark transition-colors"
            >
              Sign in
            </Link>
          </section>
        </main>
      </div>
    )
  }

  const { data, error } = await supabase
    .from('notifications')
    .select(
      'id, notification_type, title, body, read, read_at, created_at, lead_save_record_id'
    )
    .eq('recipient_user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(25)

  if (error) {
    console.error('[NotificationsPage] DB read failed', error)
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/home" backLabel="Home" />
        <main className="max-w-2xl mx-auto px-4 pb-16 pt-10">
          <p className="text-sm text-gray-600">
            Could not load notifications right now. Please try again later.
          </p>
        </main>
      </div>
    )
  }

  const notifications = (data ?? []) as NotificationRow[]

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Alerts
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Notifications
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            Follow-up reminders and manager alerts. No customer personal information
            is shown here.
          </p>
        </header>

        <NotificationsList initialNotifications={notifications} />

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
