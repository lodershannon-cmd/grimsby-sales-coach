/**
 * Grimsby Sales Coach — Coaching history
 *
 * Server component. Lists every coaching session for the signed-in user,
 * most recent first. If the user isn't signed in, prompts them to sign in.
 *
 * In Week 3 we'll add per-session view at /history/[id]. For now this is
 * a read-only summary list — Recent coaching for the whole timeline.
 */

import Link from 'next/link'
import { AlertTriangle, MessageSquareWarning, Send, AlertOctagon, Car, PenLine, Handshake, GraduationCap, ShieldQuestion } from 'lucide-react'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase/server'

export const metadata = {
  title: 'Coaching history — Grimsby Sales Coach',
}

type SessionRow = {
  id: string
  workflow: string
  inputs: Record<string, string> | null
  flagged_for_manager: boolean
  created_at: string
}

// Map workflow slug → human label + colour
const WORKFLOW_META: Record<string, { label: string; colour: string }> = {
  objection:     { label: 'Objection handled',        colour: 'text-red-700 bg-red-50 border-red-200' },
  follow_up:     { label: 'Follow-up written',         colour: 'text-blue-700 bg-blue-50 border-blue-200' },
  complaint:     { label: 'Complaint response',        colour: 'text-orange-700 bg-orange-50 border-orange-200' },
  sales_process: { label: 'Sales process step',        colour: 'text-green-700 bg-green-50 border-green-200' },
  check_wording: { label: 'Wording checked',           colour: 'text-purple-700 bg-purple-50 border-purple-200' },
  practice:      { label: 'Greeting practised',        colour: 'text-teal-700 bg-teal-50 border-teal-200' },
  habit:         { label: 'Dealership habit',          colour: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  coach:         { label: 'Coaching session',          colour: 'text-gray-700 bg-gray-50 border-gray-200' },
}

/** Pull the most meaningful snippet from whatever the workflow stored in inputs */
function extractSnippet(workflow: string, inputs: Record<string, string> | null): string {
  if (!inputs) return ''
  // Try common field names in order of usefulness
  const candidates = [
    inputs.situation,
    inputs.notes,
    inputs.scenario,
    inputs.draft,
    inputs.vehicleInterest,
    inputs.topic,
  ].filter(Boolean)
  const raw = candidates[0] ?? ''
  return raw.length > 160 ? `${raw.slice(0, 160).trim()}…` : raw
}

/** Secondary detail line — role, stage, tone, channel etc */
function extractMeta(inputs: Record<string, string> | null): string {
  if (!inputs) return ''
  const parts: string[] = []
  if (inputs.role) parts.push(inputs.role.replace(/_/g, ' '))
  if (inputs.stage) parts.push(inputs.stage.replace(/_/g, ' '))
  if (inputs.tone) parts.push(inputs.tone)
  if (inputs.channel) parts.push(inputs.channel)
  return parts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' · ')
}

function timeAgo(iso: string): string {
  const t = new Date(iso).getTime()
  const diff = Date.now() - t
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


export default async function HistoryPage() {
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
            <h1 className="text-2xl font-bold text-brand-navy">
              Coaching history
            </h1>
            <p className="text-sm text-gray-600 mt-3 max-w-md mx-auto">
              Sign in to see every coaching session you&apos;ve worked through.
              Your history is private to you.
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

  const { data: sessions, error } = await supabase
    .from('coaching_sessions')
    .select('id, workflow, inputs, flagged_for_manager, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    console.error('[HistoryPage] DB read failed', error)
    return (
      <div className="min-h-screen bg-brand-cream">
        <Header backHref="/home" backLabel="Home" />
        <main className="max-w-2xl mx-auto px-4 pb-16 pt-10">
          <p className="text-sm text-gray-600">
            Could not load history right now. Please try again later.
          </p>
        </main>
      </div>
    )
  }

  const rows = (sessions ?? []) as SessionRow[]

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            History
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Your coaching history
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            Most recent first. Private to you. Up to 100 most recent sessions.
          </p>
        </header>

        {rows.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-6 text-center">
            <p className="text-sm text-gray-600">No coaching sessions yet.</p>
            <Link
              href="/home"
              className="inline-block mt-3 text-xs font-semibold text-brand-navy underline hover:text-brand-navy-dark"
            >
              Start with a quick action →
            </Link>
          </div>
        ) : (
          <ul className="space-y-2">
            {rows.map((row) => {
              const meta = WORKFLOW_META[row.workflow] ?? WORKFLOW_META.coach
              const snippet = extractSnippet(row.workflow, row.inputs)
              const detail = extractMeta(row.inputs)
              return (
                <li key={row.id}>
                  <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                    {/* Header row */}
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <span className={`inline-block text-[11px] font-bold uppercase tracking-wide border rounded-full px-2.5 py-0.5 ${meta.colour}`}>
                        {meta.label}
                      </span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {row.flagged_for_manager && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-red-700 bg-red-50 border border-red-200 rounded-full px-2 py-0.5">
                            <AlertTriangle className="w-3 h-3" />
                            Manager check
                          </span>
                        )}
                        <span className="text-[11px] text-gray-400 whitespace-nowrap">
                          {timeAgo(row.created_at)}
                        </span>
                      </div>
                    </div>

                    {/* Situation snippet */}
                    {snippet && (
                      <p className="text-sm text-gray-700 leading-relaxed mb-1">
                        {snippet}
                      </p>
                    )}

                    {/* Secondary meta — role, stage, tone, channel */}
                    {detail && (
                      <p className="text-xs text-gray-400 mt-1">{detail}</p>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}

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
