'use client'

import { useEffect, useState } from 'react'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import SafetyWarning from './SafetyWarning'

const DATA_WARNING =
  'Do not enter customer names, phone numbers, National Insurance numbers, VINs, registration numbers, finance details, addresses, banking details or confidential dealership information.'

const MIN_CHARS = 20
const MAX_CHARS = 800

interface ScenarioInputProps {
  value: string
  onChange: (value: string) => void
  onSafetyBlock: (blocked: boolean) => void
}

export default function ScenarioInput({
  value,
  onChange,
  onSafetyBlock,
}: ScenarioInputProps) {
  const [safetyMessage, setSafetyMessage] = useState<string | null>(null)
  const [showDataReminder, setShowDataReminder] = useState(true)

  useEffect(() => {
    if (value.length < 5) {
      setSafetyMessage(null)
      onSafetyBlock(false)
      return
    }

    const result = checkForSensitiveData(value)
    if (result.hasIssue) {
      setSafetyMessage(result.message)
      onSafetyBlock(true)
    } else {
      setSafetyMessage(null)
      onSafetyBlock(false)
    }
  }, [value, onSafetyBlock])

  const charCount = value.length
  const isUnderMin = charCount > 0 && charCount < MIN_CHARS
  const isOverMax = charCount > MAX_CHARS
  const charCountColor = isOverMax
    ? 'text-red-500'
    : isUnderMin
      ? 'text-amber-500'
      : 'text-gray-400'

  return (
    <div>
      <label
        htmlFor="scenario-input"
        className="block text-sm font-semibold text-gray-700 mb-2"
      >
        Describe the situation
      </label>

      {/* Data reminder */}
      {showDataReminder && (
        <div className="mb-3">
          <SafetyWarning
            message={DATA_WARNING}
            variant="advisory"
            onDismiss={() => setShowDataReminder(false)}
          />
        </div>
      )}

      {/* Safety block warning */}
      {safetyMessage && (
        <div className="mb-3">
          <SafetyWarning message={safetyMessage} variant="blocking" />
        </div>
      )}

      <div className="relative">
        <textarea
          id="scenario-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Example: A customer says the price is too high and they want a discount before signing today. No personal details included."
          rows={5}
          maxLength={MAX_CHARS + 50}
          className={`w-full rounded-lg border-2 px-4 py-3 text-sm text-gray-800 placeholder:text-gray-400 resize-none bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
            safetyMessage
              ? 'border-red-400 focus:ring-red-300'
              : 'border-gray-200 focus:border-brand-navy focus:ring-brand-navy'
          }`}
        />
        <div
          className={`absolute bottom-2.5 right-3 text-xs tabular-nums ${charCountColor}`}
        >
          {charCount}/{MAX_CHARS}
        </div>
      </div>

      {isUnderMin && !safetyMessage && (
        <p className="text-xs text-amber-600 mt-1">
          Add a bit more detail to get useful coaching guidance.
        </p>
      )}
    </div>
  )
}
