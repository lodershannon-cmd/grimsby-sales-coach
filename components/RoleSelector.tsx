import { UserRole, ROLE_LABELS, ROLE_DESCRIPTIONS } from '@/lib/types'

const ACTIVE_ROLES: UserRole[] = [
  'beginner_sales_executive',
  'experienced_sales_executive',
  'sales_manager',
]

const COMING_SOON_ROLES = [
  'Service Adviser',
  'Parts Adviser',
  'Aftersales Manager',
  'Reception',
  'Workshop Controller',
  'Technician',
]

const ROLE_ICONS: Record<UserRole, string> = {
  beginner_sales_executive: '🌱',
  experienced_sales_executive: '⭐',
  sales_manager: '👔',
}

interface RoleSelectorProps {
  selected: UserRole | null
  onChange: (role: UserRole) => void
}

export default function RoleSelector({ selected, onChange }: RoleSelectorProps) {
  return (
    <div>
      <p className="text-sm font-semibold text-gray-700 mb-3">
        Select your role
      </p>

      {/* Active roles */}
      <div className="grid grid-cols-1 gap-2 mb-4">
        {ACTIVE_ROLES.map((role) => {
          const isSelected = selected === role
          return (
            <button
              key={role}
              onClick={() => onChange(role)}
              className={`w-full text-left rounded-lg border-2 px-4 py-3 transition-all ${
                isSelected
                  ? 'border-brand-navy bg-brand-navy text-white shadow-sm'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy hover:bg-blue-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-lg leading-none">
                  {ROLE_ICONS[role]}
                </span>
                <div className="flex-1 min-w-0">
                  <div
                    className={`font-semibold text-sm leading-tight ${
                      isSelected ? 'text-white' : 'text-gray-800'
                    }`}
                  >
                    {ROLE_LABELS[role]}
                  </div>
                  <div
                    className={`text-xs mt-0.5 leading-tight ${
                      isSelected ? 'text-blue-200' : 'text-gray-500'
                    }`}
                  >
                    {ROLE_DESCRIPTIONS[role]}
                  </div>
                </div>
                {isSelected && (
                  <svg
                    className="w-4 h-4 text-brand-gold flex-shrink-0"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {/* Coming soon roles */}
      <div>
        <p className="text-xs text-gray-400 font-medium mb-2 uppercase tracking-wide">
          Coming soon
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {COMING_SOON_ROLES.map((role) => (
            <div
              key={role}
              className="text-center rounded-md border border-dashed border-gray-200 px-2 py-2 text-xs text-gray-400 bg-gray-50 select-none"
            >
              {role}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
