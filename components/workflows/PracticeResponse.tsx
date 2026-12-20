'use client'

import { useEffect, useState } from 'react'
import {
  PRACTICE_MOMENT_LABELS,
  PracticeMoment,
  PracticeResponse,
} from '@/lib/types'
import CopyButton from '../CopyButton'

type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'requires_sign_in'

interface Props {
  response: PracticeResponse
  sessionId: string | null
  moment: PracticeMoment
  onReset: () => void
}

export default function PracticeResponseDisplay({
  response,
  sessionId,
  moment,
  onReset,
}: Props) {
  const [savedKey, setSavedKey] = useState<SaveState>('idle')
  useEffect(() => setSavedKey('idle'), [response])

  async function saveBetterWording() {
    setSavedKey('saving')
    try {
      const res = await fetch('/api/saved-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          label: `Practice — ${PRACTICE_MOMENT_LABELS[moment]} (better wording)`,
          body: response.betterWording,
        }),
      })
      if (res.status === 401) {
        setSavedKey('requires_sign_in')
        return
      }
      if (!res.ok) {
        setSavedKey('error')
        return
      }
      setSavedKey('saved')
    } catch {
      setSavedKey('error')
    }
  }

  const scoreColor =
    response.score >= 4
      ? 'bg-green-100 text-green-700 border-green-200'
      : response.score === 3
        ? 'bg-amber-100 text-amber-700 border-amber-200'
        : 'bg-red-100 text-red-700 border-red-200'

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-brand-navy/10 text-brand-navy rounded-full px-2.5 py-0.5">
          {PRACTICE_MOMENT_LABELS[moment]}
        </span>
      </div>

      {/* Score card — featured */}
      <div className={`mb-4 rounded-2xl border-2 ${scoreColor} p-5`}>
        <div className="flex items-center gap-4">
          <div className="text-5xl font-bold tabular-nums">
            {response.score}
            <span className="text-2xl opacity-60">/5</span>
          </div>
          <p className="text-sm leading-relaxed">{response.scoreReason}</p>
        </div>
      </div>

      {response.managerApprovalWarning && (
        <div className="mb-4 rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-3">
          <p className="text-sm font-bold text-amber-800 mb-0.5">Manager check</p>
          <p className="text-sm text-amber-700">{response.managerApprovalWarning}</p>
        </div>
      )}

      <div className="space-y-3">
        <div className="rounded-lg border-l-4 border-green-500 bg-white shadow-sm">
          <div className="px-4 pt-3 pb-1">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
              What you did well
            </span>
          </div>
          <div className="px-4 pb-4 pt-1">
            <ul className="space-y-1.5">
              {response.whatYouDidWell.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-green-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {response.whatToImprove.length > 0 ? (
          <div className="rounded-lg border-l-4 border-amber-400 bg-white shadow-sm">
            <div className="px-4 pt-3 pb-1">
              <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
                What to improve
              </span>
            </div>
            <div className="px-4 pb-4 pt-1">
              <ul className="space-y-1.5">
                {response.whatToImprove.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border-l-4 border-green-500 bg-white shadow-sm">
            <div className="px-4 py-3">
              <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
                What to improve
              </span>
              <p className="text-sm text-gray-700 mt-1">
                Nothing major — keep doing exactly this.
              </p>
            </div>
          </div>
        )}

        <div className="rounded-lg border-l-4 border-brand-navy bg-white shadow-sm">
          <div className="px-4 pt-3 pb-1 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
              A stronger version of your reply
            </span>
            <div className="flex items-center gap-1.5">
              <CopyButton text={response.betterWording} label="Copy" />
              <button
                onClick={saveBetterWording}
                disabled={savedKey === 'saving' || savedKey === 'saved'}
                className={`text-xs font-semibold rounded px-2 py-1 border transition-colors ${
                  savedKey === 'saved'
                    ? 'border-green-400 bg-green-50 text-green-700 cursor-default'
                    : savedKey === 'requires_sign_in'
                      ? 'border-amber-400 bg-amber-50 text-amber-800'
                      : savedKey === 'error'
                        ? 'border-red-400 bg-red-50 text-red-700'
                        : 'border-brand-gold/40 bg-brand-gold/10 text-brand-navy hover:bg-brand-gold/20'
                }`}
              >
                {savedKey === 'saving' && 'Saving…'}
                {savedKey === 'saved' && '✓ Saved'}
                {savedKey === 'idle' && 'Save'}
                {savedKey === 'requires_sign_in' && 'Sign in'}
                {savedKey === 'error' && 'Retry'}
              </button>
            </div>
          </div>
          <div className="px-4 pb-4 pt-1">
            <blockquote className="border-l-2 border-brand-navy/30 pl-3 italic text-sm text-gray-700 leading-relaxed">
              &ldquo;{response.betterWording}&rdquo;
            </blockquote>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              <strong>Why it works:</strong> {response.whyItWorks}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-brand-navy text-white shadow-md p-5">
          <span className="text-xs font-bold uppercase tracking-wide text-brand-gold-light">
            Try this next
          </span>
          <p className="text-sm leading-relaxed mt-1.5">{response.nextPracticeTask}</p>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-gray-200">
        <button
          onClick={onReset}
          className="w-full rounded-lg border-2 border-brand-navy text-brand-navy font-semibold py-3 text-sm hover:bg-brand-navy hover:text-white transition-colors"
        >
          Practise another reply
        </button>
        <p className="text-center text-xs text-gray-400 mt-2">
          Grimsby Sales Coach — v0.3 · Built for the dealership floor
        </p>
      </div>
    </div>
  )
}
