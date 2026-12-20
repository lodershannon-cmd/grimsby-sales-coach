'use client'

/**
 * Grimsby Sales Coach — Follow-up workflow form
 *
 * Client component. Drives the /follow-up workflow:
 *   - Pick role, stage, tone, channel via radio chips
 *   - Enter vehicle interest (free text, short) and notes (longer text)
 *   - Submit → POST /api/workflow/follow-up → render FollowUpResponse
 *
 * Keep mobile UX tight: large tap targets, no nested scroll, copy-friendly.
 */

import { useState } from 'react'
import {
  FOLLOW_UP_CHANNEL_LABELS,
  FOLLOW_UP_STAGE_LABELS,
  FOLLOW_UP_TONE_LABELS,
  FollowUpChannel,
  FollowUpResponse,
  FollowUpStage,
  FollowUpTone,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import { checkForSensitiveData, redactText } from '@/lib/safetyFilters'
import { track } from '@/lib/posthog'
import FollowUpResponseDisplay from './FollowUpResponse'

type Phase = 'input' | 'loading' | 'response'

const LOADING_MESSAGES = [
  'Reading the situation…',
  'Picking the right tone for this channel…',
  'Writing the message variants…',
  'Checking for commercial promises…',
  'Adding the manager-approval guidance if needed…',
  'Finalising your follow-up…',
]

export default function FollowUpForm() {
  const [phase, setPhase] = useState<Phase>('input')
  const [role, setRole] = useState<UserRole | null>(null)
  const [stage, setStage] = useState<FollowUpStage | null>(null)
  const [tone, setTone] = useState<FollowUpTone>('professional')
  const [channel, setChannel] = useState<FollowUpChannel>('whatsapp')
  const [vehicleInterest, setVehicleInterest] = useState('')
  const [notes, setNotes] = useState('')
  const [response, setResponse] = useState<FollowUpResponse | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0])

  const safetyResult = checkForSensitiveData(`${vehicleInterest} ${notes}`)
  const safetyBlocked = safetyResult.hasIssue

  const canSubmit =
    !!role &&
    !!stage &&
    !!tone &&
    !!channel &&
    (stage === 'post_handover' || vehicleInterest.trim().length > 0) &&
    (stage === 'post_handover' ? notes.trim().length >= 0 : notes.trim().length >= 10) &&
    !safetyBlocked

  const handleSubmit = async () => {
    if (!role || !stage || !tone || !channel) {
      setValidationError('Please fill in every option above.')
      return
    }
    if (stage !== 'post_handover' && vehicleInterest.trim().length === 0) {
      setValidationError('Tell the coach what vehicle the customer is interested in.')
      return
    }
    if (stage !== 'post_handover' && notes.trim().length < 10) {
      setValidationError('Add a few words of context for the follow-up (at least 10 characters).')
      return
    }
    if (safetyBlocked) {
      setValidationError('Please remove personal information before submitting.')
      return
    }

    setValidationError(null)
    setPhase('loading')
    track('workflow_started', { workflow: 'follow_up', stage: stage!, tone, channel })

    // Cycle loading messages forward (no loop) over ~12 seconds
    let i = 0
    setLoadingMessage(LOADING_MESSAGES[0])
    const interval = setInterval(() => {
      i = Math.min(i + 1, LOADING_MESSAGES.length - 1)
      setLoadingMessage(LOADING_MESSAGES[i])
    }, 2000)

    try {
      const apiRes = await fetch('/api/workflow/follow-up', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          stage,
          tone,
          channel,
          vehicleInterest: vehicleInterest.trim(),
          notes: notes.trim(),
        }),
      })
      clearInterval(interval)

      if (!apiRes.ok) {
        let msg = 'The coach is unavailable right now. Please try again.'
        try {
          const errBody = await apiRes.json()
          if (errBody && typeof errBody.error === 'string') msg = errBody.error
        } catch {
          // keep default
        }
        setPhase('input')
        setValidationError(msg)
        return
      }

      const envelope = (await apiRes.json()) as FollowUpResponse & {
        sessionId?: string | null
      }
      setSessionId(envelope.sessionId ?? null)
      const { sessionId: _ignored, ...pure } = envelope
      setResponse(pure as FollowUpResponse)
      setPhase('response')
      track('workflow_completed', { workflow: 'follow_up', manager_check: (pure as FollowUpResponse).managerApprovalWarning.trim().length > 0 })
    } catch (err) {
      clearInterval(interval)
      console.error('[follow-up] submit failed', err)
      setPhase('input')
      setValidationError('Could not reach the coach. Check your connection and try again.')
    }
  }

  const handleReset = () => {
    setPhase('input')
    setResponse(null)
    setSessionId(null)
    setValidationError(null)
    // Keep role/stage/tone/channel selections — staff member often does several follow-ups in a row
    setNotes('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (phase === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-brand-navy">{loadingMessage}</p>
      </div>
    )
  }

  if (phase === 'response' && response) {
    return (
      <FollowUpResponseDisplay
        response={response}
        sessionId={sessionId}
        stage={stage!}
        tone={tone}
        channel={channel}
        onReset={handleReset}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Role */}
      <section role="group" aria-labelledby="fu-role-label">
        <p id="fu-role-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Your role
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={role === r}
              onClick={() => setRole(r)}
              className={`text-left p-3 rounded-lg border-2 text-sm transition-colors ${
                role === r
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {ROLE_LABELS[r]}
            </button>
          ))}
        </div>
      </section>

      {/* Stage */}
      <section role="group" aria-labelledby="fu-stage-label">
        <p id="fu-stage-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Follow-up stage
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {(Object.keys(FOLLOW_UP_STAGE_LABELS) as FollowUpStage[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={stage === s}
              onClick={() => setStage(s)}
              className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                stage === s
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {FOLLOW_UP_STAGE_LABELS[s]}
            </button>
          ))}
        </div>
      </section>

      {/* Tone + Channel side-by-side */}
      <section className="grid grid-cols-2 gap-4">
        <div role="group" aria-labelledby="fu-tone-label">
          <p id="fu-tone-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
            Tone
          </p>
          <div className="space-y-1.5">
            {(Object.keys(FOLLOW_UP_TONE_LABELS) as FollowUpTone[]).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tone === t}
                onClick={() => setTone(t)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-sm transition-colors ${
                  tone === t
                    ? 'border-brand-navy bg-brand-navy text-white'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
                }`}
              >
                {FOLLOW_UP_TONE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-labelledby="fu-channel-label">
          <p id="fu-channel-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
            Channel
          </p>
          <div className="space-y-1.5">
            {(Object.keys(FOLLOW_UP_CHANNEL_LABELS) as FollowUpChannel[]).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={channel === c}
                onClick={() => setChannel(c)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-sm transition-colors ${
                  channel === c
                    ? 'border-brand-navy bg-brand-navy text-white'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
                }`}
              >
                {FOLLOW_UP_CHANNEL_LABELS[c]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Vehicle field — adapts for post-handover */}
      <section>
        <label
          htmlFor="vehicleInterest"
          className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2"
        >
          {stage === 'post_handover' ? 'Vehicle handed over' : 'Vehicle the customer is interested in'}
        </label>
        <input
          id="vehicleInterest"
          type="text"
          value={vehicleInterest}
          onChange={(e) => setVehicleInterest(e.target.value)}
          placeholder={
            stage === 'post_handover'
              ? 'e.g. new Polo Vivo, used Fortuner, new Hilux — generic only'
              : 'e.g. used Hilux, new Polo Vivo, new Fortuner'
          }
          maxLength={120}
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent"
        />
        <p className="text-xs text-gray-400 mt-1">
          Keep it generic — no registration, VIN or owner names.
        </p>
      </section>

      {/* Post-handover specific fields */}
      {stage === 'post_handover' && (
        <section className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="timeSinceHandover"
              className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2"
            >
              How long since handover?
            </label>
            <select
              id="timeSinceHandover"
              value={vehicleInterest.includes('|') ? vehicleInterest.split('|')[1] ?? '' : ''}
              onChange={(e) => {
                const base = vehicleInterest.includes('|') ? vehicleInterest.split('|')[0] : vehicleInterest
                setVehicleInterest(`${base}|${e.target.value}`)
              }}
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent"
            >
              <option value="">Select…</option>
              <option value="1–3 days">1–3 days</option>
              <option value="1 week">1 week</option>
              <option value="2 weeks">2 weeks</option>
              <option value="1 month">1 month</option>
              <option value="3 months">3 months</option>
              <option value="6 months">6 months</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="handoverGoal"
              className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2"
            >
              Goal of this check-in
            </label>
            <select
              id="handoverGoal"
              onChange={(e) => {
                // Prepend goal to notes if notes is empty
                if (!notes.trim()) setNotes(e.target.value)
              }}
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent"
            >
              <option value="">Select…</option>
              <option value="Satisfaction check — make sure they are happy">Satisfaction check</option>
              <option value="Service booking — remind about first service">Book first service</option>
              <option value="Referral — ask if they know anyone in the market">Ask for referral</option>
              <option value="Goodwill — just keeping the relationship warm">Goodwill / relationship</option>
              <option value="Outstanding promise — follow up on something we still owe them">Outstanding promise</option>
            </select>
          </div>
        </section>
      )}

      {/* Notes — adapts label and placeholder for post-handover */}
      <section>
        <label
          htmlFor="notes"
          className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2"
        >
          {stage === 'post_handover'
            ? 'Anything to note? (optional context)'
            : "What's relevant to this follow-up?"}
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          maxLength={1200}
          placeholder={
            stage === 'post_handover'
              ? 'e.g. Customer mentioned at handover they were very happy. First service is due in 3 months. No issues reported so far.'
              : 'Customer came in last Saturday with their partner. Took a test drive. Said they need to think about it. Today is Wednesday.'
          }
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
        />
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-gray-400">Anonymise — no customer name or contact details.</p>
          <span className="text-xs text-gray-400 tabular-nums">{notes.length}/1200</span>
        </div>
      </section>

      {/* Safety warning with one-click redaction */}
      {safetyBlocked && (
        <div className="rounded-lg border-2 border-red-300 bg-red-50 px-4 py-3">
          <p className="text-sm font-bold text-red-800">Personal data detected</p>
          <p className="text-sm text-red-700 mt-0.5">{safetyResult.message}</p>
          <p className="text-xs text-red-600 mt-1 leading-relaxed">
            This may contain customer or personal information. Remove private details before continuing.
          </p>
          <button
            type="button"
            onClick={() => {
              setNotes(redactText(notes))
              setVehicleInterest(redactText(vehicleInterest))
              track('redaction_applied', { workflow: 'follow_up' })
            }}
            className="mt-2 text-xs font-bold text-red-800 underline hover:text-red-900 transition-colors"
          >
            Remove personal info automatically
          </button>
        </div>
      )}

      {/* Validation error */}
      {validationError && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {validationError}
        </div>
      )}

      <button
        type="button"
        disabled={!canSubmit}
        onClick={handleSubmit}
        className="w-full rounded-xl bg-brand-navy text-white font-bold py-3.5 text-base hover:bg-brand-navy-dark transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Write the follow-up
      </button>
    </div>
  )
}
