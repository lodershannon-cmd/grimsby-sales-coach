'use client'

import { useEffect, useState } from 'react'
import {
  HABIT_AREA_LABELS,
  HABIT_STATE_LABELS,
  HabitArea,
  HabitResponse,
  HabitState,
} from '@/lib/types'
import CopyButton from '../CopyButton'

type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'requires_sign_in'

interface Props {
  response: HabitResponse
  sessionId: string | null
  habitArea: HabitArea
  state: HabitState
  onReset: () => void
}

export default function HabitResponseDisplay({
  response,
  sessionId,
  habitArea,
  state,
  onReset,
}: Props) {
  const [saveTodayState, setSaveTodayState] = useState<SaveState>('idle')
  useEffect(() => setSaveTodayState('idle'), [response])

  async function saveTodayAction() {
    setSaveTodayState('saving')
    try {
      const res = await fetch('/api/saved-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          label: `Habit — ${HABIT_AREA_LABELS[habitArea]} (today's action)`,
          body: response.todayAction,
        }),
      })
      if (res.status === 401) {
        setSaveTodayState('requires_sign_in')
        return
      }
      if (!res.ok) {
        setSaveTodayState('error')
        return
      }
      setSaveTodayState('saved')
    } catch {
      setSaveTodayState('error')
    }
  }

  return (
    <div>
      {/* Context strip */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-brand-navy/10 text-brand-navy rounded-full px-2.5 py-0.5">
          {HABIT_AREA_LABELS[habitArea]}
        </span>
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-gray-100 text-gray-600 rounded-full px-2.5 py-0.5">
          {HABIT_STATE_LABELS[state]}
        </span>
      </div>

      {/* Manager warning (rare for habits) */}
      {response.managerApprovalWarning && (
        <div className="mb-4 rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-3">
          <p className="text-sm font-bold text-amber-800 mb-0.5">Manager check</p>
          <p className="text-sm text-amber-700">{response.managerApprovalWarning}</p>
        </div>
      )}

      <div className="space-y-3">
        {/* Why it matters */}
        <div className="rounded-lg border-l-4 border-blue-400 bg-white shadow-sm">
          <div className="px-4 pt-3 pb-1">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
              Why this matters on the floor
            </span>
          </div>
          <div className="px-4 pb-4 pt-1">
            <p className="text-sm text-gray-700 leading-relaxed">{response.whyItMatters}</p>
          </div>
        </div>

        {/* Today's action — featured */}
        <div className="rounded-2xl bg-brand-navy text-white shadow-md p-5">
          <div className="flex items-start justify-between gap-3 mb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-brand-gold-light">
              Today — one thing
            </span>
            <div className="flex items-center gap-1.5">
              <CopyButton text={response.todayAction} label="Copy" />
              <button
                onClick={saveTodayAction}
                disabled={saveTodayState === 'saving' || saveTodayState === 'saved'}
                className={`text-xs font-semibold rounded px-2 py-1 border transition-colors ${
                  saveTodayState === 'saved'
                    ? 'border-green-300 bg-green-100 text-green-800 cursor-default'
                    : saveTodayState === 'requires_sign_in'
                      ? 'border-amber-300 bg-amber-100 text-amber-800'
                      : saveTodayState === 'error'
                        ? 'border-red-300 bg-red-100 text-red-800'
                        : 'border-brand-gold/60 bg-brand-gold/20 text-white hover:bg-brand-gold/30'
                }`}
              >
                {saveTodayState === 'saving' && 'Saving…'}
                {saveTodayState === 'saved' && '✓ Saved'}
                {saveTodayState === 'idle' && 'Save'}
                {saveTodayState === 'requires_sign_in' && 'Sign in'}
                {saveTodayState === 'error' && 'Retry'}
              </button>
            </div>
          </div>
          <p className="text-base leading-relaxed">{response.todayAction}</p>
        </div>

        {/* This week checklist */}
        <div className="rounded-lg border-l-4 border-green-500 bg-white shadow-sm">
          <div className="px-4 pt-3 pb-1">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
              This week
            </span>
          </div>
          <div className="px-4 pb-4 pt-1">
            <ul className="space-y-2">
              {response.thisWeekChecklist.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="flex-shrink-0 w-5 h-5 rounded border-2 border-gray-300 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Common pitfalls */}
        <div className="rounded-lg border-l-4 border-red-400 bg-white shadow-sm">
          <div className="px-4 pt-3 pb-1">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
              Common pitfalls
            </span>
          </div>
          <div className="px-4 pb-4 pt-1">
            <ul className="space-y-1.5">
              {response.commonPitfalls.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-red-400" />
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
          Work on another habit
        </button>
        <p className="text-center text-xs text-gray-400 mt-2">
          Grimsby Sales Coach — v0.3 · Built for the dealership floor
        </p>
      </div>
    </div>
  )
}
