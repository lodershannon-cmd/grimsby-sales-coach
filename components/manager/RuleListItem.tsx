'use client'

/**
 * Grimsby Sales Coach — single dealership rule row
 *
 * Inline Edit + Delete actions. Edit swaps to RuleEditor inline.
 */

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import RuleEditor, { RuleValues } from './RuleEditor'

export type RuleRow = RuleValues & {
  id: string
  active: boolean
  updated_at: string
}

function humanise(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function RuleListItem({ rule }: { rule: RuleRow }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [deletingState, setDeletingState] = useState<'idle' | 'confirm' | 'deleting'>('idle')

  if (editing) {
    return (
      <RuleEditor
        initial={{
          id: rule.id,
          rule_key: rule.rule_key,
          rule_text: rule.rule_text,
        }}
        onClose={() => setEditing(false)}
      />
    )
  }

  async function doDelete() {
    setDeletingState('deleting')
    try {
      const res = await fetch(
        `/api/manager/rules?id=${encodeURIComponent(rule.id)}`,
        { method: 'DELETE' }
      )
      if (!res.ok) {
        setDeletingState('confirm')
        return
      }
      router.refresh()
    } catch {
      setDeletingState('confirm')
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-navy">
        {humanise(rule.rule_key ?? 'rule')}
      </p>
      <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line mt-1">
        {rule.rule_text}
      </p>
      <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-gray-100">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-xs font-semibold text-brand-navy hover:text-brand-navy-dark underline"
          >
            Edit
          </button>
          {deletingState === 'idle' && (
            <button
              type="button"
              onClick={() => setDeletingState('confirm')}
              className="text-xs font-semibold text-red-700 hover:text-red-900 underline"
            >
              Delete
            </button>
          )}
          {deletingState === 'confirm' && (
            <span className="text-xs text-red-700 flex items-center gap-2">
              Delete this rule?
              <button
                type="button"
                onClick={doDelete}
                className="font-bold underline"
              >
                Yes, delete
              </button>
              <span className="text-gray-300">·</span>
              <button
                type="button"
                onClick={() => setDeletingState('idle')}
                className="font-medium text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
            </span>
          )}
          {deletingState === 'deleting' && (
            <span className="text-xs text-gray-500">Deleting…</span>
          )}
        </div>
        <span className="text-[10px] text-gray-400">
          Updated {new Date(rule.updated_at).toLocaleDateString('en-ZA')}
        </span>
      </div>
    </div>
  )
}
