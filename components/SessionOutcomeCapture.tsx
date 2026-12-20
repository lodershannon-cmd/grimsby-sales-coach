'use client'

/**
 * Grimsby Sales Coach — Session Outcome Capture
 *
 * Lightweight outcome capture designed to sit at the bottom of every
 * coaching workflow response card. It does two things in a single request:
 *
 *   1. Creates a lead_save_records row linked to the current coaching session
 *   2. Sets the initial outcome in that same row
 *
 * Unlike the standalone OutcomeCapture (which requires a pre-existing
 * recordId), this component works from a sessionId alone — it auto-generates
 * the internalRef from the session so no typing is required.
 *
 * UK GDPR:
 *   - No customer names, registrations, phone numbers or IDs are stored.
 *   - internalRef is auto-generated from sessionId — sales executive types nothing PII.
 *   - The component is collapsible so it does not demand interaction.
 */

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import LostLeadAudit from './LostLeadAudit'
import DealCheck from './DealCheck'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type Outcome =
  | 'won'
  | 'lost'
  | 'still_active'
  | 'ghosted'
  | 'follow_up_scheduled'
  | 'referred_to_manager'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'requires_sign_in'

interface SessionOutcomeCaptureProps {
  /** The coaching session ID from the workflow response */
  sessionId: string | null
  /** Situation category fed into the coaching session (e.g. 'objection') */
  situationCategory: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Outcome options (compact labels — no icons needed here)
// ─────────────────────────────────────────────────────────────────────────────

const OPTIONS: {
  value: Outcome
  label: string
  active: string
  ring: string
}[] = [
  {
    value: 'won',
    label: '🎉 Won',
    active: 'bg-green-100 text-green-800 border-green-400',
    ring: 'ring-green-400',
  },
  {
    value: 'still_active',
    label: '⏳ Still Active',
    active: 'bg-blue-100 text-blue-800 border-blue-400',
    ring: 'ring-blue-400',
  },
  {
    value: 'follow_up_scheduled',
    label: '📅 Follow-Up Set',
    active: 'bg-amber-100 text-amber-800 border-amber-400',
    ring: 'ring-amber-400',
  },
  {
    value: 'ghosted',
    label: '👻 Gone Quiet',
    active: 'bg-slate-100 text-slate-700 border-slate-400',
    ring: 'ring-slate-400',
  },
  {
    value: 'referred_to_manager',
    label: '👔 Manager Took Over',
    active: 'bg-purple-100 text-purple-800 border-purple-400',
    ring: 'ring-purple-400',
  },
  {
    value: 'lost',
    label: '❌ Lost',
    active: 'bg-red-100 text-red-800 border-red-400',
    ring: 'ring-red-400',
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function SessionOutcomeCapture({
  sessionId,
  situationCategory,
}: SessionOutcomeCaptureProps) {
  const [expanded, setExpanded] = useState(false)
  const [selected, setSelected] = useState<Outcome | null>(null)
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null)
  const [showAudit, setShowAudit] = useState(false)
  const [showDealCheck, setShowDealCheck] = useState(false)

  // Do not render if there is no session to link to
  if (!sessionId) return null

  async function handleSave() {
    if (!selected || !sessionId) return

    setStatus('saving')

    try {
      // Build an internal ref from the session — no PII, passes the reg-plate
      // validation on the server (format: "cs-<first 8 chars of session id>")
      const internalRef = `cs-${sessionId.slice(0, 8)}`

      const res = await fetch('/api/lead-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          internalRef,
          situationCategory,
          outcome: selected,
          adviceUsed: true,
        }),
      })

      if (res.status === 401) {
        setStatus('requires_sign_in')
        return
      }
      if (!res.ok) {
        setStatus('error')
        return
      }

      const data = await res.json()
      setSavedRecordId(data.record?.id ?? data.id ?? null)

      if (selected === 'lost') {
        setShowAudit(true)
      } else {
        setStatus('saved')
      }
    } catch {
      setStatus('error')
    }
  }

  // ── Lost-lead audit ────────────────────────────────────────────────────────
  if (showAudit && savedRecordId) {
    return (
      <LostLeadAudit
        recordId={savedRecordId}
        onComplete={() => {
          setShowAudit(false)
          setStatus('saved')
        }}
      />
    )
  }

  // ── Deal Check (opt-in coaching deep-dive after the audit) ───────────────────
  if (showDealCheck && savedRecordId) {
    return (
      <DealCheck
        leadSaveRecordId={savedRecordId}
        onClose={() => {
          setShowDealCheck(false)
          setStatus('saved')
        }}
      />
    )
  }

  // ── Saved state ────────────────────────────────────────────────────────────
  if (status === 'saved') {
    return (
      <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
        <p className="text-sm text-slate-600">
          {selected === 'won' ? (
            <span className="font-semibold text-green-700">
              🎉 Outcome saved — well done on the deal!
            </span>
          ) : (
            <span>✓ Outcome recorded.</span>
          )}
        </p>
        {selected === 'lost' && savedRecordId && (
          <button
            onClick={() => setShowDealCheck(true)}
            className="mt-3 w-full rounded-xl border-2 border-slate-900 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-900 hover:text-white transition-colors"
          >
            Coach me on this one — what could have saved it?
          </button>
        )}
      </div>
    )
  }

  // ── Collapsed trigger ──────────────────────────────────────────────────────
  if (!expanded) {
    return (
      <div className="mt-4">
        <button
          onClick={() => setExpanded(true)}
          className="w-full text-left rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-500 hover:border-slate-400 hover:text-slate-700 transition-colors"
        >
          <span className="font-medium">Record outcome</span>
          <span className="ml-1 text-slate-400">— what happened with this lead?</span>
        </button>
      </div>
    )
  }

  // ── Expanded form ──────────────────────────────────────────────────────────
  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          What happened with this lead?
        </p>
        <button
          onClick={() => setExpanded(false)}
          className="text-xs text-slate-400 hover:text-slate-600"
        >
          Collapse
        </button>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed">
        Recording what happened sharpens your next deal. If your dealership funds your seat,
        it&apos;s also how your manager sees where to lend a hand — so on a dealer-funded plan
        it&apos;s expected on every deal.
      </p>

      {/* Outcome buttons */}
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((opt) => {
          const isSelected = selected === opt.value
          return (
            <button
              key={opt.value}
              onClick={() => {
                setSelected(opt.value)
                setStatus('idle')
              }}
              className={`
                px-3 py-1.5 rounded-full text-sm font-medium border-2 transition-all
                ${isSelected
                  ? `${opt.active} ring-2 ring-offset-1 ${opt.ring}`
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}
              `}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      {/* Error / sign-in states */}
      {status === 'error' && (
        <p className="text-xs text-red-600">
          Could not save outcome. Please try again.
        </p>
      )}
      {status === 'requires_sign_in' && (
        <p className="text-xs text-amber-700">
          Sign in to record outcomes and track lead intelligence.
        </p>
      )}

      {/* Save button */}
      <button
        onClick={handleSave}
        disabled={!selected || status === 'saving'}
        className="w-full rounded-xl bg-brand-navy text-white font-semibold py-2.5 text-sm hover:bg-brand-navy-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {status === 'saving' ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Saving…
          </>
        ) : (
          'Save outcome'
        )}
      </button>

      <p className="text-[10px] text-slate-400 text-center leading-relaxed">
        No customer details stored — outcome is linked to your coaching session only.
      </p>
    </div>
  )
}
