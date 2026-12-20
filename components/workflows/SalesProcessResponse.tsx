'use client'

import { SALES_STAGE_LABELS, SalesProcessResponse, SalesStage } from '@/lib/types'

interface Props {
  response: SalesProcessResponse
  sessionId: string | null
  stage: SalesStage
  onReset: () => void
}

export default function SalesProcessResponseDisplay({
  response,
  sessionId,
  stage,
  onReset,
}: Props) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="inline-flex items-center font-semibold uppercase tracking-wide bg-brand-navy/10 text-brand-navy rounded-full px-2.5 py-0.5">
          {SALES_STAGE_LABELS[stage]}
        </span>
      </div>

      {response.managerApprovalWarning && (
        <div className="mb-4 rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-3">
          <p className="text-sm font-bold text-amber-800 mb-0.5">Manager check</p>
          <p className="text-sm text-amber-700">{response.managerApprovalWarning}</p>
        </div>
      )}

      <div className="space-y-3">
        <Section label="What good looks like at this stage" accent="border-blue-400">
          <p className="text-sm text-gray-700 leading-relaxed">{response.stageObjective}</p>
        </Section>

        <Section label="Step by step" accent="border-green-500">
          <ol className="space-y-2">
            {response.stepByStep.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-green-100 text-green-700 text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </Section>

        <Section label="Questions to ask the customer" accent="border-purple-400">
          <ul className="space-y-1.5">
            {response.questionsToAsk.map((q, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-gray-400" />
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section label="Confirm with your manager / Transaction Manager / service" accent="border-orange-400">
          <ul className="space-y-1.5">
            {response.whatToConfirm.map((q, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="mt-1 flex-shrink-0 w-4 h-4 rounded-sm border-2 border-orange-300" />
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section label="Common mistakes at this stage" accent="border-red-400">
          <ul className="space-y-1.5">
            {response.commonMistakes.map((q, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-red-400" />
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </Section>

        <div className="rounded-2xl bg-brand-navy text-white shadow-md p-5">
          <span className="text-xs font-bold uppercase tracking-wide text-brand-gold-light">
            What comes next
          </span>
          <p className="text-sm leading-relaxed mt-1.5">{response.whatComesNext}</p>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-gray-200">
        <button
          onClick={onReset}
          className="w-full rounded-lg border-2 border-brand-navy text-brand-navy font-semibold py-3 text-sm hover:bg-brand-navy hover:text-white transition-colors"
        >
          Work on another stage
        </button>
        <p className="text-center text-xs text-gray-400 mt-2">
          Grimsby Sales Coach — v0.3 · Not a substitute for management judgement
        </p>
      </div>
    </div>
  )
}

function Section({
  label,
  accent,
  children,
}: {
  label: string
  accent: string
  children: React.ReactNode
}) {
  return (
    <div className={`rounded-lg border-l-4 bg-white shadow-sm ${accent}`}>
      <div className="px-4 pt-3 pb-1">
        <span className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</span>
      </div>
      <div className="px-4 pb-4 pt-1">{children}</div>
    </div>
  )
}
