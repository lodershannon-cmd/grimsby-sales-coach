'use client'

/**
 * Grimsby Sales Coach — Approval queue, grouped + expandable
 *
 * Renders the still-open flagged sessions folded by sales exec + situation so the
 * manager queue stays short. Repeats collapse into one row with a ×count;
 * tapping a multi-row group expands to show each individual session, each
 * linking through to its detail page. Single-session groups render as a
 * direct link card (same look as before).
 *
 * Nothing is hidden — every flagged session is still reachable. This is a
 * display fold only; what gets flagged is unchanged.
 */

import { useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, ChevronDown } from 'lucide-react'

export type QueueSession = {
  id: string
  scenario: string
  timeLabel: string
  triggers: string[]
}

export type QueueGroup = {
  key: string
  primary: string
  name: string
  count: number
  latestLabel: string
  sessions: QueueSession[]
}

function FlaggedBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-red-700 bg-red-50 border border-red-200 rounded-full px-2 py-0.5"
      title="Manager check"
    >
      <AlertTriangle className="w-3 h-3" />
      Flagged
    </span>
  )
}

function TriggerTags({ triggers }: { triggers: string[] }) {
  if (triggers.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {triggers.map((t) => (
        <span
          key={t}
          className="inline-flex items-center text-[10px] font-medium uppercase tracking-wide text-gray-600 bg-gray-100 border border-gray-200 rounded px-1.5 py-0.5"
        >
          {t}
        </span>
      ))}
    </div>
  )
}

function SingleCard({
  session,
  primary,
  name,
}: {
  session: QueueSession
  primary: string
  name: string
}) {
  return (
    <Link
      href={`/manager/sessions/${session.id}`}
      className="block bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md hover:border-brand-navy/20 transition-all"
    >
      <div className="flex items-start justify-between gap-3 mb-1">
        <div>
          <p className="text-xs font-semibold text-brand-navy uppercase tracking-wide">
            {primary}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">{name}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <FlaggedBadge />
          <span className="text-[10px] text-gray-400">{session.timeLabel}</span>
        </div>
      </div>
      {session.scenario && (
        <p className="text-sm text-gray-700 leading-relaxed mt-1">
          {session.scenario}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 justify-between">
        <TriggerTags triggers={session.triggers} />
        <span className="text-[11px] text-brand-navy font-semibold">Open →</span>
      </div>
    </Link>
  )
}

export default function ApprovalQueueGroups({
  groups,
}: {
  groups: QueueGroup[]
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const toggle = (k: string) => setOpen((s) => ({ ...s, [k]: !s[k] }))

  return (
    <ul className="space-y-2">
      {groups.map((g) => {
        if (g.count === 1) {
          return (
            <li key={g.key}>
              <SingleCard session={g.sessions[0]} primary={g.primary} name={g.name} />
            </li>
          )
        }

        const isOpen = open[g.key] ?? false
        return (
          <li key={g.key}>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <button
                onClick={() => toggle(g.key)}
                className="w-full text-left p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-brand-navy uppercase tracking-wide">
                      {g.primary}
                      <span className="ml-1.5 text-gray-500">×{g.count}</span>
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{g.name}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <FlaggedBadge />
                    <span className="text-[10px] text-gray-400">{g.latestLabel}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </div>
                {!isOpen && (
                  <p className="text-[11px] text-brand-navy font-semibold mt-2">
                    {g.count} flagged — tap to see each one
                  </p>
                )}
              </button>

              {isOpen && (
                <ul className="border-t border-gray-100 divide-y divide-gray-100">
                  {g.sessions.map((s) => (
                    <li key={s.id}>
                      <Link
                        href={`/manager/sessions/${s.id}`}
                        className="block px-4 py-3 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm text-gray-700 leading-relaxed">
                            {s.scenario || 'No scenario text recorded'}
                          </p>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-[10px] text-gray-400">{s.timeLabel}</span>
                            <span className="text-[11px] text-brand-navy font-semibold">
                              Open →
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
