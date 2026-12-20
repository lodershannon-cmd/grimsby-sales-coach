'use client'

/**
 * Grimsby Sales Coach — Follow-up workflow response display
 *
 * Shows the three message variants, why-it-works, next step, and the
 * manager-approval warning when relevant. Each message variant has a
 * Copy and Save action so the staff member can move fast.
 */

import { useEffect, useState } from 'react'
import {
  FOLLOW_UP_CHANNEL_LABELS,
  FOLLOW_UP_STAGE_LABELS,
  FOLLOW_UP_TONE_LABELS,
  FollowUpChannel,
  FollowUpResponse,
  FollowUpStage,
  FollowUpTone,
} from '@/lib/types'
import CopyButton from '../CopyButton'
import SessionOutcomeCapture from '../SessionOutcomeCapture'

type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'requires_sign_in'

interface Props {
  response: FollowUpResponse
  sessionId: string | null
  stage: FollowUpStage
  tone: FollowUpTone
  channel: FollowUpChannel
  onReset: () => void
}

export default function FollowUpResponseDisplay({
  response,
  sessionId,
  stage,
  tone,
  channel,
  onReset,
}: Props) {
  const [savedVariant, setSavedVariant] = useState<Record<string, SaveState>>({})

  useEffect(() => {
    setSavedVariant({})
  }, [response])

  async function saveVariant(label: string, body: string) {
    const key = label
    setSavedVariant((s) => ({ ...s, [key]: 'saving' }))
    try {
      const res = await fetch('/api/saved-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          label: `Follow-up — ${FOLLOW_UP_STAGE_LABELS[stage]} (${label})`,
          body,
        }),
      })
      if (res.status === 401) {
        setSavedVariant((s) => ({ ...s, [key]: 'requires_sign_in' }))
        return
      }
      if (!res.ok) {
        setSavedVariant((s) => ({ ...s, [key]: 'error' }))
        return
      }
      setSavedVariant((s) => ({ ...s, [key]: 'saved' }))
    } catch {
      setSavedVariant((s) => ({ ...s, [key]: 'error' }))
    }
  }

  return (
    <div>
      {/* Context strip */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-brand-navy/10 text-brand-navy rounded-full px-2.5 py-0.5">
          {FOLLOW_UP_STAGE_LABELS[stage]}
        </span>
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-gray-100 text-gray-600 rounded-full px-2.5 py-0.5">
          {FOLLOW_UP_TONE_LABELS[tone]} tone
        </span>
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-gray-100 text-gray-600 rounded-full px-2.5 py-0.5">
          {FOLLOW_UP_CHANNEL_LABELS[channel]}
        </span>
      </div>

      {/* Manager approval warning */}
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
              <p className="text-sm font-bold text-amber-800">Manager check</p>
              <p className="text-sm text-amber-700 mt-0.5">
                {response.managerApprovalWarning}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Three variants */}
      <div className="space-y-3">
        <Variant
          label="Best response"
          accent="border-green-500"
          body={response.bestResponse}
          saveState={savedVariant['Best response'] ?? 'idle'}
          onSave={() => saveVariant('Best response', response.bestResponse)}
        />
        <Variant
          label="Warmer variant"
          accent="border-blue-400"
          body={response.warmerVariant}
          saveState={savedVariant['Warmer variant'] ?? 'idle'}
          onSave={() => saveVariant('Warmer variant', response.warmerVariant)}
        />
        <Variant
          label="Shorter variant"
          accent="border-purple-400"
          body={response.shorterVariant}
          saveState={savedVariant['Shorter variant'] ?? 'idle'}
          onSave={() => saveVariant('Shorter variant', response.shorterVariant)}
        />
      </div>

      {/* Why it works */}
      <div className="mt-3 rounded-lg border-l-4 border-gray-300 bg-white shadow-sm px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-1">
          Why it works
        </p>
        <p className="text-sm text-gray-700 leading-relaxed">{response.whyItWorks}</p>
      </div>

      {/* Next step */}
      <div className="mt-3 rounded-lg bg-brand-navy text-white px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-wide text-blue-200 mb-1">
          Next step
        </p>
        <p className="text-sm leading-relaxed">{response.nextStep}</p>
      </div>

      <SessionOutcomeCapture sessionId={sessionId} situationCategory="follow_up" />

      {/* New / back */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <button
          onClick={onReset}
          className="w-full rounded-lg border-2 border-brand-navy text-brand-navy font-semibold py-3 text-sm hover:bg-brand-navy hover:text-white transition-colors"
        >
          Write another follow-up
        </button>
        <p className="text-center text-xs text-gray-400 mt-2">
          Grimsby Sales Coach — v0.3 · Not a substitute for management judgement
        </p>
      </div>
    </div>
  )
}

function Variant({
  label,
  accent,
  body,
  saveState,
  onSave,
}: {
  label: string
  accent: string
  body: string
  saveState: SaveState
  onSave: () => void
}) {
  return (
    <div className={`rounded-lg border-l-4 bg-white shadow-sm ${accent}`}>
      <div className="px-4 pt-3 pb-1 flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <CopyButton text={body} label="Copy" />
          <button
            onClick={onSave}
            disabled={saveState === 'saving' || saveState === 'saved'}
            className={`text-xs font-semibold rounded px-2 py-1 border transition-colors ${
              saveState === 'saved'
                ? 'border-green-400 bg-green-50 text-green-700 cursor-default'
                : saveState === 'requires_sign_in'
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : saveState === 'error'
                    ? 'border-red-400 bg-red-50 text-red-700'
                    : 'border-brand-gold/40 bg-brand-gold/10 text-brand-navy hover:bg-brand-gold/20'
            }`}
          >
            {saveState === 'saving' && 'Saving…'}
            {saveState === 'saved' && '✓ Saved'}
            {saveState === 'idle' && 'Save'}
            {saveState === 'requires_sign_in' && 'Sign in'}
            {saveState === 'error' && 'Retry'}
          </button>
        </div>
      </div>
      <div className="px-4 pb-4">
        <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line">{body}</p>
      </div>
    </div>
  )
}
