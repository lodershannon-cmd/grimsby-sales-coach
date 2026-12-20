'use client'

/**
 * Grimsby Sales Coach — Saved replies list (client component)
 *
 * Renders the full list of a user's saved replies with copy and delete
 * actions. Receives the initial rows from the server page and manages
 * optimistic deletes in local state so the UI updates immediately without
 * a full page reload.
 */

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import Link from 'next/link'
import CopyButton from './CopyButton'

export type SavedReplyRow = {
  id: string
  label: string
  body: string
  session_id: string | null
  created_at: string
}

interface Props {
  initialReplies: SavedReplyRow[]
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
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function SavedRepliesList({ initialReplies }: Props) {
  const [replies, setReplies] = useState<SavedReplyRow[]>(initialReplies)
  const [deleting, setDeleting] = useState<Set<string>>(new Set())
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function handleDelete(id: string) {
    setDeleting((prev) => new Set(prev).add(id))
    setDeleteError(null)

    try {
      const res = await fetch(`/api/saved-replies/${id}`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) {
        const body = await res.json().catch(() => ({}))
        throw new Error((body as { error?: string }).error ?? 'Delete failed.')
      }
      // Optimistic: remove from local list
      setReplies((prev) => prev.filter((r) => r.id !== id))
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Could not delete. Please try again.'
      )
    } finally {
      setDeleting((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  if (replies.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
        <p className="text-sm text-gray-600">
          No saved replies yet.
        </p>
        <p className="text-xs text-gray-400 mt-1">
          When you tap &ldquo;Save wording&rdquo; on a coaching response, it appears here.
        </p>
        <Link
          href="/home"
          className="inline-block mt-4 text-xs font-semibold text-brand-navy underline hover:text-brand-navy-dark"
        >
          Start coaching →
        </Link>
      </div>
    )
  }

  return (
    <>
      {deleteError && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <p className="text-sm text-red-700">{deleteError}</p>
        </div>
      )}

      <ul className="space-y-3">
        {replies.map((reply) => {
          const isDeleting = deleting.has(reply.id)
          return (
            <li key={reply.id}>
              <div
                className={`bg-white rounded-xl border border-gray-100 p-4 shadow-sm transition-opacity ${
                  isDeleting ? 'opacity-40' : ''
                }`}
              >
                {/* Header row: label + time + actions */}
                <div className="flex items-start justify-between gap-3 mb-2">
                  <span className="text-xs font-semibold text-brand-navy uppercase tracking-wide">
                    {reply.label}
                  </span>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <CopyButton text={reply.body} label="Copy" />
                    <button
                      onClick={() => handleDelete(reply.id)}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      aria-label="Delete saved reply"
                      title="Delete this saved reply"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {isDeleting ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </div>

                {/* Reply body — full text, not truncated */}
                <p className="text-sm text-gray-700 italic leading-relaxed whitespace-pre-wrap">
                  &ldquo;{reply.body}&rdquo;
                </p>

                {/* Footer: timestamp */}
                <p className="text-[10px] text-gray-400 mt-2">
                  Saved {timeAgo(reply.created_at)}
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      <p className="mt-4 text-xs text-gray-400 text-center">
        Showing {replies.length} saved {replies.length === 1 ? 'reply' : 'replies'}.
        Up to 25 most recent are stored.
      </p>
    </>
  )
}
