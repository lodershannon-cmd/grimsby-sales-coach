'use client'

/**
 * Grimsby Sales Coach — Approved template editor
 *
 * Single component that handles both CREATE and EDIT. Used inline on
 * /manager/templates. POSTs to /api/manager/templates (create) or PATCH
 * with ?id= (edit). Reloads the page on success so the server-rendered
 * list refreshes.
 */

import { useRouter } from 'next/navigation'
import { useState } from 'react'

const SUGGESTED_CATEGORIES = [
  'Follow-up',
  'Objection',
  'Complaint',
  'Part-exchange',
  'Finance',
  'Delivery',
  'Handover',
  'Greeting',
  'Other',
]

export type TemplateValues = {
  id?: string
  category: string
  title: string
  body: string
}

export default function TemplateEditor({
  initial,
  onClose,
}: {
  initial?: TemplateValues
  onClose?: () => void
}) {
  const router = useRouter()
  const isEdit = !!initial?.id

  const [category, setCategory] = useState(initial?.category ?? 'Other')
  const [title, setTitle] = useState(initial?.title ?? '')
  const [body, setBody] = useState(initial?.body ?? '')
  const [state, setState] = useState<'idle' | 'submitting' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const canSubmit = title.trim().length > 0 && body.trim().length > 0 && state !== 'submitting'

  async function submit() {
    if (!canSubmit) return
    setState('submitting')
    setErrorMsg(null)

    try {
      const url = isEdit
        ? `/api/manager/templates?id=${encodeURIComponent(initial!.id!)}`
        : '/api/manager/templates'
      const method = isEdit ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: category.trim(),
          title: title.trim(),
          body: body.trim(),
        }),
      })

      if (!res.ok) {
        let msg = 'Could not save the template.'
        try {
          const errBody = await res.json()
          if (errBody && typeof errBody.error === 'string') msg = errBody.error
        } catch { /* keep */ }
        setErrorMsg(msg)
        setState('error')
        return
      }
      // Reload to refresh the server-rendered list
      router.refresh()
      if (!isEdit) {
        setCategory('Other')
        setTitle('')
        setBody('')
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
        {isEdit ? 'Edit template' : 'Create a new approved template'}
      </h3>

      <div className="space-y-3">
        <div role="group" aria-labelledby="te-category-label">
          <p id="te-category-label" className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
            Category
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={`text-xs font-medium rounded-full px-2.5 py-1 border transition-colors ${
                  category === c
                    ? 'border-brand-navy bg-brand-navy text-white'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="te-title" className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
            Title
          </label>
          <input
            id="te-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder='e.g. "Delivery delay — initial customer message"'
            maxLength={200}
            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="te-body" className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
            Wording
          </label>
          <textarea
            id="te-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            maxLength={5000}
            placeholder="The exact wording you want your team to use for this situation. Anonymise — no customer names."
            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
          />
          <p className="text-[10px] text-gray-400 mt-1 tabular-nums">
            {body.length}/5000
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
                : 'Create template'}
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
