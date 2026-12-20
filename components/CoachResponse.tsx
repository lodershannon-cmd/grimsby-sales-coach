'use client'

import React, { useEffect, useState } from 'react'
import {
  CATEGORY_LABELS,
  CoachResponse as CoachResponseType,
  SituationCategory,
  UserRole,
} from '@/lib/types'
import CopyButton from './CopyButton'

interface SectionProps {
  label: string
  accent: string
  icon: string
  children: React.ReactNode
  copyText?: string
  copyLabel?: string
  featured?: boolean
}

function Section({
  label,
  accent,
  icon,
  children,
  copyText,
  copyLabel,
  featured,
}: SectionProps) {
  return (
    <div
      className={`rounded-xl border-l-4 shadow-sm ${
        featured
          ? 'bg-green-50 border-green-500'
          : `bg-white ${accent}`
      }`}
    >
      <div className="px-4 pt-3 pb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-base leading-none">{icon}</span>
          <span
            className={`text-xs font-bold uppercase tracking-wide ${
              featured ? 'text-green-700' : 'text-gray-500'
            }`}
          >
            {label}
          </span>
        </div>
        {copyText && (
          <CopyButton text={copyText} label={copyLabel ?? 'Copy'} />
        )}
      </div>
      <div className="px-4 pb-4">{children}</div>
    </div>
  )
}

function BulletList({
  items,
  variant = 'default',
}: {
  items: string[]
  variant?: 'default' | 'warning'
}) {
  if (variant === 'warning') {
    return (
      <ul className="space-y-2 mt-1">
        {items.map((item, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2"
          >
            <span className="flex-shrink-0 font-bold text-red-400 mt-0.5 leading-none">
              ✕
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <ul className="space-y-1.5 mt-1">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
          <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-gray-400" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

interface CoachResponseProps {
  response: CoachResponseType
  role: UserRole | null
  category: SituationCategory | null
  sessionId?: string | null
  onReset: () => void
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'requires_sign_in'

export default function CoachResponse({
  response,
  role,
  category,
  sessionId,
  onReset,
}: CoachResponseProps) {
  const [feedback, setFeedback] = useState<
    'helpful' | 'not_quite_right' | null
  >(null)
  const [saveState, setSaveState] = useState<SaveState>('idle')

  // Reset feedback + save state when a new response is shown
  useEffect(() => {
    setFeedback(null)
    setSaveState('idle')
  }, [response])

  const handleSaveWording = async () => {
    if (saveState === 'saving' || saveState === 'saved') return
    setSaveState('saving')
    const label = category ? CATEGORY_LABELS[category] : 'Coaching reply'
    try {
      const res = await fetch('/api/saved-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId ?? null,
          label,
          body: response.suggestedWording,
        }),
      })
      if (res.status === 401) {
        setSaveState('requires_sign_in')
        return
      }
      if (!res.ok) {
        setSaveState('error')
        return
      }
      setSaveState('saved')
    } catch {
      setSaveState('error')
    }
  }

  // Fire-and-forget feedback capture. The user sees the thank-you message
  // immediately regardless of whether the POST succeeds — feedback capture
  // must never disrupt the dealership user's flow.
  const submitFeedback = (type: 'helpful' | 'not_quite_right') => {
    setFeedback(type)
    if (!role || !category) return
    void fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, category, feedbackType: type }),
    }).catch(() => {
      // Silent — feedback is best-effort, never user-facing.
    })
  }

  return (
    <div>
      {/* Manager approval warning — shown prominently at top if present */}
      {response.managerApprovalWarning && (
        <div className="mb-4 rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-3">
          <div className="flex items-start gap-2">
            <svg
              className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <div>
              <p className="text-sm font-bold text-amber-800">
                Manager check required
              </p>
              <p className="text-sm text-amber-700 mt-0.5">
                {response.managerApprovalWarning}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 7 content sections */}
      <div className="space-y-3">
        <Section
          label="What's happening"
          icon="🔍"
          accent="border-blue-400"
        >
          <p className="text-sm text-gray-700 mt-1 leading-relaxed">
            {response.situationRead}
          </p>
        </Section>

        <Section
          label="What to do right now"
          icon="⚡"
          accent="border-brand-navy"
        >
          <p className="text-sm text-gray-700 mt-1 leading-relaxed">
            {response.immediateResponse}
          </p>
        </Section>

        <Section
          label="Ask the customer"
          icon="❓"
          accent="border-purple-400"
        >
          <BulletList items={response.questionsToAsk} />
        </Section>

        <Section
          label="Avoid saying this"
          icon="🚫"
          accent="border-red-400"
        >
          <BulletList items={response.whatNotToSay} variant="warning" />
        </Section>

        {/* Featured section — most actionable, visually dominant */}
        <Section
          label="Use this wording"
          icon="💬"
          accent="border-green-500"
          featured
          copyText={response.suggestedWording}
          copyLabel="Copy wording"
        >
          <p className="mt-2 text-base font-medium text-gray-900 leading-relaxed">
            &ldquo;{response.suggestedWording}&rdquo;
          </p>
        </Section>

        <Section
          label="When to get your manager"
          icon="📢"
          accent="border-orange-400"
        >
          <p className="text-sm text-gray-700 mt-1 leading-relaxed">
            {response.escalationTrigger}
          </p>
        </Section>

        <Section
          label="Log this in your CRM"
          icon="📋"
          accent="border-gray-400"
          copyText={response.crmNote}
          copyLabel="Copy note"
        >
          <p className="mt-1 font-mono text-xs text-gray-600 bg-gray-50 rounded px-3 py-2 leading-relaxed">
            {response.crmNote}
          </p>
        </Section>

        {/* #8 — Follow-up timing (9-part framework). Always visible.
            Falls back gracefully for older sessions that have no value. */}
        <Section
          label="Follow-up timing"
          icon="⏰"
          accent="border-teal-400"
        >
          <p className="text-sm text-gray-700 mt-1 leading-relaxed">
            {response.followUpTiming && response.followUpTiming.trim().length > 0
              ? response.followUpTiming
              : 'Agree the next follow-up timing with your sales manager — channel, timing and what to confirm.'}
          </p>
        </Section>

        {/* #9 — Compliance warning (9-part framework). Always visible as the
            structural ninth item. Mirrors the top safety banner content, but
            ensures the user counts 9 labelled sections in every response. */}
        <Section
          label="Compliance warning"
          icon="🛡️"
          accent="border-amber-400"
        >
          <p className="text-sm text-gray-700 mt-1 leading-relaxed">
            {response.managerApprovalWarning && response.managerApprovalWarning.trim().length > 0
              ? response.managerApprovalWarning
              : 'No commercial, legal, finance, warranty, part-exchange, delivery, refund or policy element in this situation — no manager approval needed for this one. Standard professional conduct still applies.'}
          </p>
        </Section>
      </div>

      {/* Feedback + new situation */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        {/* Feedback prompt */}
        {feedback === null ? (
          <div className="mb-4">
            <p className="text-center text-sm font-semibold text-gray-700 mb-2.5">
              Was this guidance helpful?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => submitFeedback('helpful')}
                className="flex-1 rounded-lg border-2 border-gray-200 bg-white text-gray-700 font-medium py-2.5 text-sm hover:border-green-500 hover:bg-green-50 hover:text-green-700 transition-colors"
              >
                This was helpful
              </button>
              <button
                onClick={() => submitFeedback('not_quite_right')}
                className="flex-1 rounded-lg border-2 border-gray-200 bg-white text-gray-700 font-medium py-2.5 text-sm hover:border-amber-500 hover:bg-amber-50 hover:text-amber-700 transition-colors"
              >
                {"This wasn't quite right"}
              </button>
            </div>
          </div>
        ) : (
          <div
            className="mb-4 rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 text-center"
            role="status"
            aria-live="polite"
          >
            <p className="text-sm text-gray-700">
              {"Thanks — we'll improve the coach with this feedback."}
            </p>
          </div>
        )}

        {/* Save wording — visible to all users; sign-in nudge for anons */}
        <button
          onClick={
            saveState === 'requires_sign_in'
              ? () => { window.location.href = '/sign-in?next=/coach' }
              : handleSaveWording
          }
          disabled={saveState === 'saving' || saveState === 'saved'}
          className={`w-full rounded-lg font-semibold py-3 text-sm mb-2 transition-colors border-2 ${
            saveState === 'saved'
              ? 'border-green-500 bg-green-50 text-green-700 cursor-default'
              : saveState === 'requires_sign_in'
                ? 'border-amber-400 bg-amber-50 text-amber-800'
                : saveState === 'error'
                  ? 'border-red-400 bg-red-50 text-red-700'
                  : 'border-brand-gold/40 bg-brand-gold/10 text-brand-navy hover:bg-brand-gold/20'
          }`}
        >
          {saveState === 'saving' && 'Saving…'}
          {saveState === 'saved' && '✓ Saved — find it in Saved replies on Home'}
          {saveState === 'idle' && 'Save this wording'}
          {saveState === 'requires_sign_in' && 'Sign in to save replies'}
          {saveState === 'error' && 'Could not save — try again'}
        </button>

        <button
          onClick={onReset}
          className="w-full rounded-lg border-2 border-brand-navy text-brand-navy font-semibold py-3 text-sm hover:bg-brand-navy hover:text-white transition-colors"
        >
          New situation
        </button>
        <p className="text-center text-xs text-gray-400 mt-2">
          Grimsby Sales Coach — v0.3 · Not a substitute for management judgement
        </p>
      </div>
    </div>
  )
}
    