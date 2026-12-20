'use client'

/**
 * Grimsby Sales Coach — Lost Lead Audit
 *
 * 5-question categorised audit triggered when a lead is marked "lost".
 * All answers are selected from a predefined list — no free-text customer data.
 * The optional private note is scanned for PII before submission.
 *
 * UX principles:
 *   - One question at a time — reduces cognitive load on the sales floor
 *   - Progress bar shows how close they are to done
 *   - Takes under 2 minutes
 *   - Language is never accusatory or judgmental
 *
 * UK GDPR: Only categorised answers stored — no customer PII ever.
 */

import React, { useState } from 'react'
import { ChevronRight, ChevronLeft, CheckCircle, Loader2, AlertCircle } from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// Question definitions
// ─────────────────────────────────────────────────────────────────────────────

interface AuditOption {
  value: string
  label: string
}

interface AuditQuestion {
  id: string
  field: string
  question: string
  helpText?: string
  options: AuditOption[]
}

const QUESTIONS: AuditQuestion[] = [
  {
    id: 'q1',
    field: 'q1MainReason',
    question: 'What was the main reason this lead was lost?',
    helpText: 'Be honest — this helps improve coaching for the whole team.',
    options: [
      { value: 'price_too_high',            label: 'Price was too high' },
      { value: 'finance_declined',          label: 'Finance was declined' },
      { value: 'finance_too_expensive',     label: 'Finance repayment too high' },
      { value: 'chose_competitor_vehicle',  label: 'Chose a competitor vehicle' },
      { value: 'chose_competitor_dealer',   label: 'Chose a competitor dealer' },
      { value: 'vehicle_not_available',     label: 'Vehicle not available / wrong spec' },
      { value: 'customer_changed_mind',     label: 'Customer changed their mind' },
      { value: 'customer_not_ready_to_buy', label: 'Customer not ready to buy' },
      { value: 'trade_in_value_dispute',    label: 'Part-exchange value dispute' },
      { value: 'poor_customer_experience',  label: 'Customer was unhappy with the experience' },
      { value: 'delivery_delay',            label: 'Delivery delay caused them to walk' },
      { value: 'lost_contact_ghosted',      label: 'Lost contact / customer stopped responding' },
      { value: 'other',                     label: 'Other reason' },
    ],
  },
  {
    id: 'q2',
    field: 'q2CouldHaveSaved',
    question: 'Do you think this lead could have been saved?',
    helpText: 'Honest reflection — not about blame.',
    options: [
      { value: 'yes_different_price',          label: 'Yes — with a different price approach' },
      { value: 'yes_better_finance_options',   label: 'Yes — with better finance options' },
      { value: 'yes_faster_follow_up',         label: 'Yes — with faster follow-up' },
      { value: 'yes_different_vehicle_shown',  label: 'Yes — by showing a different vehicle' },
      { value: 'yes_involved_manager_earlier', label: 'Yes — by involving the manager earlier' },
      { value: 'yes_better_communication',     label: 'Yes — with better communication' },
      { value: 'possibly_with_more_time',      label: 'Possibly — with more time' },
      { value: 'no_customer_decision_was_final', label: 'No — customer decision was final' },
      { value: 'unknown',                      label: 'Not sure' },
    ],
  },
  {
    id: 'q3',
    field: 'q3AdviceUsed',
    question: 'Did you use the coaching advice from Grimsby Sales Coach on this lead?',
    options: [
      { value: 'yes_used_all_advice',      label: 'Yes — used all of it' },
      { value: 'yes_used_some_advice',     label: 'Yes — used some of it' },
      { value: 'no_situation_changed',     label: 'No — the situation changed before I could' },
      { value: 'no_did_not_have_time',     label: 'No — did not have time' },
      { value: 'no_felt_it_would_not_help', label: 'No — did not think it would help' },
      { value: 'not_applicable',           label: 'Not applicable for this situation' },
    ],
  },
  {
    id: 'q4',
    field: 'q4ManagerInvolved',
    question: 'Was your manager involved in handling this lead?',
    options: [
      { value: 'yes_early_in_process',       label: 'Yes — early in the process' },
      { value: 'yes_after_customer_pushback', label: 'Yes — after the customer pushed back' },
      { value: 'yes_at_last_moment',         label: 'Yes — but only at the last moment' },
      { value: 'no_should_have_earlier',     label: 'No — and I should have involved them earlier' },
      { value: 'no_not_required',            label: 'No — it was not required' },
      { value: 'no_could_not_reach_manager', label: 'No — could not reach my manager' },
    ],
  },
  {
    id: 'q5',
    field: 'q5FollowUpPlanned',
    question: 'Is there any chance of revisiting this customer in future?',
    options: [
      { value: 'yes_in_1_to_3_months',               label: 'Yes — in 1 to 3 months' },
      { value: 'yes_in_3_to_6_months',               label: 'Yes — in 3 to 6 months' },
      { value: 'yes_if_situation_changes',           label: 'Yes — if their situation changes' },
      { value: 'no_customer_not_interested',         label: 'No — customer is not interested' },
      { value: 'no_customer_went_elsewhere_permanently', label: 'No — they have committed elsewhere' },
      { value: 'unknown',                            label: 'Not sure' },
    ],
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type AuditAnswers = Record<string, string>

interface LostLeadAuditProps {
  /** The lead save record ID to attach this audit to */
  recordId: string
  /** Called when audit is successfully submitted */
  onComplete: () => void
  /** Called if the user skips the audit entirely */
  onSkip?: () => void
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function LostLeadAudit({
  recordId,
  onComplete,
  onSkip,
}: LostLeadAuditProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<AuditAnswers>({})
  const [privateNote, setPrivateNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const totalSteps = QUESTIONS.length
  const question = QUESTIONS[currentStep]
  const isLastQuestion = currentStep === totalSteps - 1
  const currentAnswer = answers[question.field]
  const progress = Math.round(((currentStep) / totalSteps) * 100)

  const handleSelectAnswer = (value: string) => {
    setAnswers((prev) => ({ ...prev, [question.field]: value }))
    setError(null)
  }

  const handleNext = () => {
    if (!currentAnswer) {
      setError('Please select an answer to continue.')
      return
    }
    setError(null)
    setCurrentStep((prev) => prev + 1)
  }

  const handleBack = () => {
    setError(null)
    setCurrentStep((prev) => prev - 1)
  }

  const handleSubmit = async () => {
    if (!currentAnswer) {
      setError('Please select an answer to continue.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const payload: Record<string, string> = {
        q1MainReason: answers['q1MainReason'],
        q2CouldHaveSaved: answers['q2CouldHaveSaved'],
        q3AdviceUsed: answers['q3AdviceUsed'],
        q4ManagerInvolved: answers['q4ManagerInvolved'],
        q5FollowUpPlanned: answers['q5FollowUpPlanned'],
      }
      if (privateNote.trim()) {
        payload.privateNote = privateNote.trim()
      }

      const res = await fetch(`/api/lead-save/${recordId}/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json()
        // Handle UK GDPR rejection from server
        if (res.status === 422 && data.flags) {
          setError(
            'Your note contains personal information that cannot be stored. ' +
            'Please remove customer names, phone numbers, or registration plates.'
          )
          return
        }
        throw new Error(data.error ?? 'Failed to submit audit')
      }

      setDone(true)
      setTimeout(() => onComplete(), 1500)
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Completion state ───────────────────────────────────────────────────────
  if (done) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
        <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-900 mb-1">
          Audit submitted
        </h3>
        <p className="text-sm text-slate-500">
          Thank you — this helps improve coaching for you and the whole team.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Lost Lead — Quick Audit
          </h2>
          {onSkip && (
            <button
              onClick={onSkip}
              className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
            >
              Skip
            </button>
          )}
        </div>
        {/* Progress bar */}
        <div className="w-full bg-slate-100 rounded-full h-1.5">
          <div
            className="bg-slate-900 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-slate-400 mt-1.5">
          Question {currentStep + 1} of {totalSteps}
        </p>
      </div>

      {/* Question */}
      <div className="px-5 py-4">
        <p className="text-sm font-semibold text-slate-900 mb-1">
          {question.question}
        </p>
        {question.helpText && (
          <p className="text-xs text-slate-400 mb-3">{question.helpText}</p>
        )}

        <div className="space-y-2">
          {question.options.map((opt) => {
            const isSelected = currentAnswer === opt.value
            return (
              <button
                key={opt.value}
                onClick={() => handleSelectAnswer(opt.value)}
                className={`
                  w-full text-left px-4 py-3 rounded-xl border-2 text-sm transition-all active:scale-[0.98]
                  ${isSelected
                    ? 'border-slate-900 bg-slate-900 text-white font-medium'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'}
                `}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        {/* Private note (last question only) */}
        {isLastQuestion && (
          <div className="mt-4">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Private note for your manager{' '}
              <span className="text-slate-400 font-normal">(optional — max 300 chars)</span>
            </label>
            <textarea
              value={privateNote}
              onChange={(e) => setPrivateNote(e.target.value.slice(0, 300))}
              placeholder="Any context worth noting? Do not include customer names, phone numbers, or registration plates."
              rows={3}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent resize-none"
            />
            <div className="flex items-center gap-1.5 mt-1.5">
              <AlertCircle className="w-3 h-3 text-slate-400 flex-shrink-0" />
              <p className="text-xs text-slate-400">
                No customer names, phone numbers, or registration plates.
              </p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-3 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="px-5 pb-5 flex gap-3">
        {currentStep > 0 && (
          <button
            onClick={handleBack}
            className="flex items-center gap-1 px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>
        )}
        <button
          onClick={isLastQuestion ? handleSubmit : handleNext}
          disabled={!currentAnswer || submitting}
          className={`
            flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all
            ${currentAnswer && !submitting
              ? 'bg-slate-900 text-white hover:bg-slate-700 active:scale-95'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'}
          `}
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Submitting…
            </>
          ) : isLastQuestion ? (
            <>
              Submit Audit
              <CheckCircle className="w-4 h-4" />
            </>
          ) : (
            <>
              Next
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  )
}
