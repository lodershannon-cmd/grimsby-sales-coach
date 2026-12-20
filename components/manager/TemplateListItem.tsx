'use client'

/**
 * Grimsby Sales Coach — single approved-template row
 *
 * Client component. Renders the template, with Edit and Delete actions.
 * Edit swaps the row to <TemplateEditor> inline. Delete calls
 * DELETE /api/manager/templates?id=... and refreshes the page.
 */

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import CopyButton from '../CopyButton'
import TemplateEditor, { TemplateValues } from './TemplateEditor'

export type TemplateRow = TemplateValues & {
  id: string
  active: boolean
  updated_at: string
}

export default function TemplateListItem({ template }: { template: TemplateRow }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [deletingState, setDeletingState] = useState<'idle' | 'confirm' | 'deleting'>('idle')

  if (editing) {
    return (
      <TemplateEditor
        initial={{
          id: template.id,
          category: template.category,
          title: template.title,
          body: template.body,
        }}
        onClose={() => setEditing(false)}
      />
    )
  }

  async function doDelete() {
    setDeletingState('deleting')
    try {
      const res = await fetch(
        `/api/manager/templates?id=${encodeURIComponent(template.id)}`,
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
      <div className="flex items-start justify-between gap-3 mb-1">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-navy">
            {template.category}
          </p>
          <p className="text-sm font-semibold text-gray-900 leading-snug mt-0.5">
            {template.title}
          </p>
        </div>
        <CopyButton text={template.body} label="Copy" />
      </div>
      <blockquote className="text-sm text-gray-700 italic leading-relaxed border-l-2 border-gray-200 pl-3 mt-2 whitespace-pre-line">
        “{template.body}”
      </blockquote>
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
              Delete this template?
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
          Updated {new Date(template.updated_at).toLocaleDateString('en-ZA')}
        </span>
      </div>
    </div>
  )
}
