'use client'

/**
 * Grimsby Sales Coach — Deal Check
 *
 * Opt-in lost-deal process post-mortem, offered AFTER the Lost Lead Audit
 * (decision B). The sales exec taps through the road to the sale (yes / partly / no),
 * optionally adds two anonymised notes, and gets back: where it leaked, one
 * move to try to save the deal, and the one skill to build.
 *
 * Coaching, never shaming. No customer PII — notes are scanned client-side
 * and again on the server, and are never stored.
 *
 * v1 is tuned for the beginner sales executive (role defaults to that on the
 * server) so the sales exec never has to pick a role here.
 */

import { useState } from 'react'
import Link from 'next/link'
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Loader2,
  AlertTriangle,
  GraduationCap,
  LifeBuoy,
} from 'lucide-react'
import {
  DEAL_CHECK_STEP_QUESTIONS,
  DEAL_CHECK_PRICE_GAP_QUESTION,
  DEAL_CHECK_MANAGER_QUESTION,
  HABIT_AREA_LABELS,
  DealCheckAnswer,
  DealCheckManagerInvolved,
  DealCheckPriceGap,
  DealCheckResponse,
  DealCheckStep,
  HabitArea,
  UserRole,
} from '@/lib/types'
import { checkForSensitiveData } from '@/lib/safetyFilters'

const STEP_ORDER: DealCheckStep[] = [
  'meet_greet',
  'needs_analysis',
  'decision_maker',
  'walk_around',
  'test_drive',
  'proposal',
  'objection',
  'closing',
  'next_step',
]

const ANSWERS: { value: DealCheckAnswer; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'partly', label: 'Partly' },
  { value: 'no', label: 'No' },
]

const NOTE_MAX = 600

type Phase = 'questions' | 'gap' | 'notes' | 'loading' | 'result'

interface DealCheckProps {
  leadSaveRecordId: string
  role?: UserRole
  onClose: () => void
}

export default function DealCheck({ leadSaveRecordId, role, onClose }: DealCheckProps) {
  const [phase, setPhase] = useState<Phase>('questions')
  const [stepIndex, setStepIndex] = useState(0)
  const [answers, setAnswers] = useState<Partial<Record<DealCheckStep, DealCheckAnswer>>>({})
  const [factFindNotes, setFactFindNotes] = useState('')
  const [speedsNotes, setSpeedsNotes] = useState('')
  const [priceGap, setPriceGap] = useState<DealCheckPriceGap | null>(null)
  const [managerInvolved, setManagerInvolved] = useState<DealCheckManagerInvolved | null>(null)
  const [response, setResponse] = useState<DealCheckResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const totalSteps = STEP_ORDER.length
  const step = STEP_ORDER[stepIndex]

  const factSafety = checkForSensitiveData(factFindNotes)
  const speedsSafety = checkForSensitiveData(speedsNotes)
  const notesBlocked =
    (!!factFindNotes && factSafety.hasIssue) || (!!speedsNotes && speedsSafety.hasIssue)

  function selectAnswer(value: DealCheckAnswer) {
    setAnswers((prev) => ({ ...prev, [step]: value }))
    if (stepIndex < totalSteps - 1) {
      setStepIndex((i) => i + 1)
    } else {
      setPhase('gap')
    }
  }

  async function submit() {
    if (notesBlocked) {
      setError('Please remove personal information from your notes before continuing.')
      return
    }
    setError(null)
    setPhase('loading')
    try {
      const res = await fetch('/api/workflow/deal-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: role ?? 'beginner_sales_executive',
          leadSaveRecordId,
          answers,
          priceGap: priceGap ?? undefined,
          managerInvolved:
            priceGap === 'yes' ? managerInvolved ?? undefined : undefined,
          factFindNotes: factFindNotes.trim(),
          speedsNotes: speedsNotes.trim(),
        }),
      })
      if (!res.ok) {
        let msg = 'The coach is unavailable right now. Please try again.'
        try {
          const body = await res.json()
          if (body && typeof body.error === 'string') msg = body.error
        } catch {
          /* keep default */
        }
        setError(msg)
        setPhase('notes')
        return
      }
      const data = (await res.json()) as DealCheckResponse
      setResponse(data)
      setPhase('result')
    } catch {
      setError('Could not reach the coach. Check your connection and try again.')
      setPhase('notes')
    }
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (phase === 'loading') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
        <Loader2 className="w-8 h-8 text-slate-700 mx-auto mb-3 animate-spin" />
        <p className="text-sm font-semibold text-slate-900">Reading where the deal leaked…</p>
      </div>
    )
  }

  // ── Result ───────────────────────────────────────────────────────────────
  if (phase === 'result' && response) {
    const skill = response.buildThisSkill
    const area = skill?.habitArea as HabitArea | undefined
    const isProcessLeak = response.outcome === 'process_leak'
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Deal check — what happened</h2>
        </div>
        <div className="px-5 py-4 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">{response.whatProbablyHappened}</p>

          {isProcessLeak && response.biggestLeaks.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                Where it leaked
              </p>
              <ul className="space-y-1">
                {response.biggestLeaks.map((leak, i) => (
                  <li key={i} className="text-sm text-slate-800 flex gap-2">
                    <span className="text-slate-400">•</span>
                    <span>{leak}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {response.outcome === 'clean_lost_on_price' && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3">
              <p className="text-sm text-blue-900 leading-relaxed">
                You ran the road properly. This one was lost on price, not on anything you
                did wrong — that&apos;s not a coaching failure.
              </p>
            </div>
          )}

          <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wide text-green-700 mb-1 flex items-center gap-1.5">
              <LifeBuoy className="w-3.5 h-3.5" /> Save this deal
            </p>
            <p className="text-sm text-green-900 leading-relaxed">{response.saveThisDeal}</p>
          </div>

          {!!response.managerApprovalWarning?.trim() && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800 leading-relaxed">
                {response.managerApprovalWarning}
              </p>
            </div>
          )}

          {isProcessLeak && area && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" /> Build this skill
              </p>
              <p className="text-sm font-semibold text-slate-900">
                {HABIT_AREA_LABELS[area] ?? area}
              </p>
              {skill?.why && (
                <p className="text-sm text-slate-600 leading-relaxed">{skill.why}</p>
              )}
              <Link
                href={`/habit?area=${area}`}
                className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-slate-900 underline underline-offset-2 hover:text-slate-700"
              >
                Work on this skill
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {response.outcome === 'price_gap_no_manager' && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" /> The move next time
              </p>
              <p className="text-sm font-semibold text-slate-900">
                Get your manager in on the price gap — before the customer leaves.
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                You ran the road right. A price, discount or part-exchange you can&apos;t decide on
                your own is the manager&apos;s call — pull him in while the customer&apos;s still
                with you.
              </p>
              <Link
                href="/manager-help"
                className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-slate-900 underline underline-offset-2 hover:text-slate-700"
              >
                How to take it to your manager
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">Next step</p>
            <p className="text-sm text-slate-800">{response.nextStep}</p>
          </div>
        </div>
        <div className="px-5 pb-5">
          <button
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-700 transition-colors"
          >
            <CheckCircle className="w-4 h-4" /> Done
          </button>
        </div>
      </div>
    )
  }

  // ── Price gap + manager (tells a real leak apart from a price call) ─────────
  if (phase === 'gap') {
    const showManager = priceGap === 'yes'
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Two more quick ones</h2>
          <p className="text-xs text-slate-400 mt-1">
            This tells the coach if it was a step you missed — or a price call above your level.
          </p>
        </div>
        <div className="px-5 py-4">
          {!showManager ? (
            <>
              <p className="text-sm font-semibold text-slate-900 mb-3">
                {DEAL_CHECK_PRICE_GAP_QUESTION}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setPriceGap('yes')}
                  className="py-3 rounded-xl border-2 border-slate-200 bg-white text-slate-700 text-sm font-medium hover:border-slate-400 transition-all active:scale-[0.98]"
                >
                  Yes
                </button>
                <button
                  onClick={() => {
                    setPriceGap('no')
                    setManagerInvolved(null)
                    setPhase('notes')
                  }}
                  className="py-3 rounded-xl border-2 border-slate-200 bg-white text-slate-700 text-sm font-medium hover:border-slate-400 transition-all active:scale-[0.98]"
                >
                  No
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-slate-900 mb-3">
                {DEAL_CHECK_MANAGER_QUESTION}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['yes', 'partly', 'no'] as DealCheckManagerInvolved[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => {
                      setManagerInvolved(v)
                      setPhase('notes')
                    }}
                    className="py-3 rounded-xl border-2 border-slate-200 bg-white text-slate-700 text-sm font-medium capitalize hover:border-slate-400 transition-all active:scale-[0.98]"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="px-5 pb-5">
          <button
            onClick={() => {
              if (showManager) {
                setPriceGap(null)
              } else {
                setStepIndex(totalSteps - 1)
                setPhase('questions')
              }
            }}
            className="flex items-center gap-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
        </div>
      </div>
    )
  }

  // ── Notes (optional) ───────────────────────────────────────────────────────
  if (phase === 'notes') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Two quick notes (optional)</h2>
          <p className="text-xs text-slate-400 mt-1">
            Skip if you're in a hurry. No customer names, numbers or registrations.
          </p>
        </div>
        <div className="px-5 py-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              What were the main questions you asked up front?
            </label>
            <textarea
              value={factFindNotes}
              onChange={(e) => setFactFindNotes(e.target.value.slice(0, NOTE_MAX))}
              rows={2}
              placeholder="e.g. what they use the vehicle for, budget, who else decides…"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent resize-none"
            />
            {!!factFindNotes && factSafety.hasIssue && (
              <p className="text-xs text-red-600 mt-1">{factSafety.message}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Which 2-3 things mattered most to this customer? (e.g. safety, economy, performance)
            </label>
            <p className="text-xs text-slate-400 mb-1.5 leading-snug">
              A quick way to work this out is the SPEEDS needs-analysis: Safety,
              Performance, Economy, Ergonomics, Durability, Styling. Score each out
              of 10 for the customer, then sell their top 3 as benefits.
            </p>
            <textarea
              value={speedsNotes}
              onChange={(e) => setSpeedsNotes(e.target.value.slice(0, NOTE_MAX))}
              rows={2}
              placeholder="e.g. Safety, Economy, Durability"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent resize-none"
            />
            {!!speedsNotes && speedsSafety.hasIssue && (
              <p className="text-xs text-red-600 mt-1">{speedsSafety.message}</p>
            )}
          </div>
          {error && (
            <div className="px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              {error}
            </div>
          )}
        </div>
        <div className="px-5 pb-5 flex gap-3">
          <button
            onClick={() => setPhase('gap')}
            className="flex items-center gap-1 px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <button
            onClick={submit}
            disabled={notesBlocked}
            className="flex-1 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-700 transition-colors disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            Get my coaching
          </button>
        </div>
      </div>
    )
  }

  // ── Questions (one at a time) ──────────────────────────────────────────────
  const progress = Math.round((stepIndex / totalSteps) * 100)
  const currentAnswer = answers[step]
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-900">Coach me on this one</h2>
          <button
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
          >
            Skip
          </button>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-1.5">
          <div
            className="bg-slate-900 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-slate-400 mt-1.5">
          Step {stepIndex + 1} of {totalSteps}
        </p>
      </div>

      <div className="px-5 py-4">
        <p className="text-sm font-semibold text-slate-900 mb-3">
          {DEAL_CHECK_STEP_QUESTIONS[step]}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {ANSWERS.map((opt) => {
            const selected = currentAnswer === opt.value
            return (
              <button
                key={opt.value}
                onClick={() => selectAnswer(opt.value)}
                className={`py-3 rounded-xl border-2 text-sm font-medium transition-all active:scale-[0.98] ${
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      {stepIndex > 0 && (
        <div className="px-5 pb-5">
          <button
            onClick={() => setStepIndex((i) => i - 1)}
            className="flex items-center gap-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
        </div>
      )}
    </div>
  )
}
