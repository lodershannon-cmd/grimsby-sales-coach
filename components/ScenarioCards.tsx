import { Scenario, UserRole, SituationCategory } from '@/lib/types'
import { QUICK_START_SCENARIOS } from '@/data/scenarios'

const CATEGORY_COLOURS: Record<string, string> = {
  competitor_quote: 'bg-purple-100 text-purple-700',
  discount_request: 'bg-blue-100 text-blue-700',
  pricing_pressure: 'bg-indigo-100 text-indigo-700',
  finance_question: 'bg-teal-100 text-teal-700',
  delivery_delay: 'bg-orange-100 text-orange-700',
  trade_in_concern: 'bg-yellow-100 text-yellow-800',
  objection_handling: 'bg-pink-100 text-pink-700',
  angry_customer: 'bg-red-100 text-red-700',
  customer_wants_manager: 'bg-red-100 text-red-700',
  follow_up: 'bg-green-100 text-green-700',
  complaint: 'bg-red-100 text-red-700',
  prospecting: 'bg-cyan-100 text-cyan-700',
  test_drive: 'bg-sky-100 text-sky-700',
  vehicle_availability: 'bg-lime-100 text-lime-700',
  handover: 'bg-emerald-100 text-emerald-700',
}

const ROLE_SHORT: Record<string, string> = {
  beginner_sales_executive: 'Beginner',
  experienced_sales_executive: 'Experienced',
  sales_manager: 'Manager',
}

interface ScenarioCardsProps {
  onSelect: (scenario: Scenario) => void
}

export default function ScenarioCards({ onSelect }: ScenarioCardsProps) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
        Start with a situation
      </p>
      <p className="text-xs text-gray-400 mb-2.5 leading-relaxed">
        Use the coach during the situation — or after, especially when a customer didn&apos;t commit.
      </p>
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide sm:grid sm:grid-cols-2 sm:overflow-visible sm:mx-0 sm:px-0 sm:pb-0">
        {QUICK_START_SCENARIOS.map((scenario) => {
          const colourClass =
            CATEGORY_COLOURS[scenario.category] ?? 'bg-gray-100 text-gray-600'

          return (
            <button
              key={scenario.id}
              onClick={() => onSelect(scenario)}
              className="flex-shrink-0 w-56 sm:w-auto text-left rounded-xl border-2 border-gray-200 bg-white p-3.5 hover:border-brand-navy hover:shadow-md transition-all group"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full ${colourClass}`}
                >
                  {scenario.category
                    .replace(/_/g, ' ')
                    .replace(/\b\w/g, (c) => c.toUpperCase())}
                </span>
                {scenario.suggestedRole && (
                  <span className="text-xs text-gray-400 flex-shrink-0">
                    {ROLE_SHORT[scenario.suggestedRole]}
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-gray-800 leading-snug group-hover:text-brand-navy transition-colors">
                {scenario.title}
              </p>
              <p className="text-xs text-gray-500 mt-1.5 leading-relaxed line-clamp-2">
                {scenario.description}
              </p>
              <div className="flex items-center gap-1 mt-2.5 text-xs text-brand-navy font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Use this scenario
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
