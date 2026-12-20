'use client'

/**
 * Grimsby Sales Coach — Outcome Capture
 *
 * 5-tap outcome capture — target: under 30 seconds from coaching session end.
 *
 * Design principles:
 *   - Large tap targets (mobile-first, used in a showroom or on the sales floor)
 *   - No typing required for the outcome itself
 *   - "Won" celebrates — gives the sales executive a positive moment
 *   - "Lost" triggers the full LostLeadAudit flow (separate component)
 *   - Uses internal_ref (CRM lead ID) — never customer name or registration
 *
 * UK GDPR: No PII is submitted here. internal_ref must be CRM/enquiry ID only.
 */

import React, { useState } from 'react'
import { CheckCircle, XCircle, Clock, Ghost, UserCheck, Loader2 } from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type LeadOutcome =
  | 'won'
  | 'lost'
  | 'still_active'
  | 'ghosted'
  | 'follow_up_scheduled'
  | 'referred_to_manager'

interface OutcomeOption {
  value: LeadOutcome
  label: string
  description: string
  icon: React.ReactNode
  colour: string
  bgColour: string
  borderColour: string
}

interface OutcomeCaptureProps {
  /** The lead save record ID to update */
  recordId: string
  /** Current outcome (if updating an existing record) */
  currentOutcome?: LeadOutcome
  /** Called when outcome is successfully saved */
  onSaved: (outcome: LeadOutcome, requiresAudit: boolean) => void
  /** Called when the user dismisses without saving */
  onDismiss?: () => void
  /** Show in compact mode (e.g. inside a list row) */
  compact?: boolean
}

// ─────────────────────────────────────────────────────────────────────────────
// Outcome options
// ─────────────────────────────────────────────────────────────────────────────

const OUTCOME_OPTIONS: OutcomeOption[] = [
  {
    value: 'won',
    label: 'Won 🎉',
    description: 'Deal is done',
    icon: <CheckCircle className="w-6 h-6" />,
    colour: 'text-green-700',
    bgColour: 'bg-green-50',
    borderColour: 'border-green-400',
  },
  {
    value: 'still_active',
    label: 'Still Active',
    description: 'Customer still engaged',
    icon: <Clock className="w-6 h-6" />,
    colour: 'text-blue-700',
    bgColour: 'bg-blue-50',
    borderColour: 'border-blue-400',
  },
  {
    value: 'follow_up_scheduled',
    label: 'Follow-Up Scheduled',
    description: 'Next contact date set',
    icon: <Clock className="w-6 h-6" />,
    colour: 'text-amber-700',
    bgColour: 'bg-amber-50',
    borderColour: 'border-amber-400',
  },
  {
    value: 'ghosted',
    label: 'Gone Quiet',
    description: 'No response to follow-up',
    icon: <Ghost className="w-6 h-6" />,
    colour: 'text-slate-600',
    bgColour: 'bg-slate-50',
    borderColour: 'border-slate-300',
  },
  {
    value: 'referred_to_manager',
    label: 'Referred to Manager',
    description: 'Manager taking over',
    icon: <UserCheck className="w-6 h-6" />,
    colour: 'text-purple-700',
    bgColour: 'bg-purple-50',
    borderColour: 'border-purple-400',
  },
  {
    value: 'lost',
    label: 'Lost',
    description: 'Customer bought elsewhere',
    icon: <XCircle className="w-6 h-6" />,
    colour: 'text-red-700',
    bgColour: 'bg-red-50',
    borderColour: 'border-red-400',
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function OutcomeCapture({
  recordId,
  currentOutcome,
  onSaved,
  onDismiss,
  compact = false,
}: OutcomeCaptureProps) {
  const [selected, setSelected] = useState<LeadOutcome | null>(currentOutcome ?? null)
  const [nextActionDate, setNextActionDate] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Show date picker for follow-up scheduled
  const showDatePicker = selected === 'follow_up_scheduled' || selected === 'still_active'

  // Tomorrow as default for the date picker
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0]

  const handleSave = async () => {
    if (!selected) return

    // Require date for follow-up scheduled
    if (selected === 'follow_up_scheduled' && !nextActionDate) {
      setError('Please select a follow-up date.')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const body: Record<string, unknown> = { outcome: selected }
      if (nextActionDate) body.nextActionDate = nextActionDate

      const res = await fetch(`/api/lead-save/${recordId}/outcome`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'Failed to save outcome')
      }

      const data = await res.json()
      onSaved(selected, data.requiresAudit ?? false)
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (compact) {
    return (
      <div className="flex flex-wrap gap-2">
        {OUTCOME_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setSelected(opt.value)}
            className={`
              px-3 py-1.5 rounded-full text-sm font-medium border transition-all
              ${selected === opt.value
                ? `${opt.bgColour} ${opt.colour} ${opt.borderColour} ring-2 ring-offset-1 ring-current`
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}
            `}
          >
            {opt.label}
          </button>
        ))}
        {selected && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-1.5 rounded-full bg-slate-900 text-white text-sm font-medium hover:bg-slate-700 disabled:opacity-50 flex items-center gap-1.5"
          >
            {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            Save
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-900">
          What happened with this lead?
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Tap to record the outcome — takes under 30 seconds
        </p>
      </div>

      {/* Outcome grid */}
      <div className="p-4 grid grid-cols-2 gap-3">
        {OUTCOME_OPTIONS.map((opt) => {
          const isSelected = selected === opt.value
          return (
            <button
              key={opt.value}
              onClick={() => {
                setSelected(opt.value)
                setError(null)
              }}
              className={`
                relative flex flex-col items-start gap-1 p-4 rounded-xl border-2
                text-left transition-all active:scale-95
                ${isSelected
                  ? `${opt.bgColour} ${opt.borderColour} ${opt.colour}`
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}
              `}
            >
              <span className={isSelected ? opt.colour : 'text-slate-400'}>
                {opt.icon}
              </span>
              <span className="text-sm font-semibold leading-tight">
                {opt.label}
              </span>
              <span className="text-xs opacity-75 leading-tight">
                {opt.description}
              </span>
              {isSelected && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-current" />
              )}
            </button>
          )
        })}
      </div>

      {/* Date picker for follow-up */}
      {showDatePicker && (
        <div className="px-4 pb-2">
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Next follow-up date
          </label>
          <input
            type="date"
            value={nextActionDate}
            min={tomorrow}
            onChange={(e) => {
              setNextActionDate(e.target.value)
              setError(null)
            }}
            className="block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
          />
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="mx-4 mb-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Action buttons */}
      <div className="px-4 pb-4 flex gap-3">
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="flex-1 py-3 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Skip for now
          </button>
        )}
        <button
          onClick={handleSave}
          disabled={!selected || saving}
          className={`
            flex-1 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all
            ${selected && !saving
              ? 'bg-slate-900 text-white hover:bg-slate-700 active:scale-95'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'}
          `}
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving…
            </>
          ) : (
            'Save Outcome'
          )}
        </button>
      </div>

      {/* Won celebration */}
      {selected === 'won' && !saving && (
        <div className="px-4 pb-4 text-center">
          <p className="text-sm text-green-600 font-medium">
            Well done — every deal matters! 💪
          </p>
        </div>
      )}

      {/* Lost warning */}
      {selected === 'lost' && !saving && (
        <div className="px-4 pb-4">
          <p className="text-xs text-slate-500 text-center">
            After saving, you'll be asked 5 quick questions to help improve future coaching.
          </p>
        </div>
      )}
    </div>
  )
}
