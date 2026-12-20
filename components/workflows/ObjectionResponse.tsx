'use client'

import { useEffect, useState } from 'react'
import {
  OBJECTION_STAGE_LABELS,
  OBJECTION_TYPE_LABELS,
  ObjectionResponse,
  ObjectionStage,
  ObjectionType,
} from '@/lib/types'
import CopyButton from '../CopyButton'
import SessionOutcomeCapture from '../SessionOutcomeCapture'

type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'requires_sign_in'

interface Props {
  response: ObjectionResponse
  sessionId: string | null
  objectionType: ObjectionType
  stage: ObjectionStage
  onReset: () => void
}

export default function ObjectionResponseDisplay({
  response,
  sessionId,
  objectionType,
  stage,
  onReset,
}: Props) {
  const [savedKey, setSavedKey] = useState<Record<string, SaveState>>({})

  useEffect(() => {
    setSavedKey({})
  }, [response])

  async function saveItem(key: string, label: string, body: string) {
    setSavedKey((s) => ({ ...s, [key]: 'saving' }))
    try {
      const res = await fetch('/api/saved-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          label: `Objection — ${OBJECTION_TYPE_LABELS[objectionType]} (${label})`,
          body,
        }),
      })
      if (res.status === 401) {
        setSavedKey((s) => ({ ...s, [key]: 'requires_sign_in' }))
        return
      }
      if (!res.ok) {
        setSavedKey((s) => ({ ...s, [key]: 'error' }))
        return
      }
      setSavedKey((s) => ({ ...s, [key]: 'saved' }))
    } catch {
      setSavedKey((s) => ({ ...s, [key]: 'error' }))
    }
  }

  return (
    <div>
      {/* Context strip */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-brand-navy/10 text-brand-navy rounded-full px-2.5 py-0.5">
          {OBJECTION_TYPE_LABELS[objectionType]}
        </span>
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-gray-100 text-gray-600 rounded-full px-2.5 py-0.5">
          {OBJECTION_STAGE_LABELS[stage]}
        </span>
      </div>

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

      <div className="space-y-3">
        {/* What customer may mean */}
        <Section label="What the customer may really mean" accent="border-blue-400">
          <p className="text-sm text-gray-700 leading-relaxed">
            {response.whatCustomerMayMean}
          </p>
        </Section>

        {/* Best response — with copy + save */}
        <Section
          label="Best response wording"
          accent="border-green-500"
          actions={
            <ActionButtons
              body={response.bestResponse}
              copyLabel="Copy"
              saveLabel="Save"
              saveState={savedKey['best'] ?? 'idle'}
              onSave={() => saveItem('best', 'Best response', response.bestResponse)}
            />
          }
        >
          <blockquote className="border-l-2 border-green-300 pl-3 italic text-sm text-gray-700 leading-relaxed">
            &ldquo;{response.bestResponse}&rdquo;
          </blockquote>
        </Section>

        {/* Questions */}
        <Section label="Questions to ask" accent="border-purple-400">
          <ul className="space-y-1.5">
            {response.questionsToAsk.map((q, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-gray-400" />
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* What not to say */}
        <Section label="What not to say" accent="border-red-400">
          <ul className="space-y-1.5">
            {response.whatNotToSay.map((q, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-red-400" />
                <span className="italic">&ldquo;{q}&rdquo;</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Alternative wording */}
        <Section
          label="Alternative wording"
          accent="border-teal-400"
          actions={
            <ActionButtons
              body={response.alternativeWording}
              copyLabel="Copy"
              saveLabel="Save"
              saveState={savedKey['alt'] ?? 'idle'}
              onSave={() => saveItem('alt', 'Alternative wording', response.alternativeWording)}
            />
          }
        >
          <blockquote className="border-l-2 border-teal-300 pl-3 italic text-sm text-gray-700 leading-relaxed">
            &ldquo;{response.alternativeWording}&rdquo;
          </blockquote>
        </Section>

        {/* Escalation */}
        <Section label="When to escalate" accent="border-orange-400">
          <p className="text-sm text-gray-700 leading-relaxed">{response.escalationTrigger}</p>
        </Section>
      </div>

      <SessionOutcomeCapture sessionId={sessionId} situationCategory="objection" />

      <div className="mt-6 pt-4 border-t border-gray-200">
        <button
          onClick={onReset}
          className="w-full rounded-lg border-2 border-brand-navy text-brand-navy font-semibold py-3 text-sm hover:bg-brand-navy hover:text-white transition-colors"
        >
          Handle another objection
        </button>
        <p className="text-center text-xs text-gray-400 mt-2">
          Grimsby Sales Coach — v0.3 · Not a substitute for management judgement
        </p>
      </div>
    </div>
  )
}

function Section({
  label,
  accent,
  actions,
  children,
}: {
  label: string
  accent: string
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className={`rounded-lg border-l-4 bg-white shadow-sm ${accent}`}>
      <div className="px-4 pt-3 pb-1 flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
          {label}
        </span>
        {actions}
      </div>
      <div className="px-4 pb-4 pt-1">{children}</div>
    </div>
  )
}

function ActionButtons({
  body,
  copyLabel,
  saveLabel,
  saveState,
  onSave,
}: {
  body: string
  copyLabel: string
  saveLabel: string
  saveState: SaveState
  onSave: () => void
}) {
  return (
    <div className="flex items-center gap-1.5">
      <CopyButton text={body} label={copyLabel} />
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
        {saveState === 'idle' && saveLabel}
        {saveState === 'requires_sign_in' && 'Sign in'}
        {saveState === 'error' && 'Retry'}
      </button>
    </div>
  )
}
