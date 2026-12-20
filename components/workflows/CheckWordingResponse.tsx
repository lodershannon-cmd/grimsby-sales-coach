'use client'

import { useEffect, useState } from 'react'
import {
  CHECK_VERDICT_LABELS,
  CheckWordingResponse,
  DRAFT_TYPE_LABELS,
  DraftType,
} from '@/lib/types'
import CopyButton from '../CopyButton'

type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'requires_sign_in'

interface Props {
  response: CheckWordingResponse
  sessionId: string | null
  draftType: DraftType
  onReset: () => void
}

export default function CheckWordingResponseDisplay({
  response,
  sessionId,
  draftType,
  onReset,
}: Props) {
  const [savedKey, setSavedKey] = useState<SaveState>('idle')
  useEffect(() => setSavedKey('idle'), [response])

  async function saveImproved() {
    setSavedKey('saving')
    try {
      const res = await fetch('/api/saved-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          label: `Checked ${DRAFT_TYPE_LABELS[draftType]} (safer version)`,
          body: response.improvedVersion,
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

  const verdictStyle =
    response.verdict === 'safe'
      ? 'bg-green-50 border-green-300 text-green-800'
      : response.verdict === 'needs_work'
        ? 'bg-amber-50 border-amber-300 text-amber-800'
        : 'bg-red-50 border-red-300 text-red-800'

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-brand-navy/10 text-brand-navy rounded-full px-2.5 py-0.5">
          {DRAFT_TYPE_LABELS[draftType]}
        </span>
      </div>

      {/* Verdict card */}
      <div className={`mb-4 rounded-2xl border-2 p-5 ${verdictStyle}`}>
        <p className="text-xs font-bold uppercase tracking-wide opacity-80 mb-1">
          Verdict
        </p>
        <p className="text-xl font-bold mb-2">{CHECK_VERDICT_LABELS[response.verdict]}</p>
        <p className="text-sm leading-relaxed">{response.verdictReason}</p>
      </div>

      {response.managerApprovalWarning && (
        <div className="mb-4 rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-3">
          <p className="text-sm font-bold text-amber-800 mb-0.5">Manager check</p>
          <p className="text-sm text-amber-700">{response.managerApprovalWarning}</p>
        </div>
      )}

      <div className="space-y-3">
        {response.issuesFound.length > 0 && (
          <div className="rounded-lg border-l-4 border-red-400 bg-white shadow-sm">
            <div className="px-4 pt-3 pb-1">
              <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
                Issues found
              </span>
            </div>
            <div className="px-4 pb-4 pt-1">
              <ul className="space-y-1.5">
                {response.issuesFound.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-red-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="rounded-lg border-l-4 border-brand-navy bg-white shadow-sm">
          <div className="px-4 pt-3 pb-1 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
              Safer version
            </span>
            <div className="flex items-center gap-1.5">
              <CopyButton text={response.improvedVersion} label="Copy" />
              <button
                onClick={saveImproved}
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
            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line">
              {response.improvedVersion}
            </p>
          </div>
        </div>

        <div className="rounded-lg border-l-4 border-gray-300 bg-white shadow-sm">
          <div className="px-4 pt-3 pb-1">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
              Principles applied
            </span>
          </div>
          <div className="px-4 pb-4 pt-1">
            <ul className="space-y-1.5">
              {response.principlesApplied.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-gray-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-gray-200">
        <button
          onClick={onReset}
          className="w-full rounded-lg border-2 border-brand-navy text-brand-navy font-semibold py-3 text-sm hover:bg-brand-navy hover:text-white transition-colors"
        >
          Check another draft
        </button>
        <p className="text-center text-xs text-gray-400 mt-2">
          Grimsby Sales Coach — v0.3 · Built for the dealership floor
        </p>
      </div>
    </div>
  )
}
