import { SituationCategory, CATEGORY_LABELS } from '@/lib/types'

const CATEGORIES: SituationCategory[] = [
  'pricing_pressure',
  'discount_request',
  'competitor_quote',
  'finance_question',
  'trade_in_concern',
  'vehicle_availability',
  'delivery_delay',
  'complaint',
  'objection_handling',
  'follow_up',
  'prospecting',
  'test_drive',
  'handover',
  'customer_wants_manager',
  'angry_customer',
  'unsure_what_to_say',
  'other',
]

interface CategorySelectorProps {
  selected: SituationCategory | null
  onChange: (category: SituationCategory) => void
}

export default function CategorySelector({
  selected,
  onChange,
}: CategorySelectorProps) {
  return (
    <div>
      <label
        htmlFor="category-select"
        className="block text-sm font-semibold text-gray-700 mb-2"
      >
        Situation type
      </label>
      <div className="relative">
        <select
          id="category-select"
          value={selected ?? ''}
          onChange={(e) => onChange(e.target.value as SituationCategory)}
          className={`w-full appearance-none rounded-lg border-2 px-4 py-3 pr-10 text-sm bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-brand-navy focus:ring-offset-1 ${
            selected
              ? 'border-brand-navy text-gray-800'
              : 'border-gray-200 text-gray-400'
          }`}
        >
          <option value="" disabled>
            Select the type of situation…
          </option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
          <svg
            className="w-4 h-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>
      {selected && (
        <p className="text-xs text-gray-500 mt-1.5">
          {CATEGORY_LABELS[selected]} selected
        </p>
      )}
    </div>
  )
}
