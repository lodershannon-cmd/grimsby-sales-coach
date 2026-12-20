/**
 * Grimsby Sales Coach — Saved replies page
 *
 * Server component. Reads the signed-in user's saved replies from Supabase
 * and hands them to SavedRepliesList (client component) which handles
 * copy and delete actions without a full page reload.
 *
 * Route: /saved
 */

import Link from 'next/link'
import Header from '@/components/Header'
import SavedRepliesList, { type SavedReplyRow } from '@/components/SavedRepliesList'
import { createClient } from '@/lib/supabase/server'

export const metadata = {
  title: 'Saved replies — Grimsby Sales Coach',
}

export default async function SavedPage() {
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
            <h1 className="text-2xl font-bold text-brand-navy">Saved replies</h1>
            <p className="text-sm text-gray-600 mt-3 max-w-md mx-auto">
              Sign in to view the wording you&apos;ve saved from coaching sessions.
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
    .from('saved_replies')
    .select('id, label, body, session_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(25)

  if (error) {
    console.error('[SavedPage] DB read failed', error)
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/home" backLabel="Home" />
        <main className="max-w-2xl mx-auto px-4 pb-16 pt-10">
          <p className="text-sm text-gray-600">
            Could not load your saved replies right now. Please try again later.
          </p>
        </main>
      </div>
    )
  }

  const replies = (data ?? []) as SavedReplyRow[]

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Library
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Saved replies
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            Wording saved from your coaching sessions. Copy to reuse, delete to clean up.
          </p>
        </header>

        <SavedRepliesList initialReplies={replies} />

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
