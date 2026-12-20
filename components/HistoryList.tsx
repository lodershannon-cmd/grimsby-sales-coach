import { CATEGORY_LABELS, HistoryEntry, ROLE_LABELS } from '@/lib/types'

interface HistoryListProps {
  history: HistoryEntry[]
  onSelect: (entry: HistoryEntry) => void
}

const PREVIEW_LENGTH = 60

function buildPreview(text: string): string {
  if (text.length <= PREVIEW_LENGTH) return text
  return text.slice(0, PREVIEW_LENGTH).trimEnd() + '…'
}

export default function HistoryList({ history, onSelect }: HistoryListProps) {
  if (history.length === 0) return null

  return (
    <section aria-label="Recent scenarios in this session">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2.5">
        Recent in this session
      </p>
      <div className="space-y-2">
        {history.map((entry) => (
          <button
            key={entry.id}
            onClick={() => onSelect(entry)}
            className="w-full text-left rounded-lg border border-gray-200 bg-white px-4 py-3 hover:border-brand-navy hover:shadow-sm transition-colors"
          >
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-xs font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                {CATEGORY_LABELS[entry.category]}
              </span>
              <span className="text-xs text-gray-500">
                {ROLE_LABELS[entry.role]}
              </span>
            </div>
            <p className="text-sm text-gray-700 leading-snug">
              {buildPreview(entry.scenarioText)}
            </p>
          </button>
        ))}
      </div>
      <p className="text-xs text-gray-400 mt-2">
        History clears when you close this tab.
      </p>
    </section>
  )
}
