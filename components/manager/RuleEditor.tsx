'use client'

/**
 * Grimsby Sales Coach — Dealership rule editor
 *
 * Manager writes plain-English policy text that gets injected into every
 * workflow prompt for staff at this dealership. Examples:
 *
 *   "We only do part-exchange valuations through the sales manager —
 *   never give a verbal indication on the floor."
 *
 *   "If a customer mentions a competitor quote, we ask for it in writing
 *   before any commercial discussion."
 *
 *   "We do not match online prices; we add value with service plans and
 *   accessories instead."
 *
 * Handles both create and edit modes. POSTs to /api/manager/rules or
 * PATCHes with ?id=. Reloads the page on success.
 */

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export type RuleValues = {
  id?: string
  rule_key?: string
  rule_text: string
}

export default function RuleEditor({
  initial,
  onClose,
}: {
  initial?: RuleValues
  onClose?: () => void
}) {
  const router = useRouter()
  const isEdit = !!initial?.id

  const [ruleKey, setRuleKey] = useState(initial?.rule_key ?? '')
  const [ruleText, setRuleText] = useState(initial?.rule_text ?? '')
  const [state, setState] = useState<'idle' | 'submitting' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const canSubmit = ruleText.trim().length > 0 && state !== 'submitting'

  async function submit() {
    if (!canSubmit) return
    setState('submitting')
    setErrorMsg(null)

    try {
      const url = isEdit
        ? `/api/manager/rules?id=${encodeURIComponent(initial!.id!)}`
        : '/api/manager/rules'
      const method = isEdit ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rule_key: ruleKey.trim() || undefined,
          rule_text: ruleText.trim(),
        }),
      })

      if (!res.ok) {
        let msg = 'Could not save the rule.'
        try {
          const errBody = await res.json()
          if (errBody && typeof errBody.error === 'string') msg = errBody.error
        } catch { /* keep */ }
        setErrorMsg(msg)
        setState('error')
        return
      }
      router.refresh()
      if (!isEdit) {
        setRuleKey('')
        setRuleText('')
      }
      setState('idle')
      onClose?.()
    } catch {
      setErrorMsg('Could not reach the server. Please try again.')
      setState('error')
    }
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">
        {isEdit ? 'Edit dealership rule' : 'Add a new dealership rule'}
      </h3>

      <div className="space-y-3">
        <div>
          <label htmlFor="re-key" className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
            Short name <span className="font-normal text-gray-400 normal-case">(optional)</span>
          </label>
          <input
            id="re-key"
            type="text"
            value={ruleKey}
            onChange={(e) => setRuleKey(e.target.value)}
            placeholder='e.g. "part-exchange policy" or "competitor quotes"'
            maxLength={80}
            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent"
          />
          <p className="text-[10px] text-gray-400 mt-1">
            If left blank, a short name is derived from your rule text.
          </p>
        </div>

        <div>
          <label htmlFor="re-text" className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
            Rule text
          </label>
          <textarea
            id="re-text"
            value={ruleText}
            onChange={(e) => setRuleText(e.target.value)}
            rows={5}
            maxLength={4000}
            placeholder='e.g. "We only do part-exchange valuations through the sales manager — never give a verbal indication on the floor."'
            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
          />
          <p className="text-[10px] text-gray-400 mt-1 tabular-nums">
            {ruleText.length}/4000
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={submit}
            className="flex-1 rounded-lg bg-brand-navy text-white font-semibold py-2.5 text-sm hover:bg-brand-navy-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {state === 'submitting'
              ? 'Saving…'
              : isEdit
                ? 'Save changes'
                : 'Add rule'}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 bg-white text-gray-700 font-semibold py-2.5 px-4 text-sm hover:border-brand-navy/40 transition-colors"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
