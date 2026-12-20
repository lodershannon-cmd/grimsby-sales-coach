'use client'

/**
 * Grimsby Sales Coach — Contextual help tooltip
 *
 * A small ? button that toggles an explanatory popover.
 * Used on the manager dashboard to explain what each section means.
 *
 * Usage:
 *   <HelpTooltip text="Sessions your team flagged because the topic touched pricing, complaints, or finance." />
 */

import { useState, useRef, useEffect } from 'react'

export default function HelpTooltip({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close on click outside
  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  return (
    <div ref={ref} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="More information"
        aria-expanded={open}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-gray-300 bg-white text-gray-500 hover:border-brand-navy hover:text-brand-navy transition-colors text-[10px] font-bold leading-none ml-1.5"
      >
        ?
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute left-6 top-0 z-50 w-64 rounded-xl border border-gray-200 bg-white shadow-lg p-3"
        >
          <p className="text-xs text-gray-700 leading-relaxed">{text}</p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-2 text-[10px] font-semibold text-brand-navy hover:text-brand-navy-dark"
          >
            Close
          </button>
        </div>
      )}
    </div>
  )
}
