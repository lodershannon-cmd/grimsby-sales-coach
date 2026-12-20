/**
 * Grimsby Sales Coach — Home page: Saved replies list
 *
 * Server component. Reads the signed-in user's last 5 saved replies and
 * renders compact cards with a copy action. Empty state if none yet.
 */

import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import CopyButton from './CopyButton'

type SavedReplyRow = {
  id: string
  label: string
  body: string
  created_at: string
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} ${h === 1 ? 'hour' : 'hours'} ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d} ${d === 1 ? 'day' : 'days'} ago`
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })
}

function truncate(text: string, max = 140): string {
  if (text.length <= max) return text
  return `${text.slice(0, max).trim()}…`
}

export default async function HomeSavedReplies() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null // Anon users see no saved replies section at all.

  const { data, error } = await supabase
    .from('saved_replies')
    .select('id, label, body, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  if (error) {
    console.error('[HomeSavedReplies] DB read failed', error)
    return null
  }

  const rows = (data ?? []) as SavedReplyRow[]

  if (rows.length === 0) {
    return (
      <section className="mt-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Saved replies
        </h2>
        <div className="bg-white rounded-xl border border-gray-100 p-5 text-center">
          <p className="text-sm text-gray-600">
            Replies you save from a coaching response will appear here.
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Useful for re-using wording across customers.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="mt-6">
      <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
        Saved replies
      </h2>
      <ul className="space-y-2">
        {rows.map((reply) => (
          <li key={reply.id}>
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3 mb-1">
                <span className="text-xs font-semibold text-brand-navy uppercase tracking-wide">
                  {reply.label}
                </span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <CopyButton text={reply.body} label="Copy" />
                  <span className="text-[10px] text-gray-400">
                    {timeAgo(reply.created_at)}
                  </span>
                </div>
              </div>
              <p className="text-sm text-gray-700 italic leading-relaxed">
                &ldquo;{truncate(reply.body)}&rdquo;
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-2 text-right">
        <Link
          href="/saved"
          className="text-xs text-brand-navy underline hover:text-brand-navy-dark"
        >
          See all saved replies →
        </Link>
      </div>
    </section>
  )
}
