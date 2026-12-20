/**
 * Grimsby Sales Coach — Manager session detail
 *
 * Workflow-aware read-only renderer for a single coaching_sessions row.
 * Shows the inputs the staff member supplied and the full response the
 * coach returned, formatted appropriately for the workflow type.
 *
 * This is a server component — pure presentation, no actions. Actions
 * live in <ManagerActionsBar> alongside this view.
 */

import {
  CATEGORY_LABELS,
  DEAL_CHECK_STEP_LABELS,
  DealCheckStep,
  HABIT_AREA_LABELS,
  HabitArea,
  SituationCategory,
} from '@/lib/types'

const WORKFLOW_LABELS: Record<string, string> = {
  general: 'Sales Situation Coach',
  follow_up: 'Follow-up',
  objection: 'Objection',
  complaint: 'Complaint',
  habit: 'Habit',
  sales_process: 'Sales Process',
  practice: 'Practice',
  check_wording: 'Check wording',
  deal_check: 'Deal Check (lost deal)',
}

// The road to the sale, in order — the spine the Deal Check is read against.
const DEAL_CHECK_STEP_ORDER: DealCheckStep[] = [
  'meet_greet',
  'needs_analysis',
  'decision_maker',
  'walk_around',
  'test_drive',
  'proposal',
  'objection',
  'closing',
  'next_step',
]

type SessionRow = {
  id: string
  workflow: string
  inputs: Record<string, unknown> | null
  response: Record<string, unknown> | null
  triggers: string[] | null
  flagged_for_manager: boolean
  created_at: string
}

function humanise(s: string | undefined): string {
  if (!s) return ''
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function SessionDetailView({ session }: { session: SessionRow }) {
  const inputs = session.inputs ?? {}
  const response = session.response ?? {}

  return (
    <div className="space-y-6">
      {/* Workflow + triggers */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center font-semibold uppercase tracking-wide text-[11px] bg-brand-navy text-white rounded-full px-2.5 py-0.5">
          {WORKFLOW_LABELS[session.workflow] ?? session.workflow}
        </span>
        {session.flagged_for_manager && (
          <span className="inline-flex items-center font-semibold uppercase tracking-wide text-[11px] bg-red-50 text-red-700 border border-red-200 rounded-full px-2.5 py-0.5">
            Flagged for manager
          </span>
        )}
        {session.triggers?.map((t) => (
          <span
            key={t}
            className="inline-flex items-center text-[10px] font-medium uppercase tracking-wide text-gray-600 bg-gray-100 border border-gray-200 rounded px-1.5 py-0.5"
          >
            {t.replace(/_/g, ' ')}
          </span>
        ))}
      </div>

      {/* Inputs */}
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Staff inputs
        </h2>
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm space-y-2.5">
          {renderInputs(session.workflow, inputs)}
        </div>
      </section>

      {/* Response */}
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Coach response
        </h2>
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm space-y-4">
          {renderResponse(session.workflow, response)}
        </div>
      </section>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  if (!value) return null
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <p className="text-sm text-gray-800 leading-relaxed mt-0.5">{value}</p>
    </div>
  )
}

function FieldBlock({
  label,
  value,
  italic = false,
}: {
  label: string
  value: string
  italic?: boolean
}) {
  if (!value) return null
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
        {label}
      </p>
      <p
        className={`text-sm text-gray-800 leading-relaxed ${italic ? 'italic' : ''}`}
      >
        {italic ? `“${value}”` : value}
      </p>
    </div>
  )
}

function ListBlock({ label, items }: { label: string; items: unknown }) {
  if (!Array.isArray(items) || items.length === 0) return null
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
        {label}
      </p>
      <ul className="space-y-1">
        {items.map((it, i) => (
          <li key={i} className="text-sm text-gray-800 leading-relaxed">
            • {String(it)}
          </li>
        ))}
      </ul>
    </div>
  )
}

function renderInputs(workflow: string, inputs: Record<string, unknown>) {
  switch (workflow) {
    case 'general':
      return (
        <>
          <Field label="Role" value={humanise(inputs.role as string | undefined)} />
          <Field
            label="Category"
            value={(() => {
              const cat = inputs.category as string | undefined
              if (!cat) return ''
              const label = CATEGORY_LABELS[cat as SituationCategory]
              return label ?? humanise(cat)
            })()}
          />
          <FieldBlock label="Scenario" value={(inputs.scenario as string) || ''} />
        </>
      )
    case 'follow_up':
      return (
        <>
          <Field label="Role" value={humanise(inputs.role as string | undefined)} />
          <Field label="Stage" value={humanise(inputs.stage as string | undefined)} />
          <Field label="Tone" value={humanise(inputs.tone as string | undefined)} />
          <Field label="Channel" value={humanise(inputs.channel as string | undefined)} />
          <Field label="Vehicle interest" value={(inputs.vehicleInterest as string) || ''} />
          <FieldBlock label="Notes" value={(inputs.notes as string) || ''} />
        </>
      )
    case 'objection':
      return (
        <>
          <Field label="Role" value={humanise(inputs.role as string | undefined)} />
          <Field
            label="Objection type"
            value={humanise(inputs.objectionType as string | undefined)}
          />
          <Field label="Stage" value={humanise(inputs.stage as string | undefined)} />
          <Field
            label="Vehicle interest"
            value={(inputs.vehicleInterest as string) || ''}
          />
          <FieldBlock
            label="Customer's words"
            value={(inputs.customerWords as string) || ''}
            italic
          />
          <FieldBlock label="Notes" value={(inputs.notes as string) || ''} />
        </>
      )
    case 'complaint':
      return (
        <>
          <Field label="Role" value={humanise(inputs.role as string | undefined)} />
          <Field
            label="Complaint type"
            value={humanise(inputs.complaintType as string | undefined)}
          />
          <Field label="Status" value={humanise(inputs.status as string | undefined)} />
          <Field
            label="Desired outcome"
            value={humanise(inputs.desiredOutcome as string | undefined)}
          />
          <Field label="Urgency" value={humanise(inputs.urgency as string | undefined)} />
          <FieldBlock label="What happened" value={(inputs.notes as string) || ''} />
        </>
      )
    case 'habit':
      return (
        <>
          <Field label="Role" value={humanise(inputs.role as string | undefined)} />
          <Field
            label="Habit area"
            value={humanise(inputs.habitArea as string | undefined)}
          />
          <Field label="Current state" value={humanise(inputs.state as string | undefined)} />
          <FieldBlock
            label="What's getting in the way"
            value={(inputs.challenge as string) || ''}
          />
        </>
      )
    case 'sales_process':
      return (
        <>
          <Field label="Role" value={humanise(inputs.role as string | undefined)} />
          <Field label="Stage" value={humanise(inputs.stage as string | undefined)} />
          <FieldBlock label="Context" value={(inputs.context as string) || ''} />
        </>
      )
    case 'practice':
      return (
        <>
          <Field label="Role" value={humanise(inputs.role as string | undefined)} />
          <Field label="Moment" value={humanise(inputs.moment as string | undefined)} />
          <FieldBlock
            label="Customer scenario"
            value={(inputs.customerScenario as string) || ''}
          />
          <FieldBlock
            label="Staff member's reply"
            value={(inputs.staffReply as string) || ''}
            italic
          />
        </>
      )
    case 'check_wording':
      return (
        <>
          <Field label="Role" value={humanise(inputs.role as string | undefined)} />
          <Field
            label="Draft type"
            value={humanise(inputs.draftType as string | undefined)}
          />
          <FieldBlock label="Draft" value={(inputs.draftText as string) || ''} italic />
          <FieldBlock label="Context" value={(inputs.context as string) || ''} />
        </>
      )
    case 'deal_check': {
      const answers = (inputs.answers as Record<string, string> | undefined) ?? {}
      return (
        <>
          <Field label="Role" value={humanise(inputs.role as string | undefined)} />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-2">
              Road to the sale — the sales exec&apos;s own self-check
            </p>
            <ul className="space-y-1.5">
              {DEAL_CHECK_STEP_ORDER.map((step) => (
                <DealCheckAnswerRow
                  key={step}
                  label={DEAL_CHECK_STEP_LABELS[step]}
                  answer={answers[step]}
                />
              ))}
            </ul>
            <p className="text-[10px] text-gray-400 mt-2">
              Self-reported by the sales executive. “No” or “Partly” marks where the road was
              skipped or rushed.
            </p>
          </div>
          {(inputs.priceGap as string) ? (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
                Came down to a price / discount / part-exchange the sales exec couldn&apos;t decide alone?
              </p>
              <p className="text-sm text-gray-800">{humanise(inputs.priceGap as string)}</p>
              {inputs.priceGap === 'yes' ? (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mt-2 mb-1">
                    Manager involved before the customer left?
                  </p>
                  <p className="text-sm text-gray-800">
                    {humanise(inputs.managerInvolved as string | undefined) || 'Not answered'}
                  </p>
                </>
              ) : null}
            </div>
          ) : null}
        </>
      )
    }
    default:
      return (
        <pre className="text-xs text-gray-700 whitespace-pre-wrap break-words">
          {JSON.stringify(inputs, null, 2)}
        </pre>
      )
  }
}

function DealCheckAnswerRow({ label, answer }: { label: string; answer?: string }) {
  const meta =
    answer === 'yes'
      ? { text: 'Yes', cls: 'bg-green-50 text-green-700 border-green-200' }
      : answer === 'partly'
        ? { text: 'Partly', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
        : answer === 'no'
          ? { text: 'No', cls: 'bg-red-50 text-red-700 border-red-200' }
          : { text: 'Not answered', cls: 'bg-gray-50 text-gray-400 border-gray-200' }
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="text-sm text-gray-800 leading-snug">{label}</span>
      <span
        className={`text-[10px] font-semibold uppercase tracking-wide border rounded-full px-2 py-0.5 flex-shrink-0 ${meta.cls}`}
      >
        {meta.text}
      </span>
    </li>
  )
}

function renderResponse(workflow: string, r: Record<string, unknown>) {
  switch (workflow) {
    case 'general':
      return (
        <>
          {r.managerApprovalWarning ? (
            <ManagerWarning text={String(r.managerApprovalWarning)} />
          ) : null}
          <FieldBlock label="Situation read" value={(r.situationRead as string) || ''} />
          <FieldBlock label="Immediate response" value={(r.immediateResponse as string) || ''} />
          <ListBlock label="Questions to ask" items={r.questionsToAsk} />
          <ListBlock label="What not to say" items={r.whatNotToSay} />
          <FieldBlock
            label="Suggested wording"
            value={(r.suggestedWording as string) || ''}
            italic
          />
          <FieldBlock label="Escalation trigger" value={(r.escalationTrigger as string) || ''} />
          <FieldBlock label="CRM note" value={(r.crmNote as string) || ''} />
          {/* #8 — Follow-up timing (9-part framework). FieldBlock returns null
              when value is empty, so older sessions without followUpTiming
              simply omit the row — no broken render. */}
          <FieldBlock label="Follow-up timing" value={(r.followUpTiming as string) || ''} />
          {/* #9 — Compliance warning surfaced as a labelled row in addition to
              the top ManagerWarning banner above. Manager visibility is the
              point — they need to see the compliance line on every session. */}
          <FieldBlock
            label="Compliance warning"
            value={(r.managerApprovalWarning as string) || ''}
          />
        </>
      )
    case 'follow_up':
      return (
        <>
          {r.managerApprovalWarning ? (
            <ManagerWarning text={String(r.managerApprovalWarning)} />
          ) : null}
          <FieldBlock label="Best response" value={(r.bestResponse as string) || ''} italic />
          <FieldBlock label="Warmer variant" value={(r.warmerVariant as string) || ''} italic />
          <FieldBlock label="Shorter variant" value={(r.shorterVariant as string) || ''} italic />
          <FieldBlock label="Why it works" value={(r.whyItWorks as string) || ''} />
          <FieldBlock label="Next step" value={(r.nextStep as string) || ''} />
        </>
      )
    case 'objection':
      return (
        <>
          {r.managerApprovalWarning ? (
            <ManagerWarning text={String(r.managerApprovalWarning)} />
          ) : null}
          <FieldBlock
            label="What the customer may mean"
            value={(r.whatCustomerMayMean as string) || ''}
          />
          <FieldBlock
            label="Best response"
            value={(r.bestResponse as string) || ''}
            italic
          />
          <ListBlock label="Questions to ask" items={r.questionsToAsk} />
          <ListBlock label="What not to say" items={r.whatNotToSay} />
          <FieldBlock
            label="Alternative wording"
            value={(r.alternativeWording as string) || ''}
            italic
          />
          <FieldBlock label="Escalation trigger" value={(r.escalationTrigger as string) || ''} />
        </>
      )
    case 'complaint':
      return (
        <>
          {r.managerApprovalWarning ? (
            <ManagerWarning text={String(r.managerApprovalWarning)} />
          ) : null}
          <FieldBlock label="Situation read" value={(r.situationRead as string) || ''} />
          <FieldBlock label="Calm response" value={(r.calmResponse as string) || ''} italic />
          <FieldBlock
            label="Apology without admission"
            value={(r.apologyWithoutAdmission as string) || ''}
            italic
          />
          <ListBlock label="Questions to ask" items={r.questionsToAsk} />
          <ListBlock label="What not to say" items={r.whatNotToSay} />
          <ListBlock label="Escalation steps" items={r.escalationSteps} />
          <FieldBlock label="Follow-up task" value={(r.followUpTask as string) || ''} />
        </>
      )
    case 'habit':
      return (
        <>
          {r.managerApprovalWarning ? (
            <ManagerWarning text={String(r.managerApprovalWarning)} />
          ) : null}
          <FieldBlock label="Why it matters" value={(r.whyItMatters as string) || ''} />
          <FieldBlock label="Today's action" value={(r.todayAction as string) || ''} />
          <ListBlock label="This week checklist" items={r.thisWeekChecklist} />
          <ListBlock label="Common pitfalls" items={r.commonPitfalls} />
        </>
      )
    case 'sales_process':
      return (
        <>
          {r.managerApprovalWarning ? (
            <ManagerWarning text={String(r.managerApprovalWarning)} />
          ) : null}
          <FieldBlock label="Stage objective" value={(r.stageObjective as string) || ''} />
          <ListBlock label="Step by step" items={r.stepByStep} />
          <ListBlock label="Questions to ask" items={r.questionsToAsk} />
          <ListBlock label="What to confirm" items={r.whatToConfirm} />
          <ListBlock label="Common mistakes" items={r.commonMistakes} />
          <FieldBlock label="What comes next" value={(r.whatComesNext as string) || ''} />
        </>
      )
    case 'practice':
      return (
        <>
          {r.managerApprovalWarning ? (
            <ManagerWarning text={String(r.managerApprovalWarning)} />
          ) : null}
          <Field label="Score" value={`${r.score ?? '-'}/5`} />
          <FieldBlock label="Score reason" value={(r.scoreReason as string) || ''} />
          <ListBlock label="What you did well" items={r.whatYouDidWell} />
          <ListBlock label="What to improve" items={r.whatToImprove} />
          <FieldBlock
            label="Better wording"
            value={(r.betterWording as string) || ''}
            italic
          />
          <FieldBlock label="Why it works" value={(r.whyItWorks as string) || ''} />
          <FieldBlock
            label="Next practice task"
            value={(r.nextPracticeTask as string) || ''}
          />
        </>
      )
    case 'check_wording':
      return (
        <>
          {r.managerApprovalWarning ? (
            <ManagerWarning text={String(r.managerApprovalWarning)} />
          ) : null}
          <Field label="Verdict" value={humanise(r.verdict as string | undefined)} />
          <FieldBlock label="Verdict reason" value={(r.verdictReason as string) || ''} />
          <ListBlock label="Issues found" items={r.issuesFound} />
          <FieldBlock label="Safer version" value={(r.improvedVersion as string) || ''} />
          <ListBlock label="Principles applied" items={r.principlesApplied} />
        </>
      )
    case 'deal_check': {
      const skill = (r.buildThisSkill ?? {}) as { habitArea?: string; why?: string }
      const primaryLeakLabel =
        DEAL_CHECK_STEP_LABELS[r.primaryLeak as DealCheckStep] ??
        humanise(r.primaryLeak as string | undefined)
      const habitLabel =
        HABIT_AREA_LABELS[skill.habitArea as HabitArea] ?? humanise(skill.habitArea)
      return (
        <>
          {r.managerApprovalWarning ? (
            <ManagerWarning text={String(r.managerApprovalWarning)} />
          ) : null}

          <FieldBlock
            label="What probably happened"
            value={(r.whatProbablyHappened as string) || ''}
          />

          {r.outcome === 'clean_lost_on_price' ? (
            <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
              <p className="text-sm text-blue-900 leading-relaxed">
                Ran the road properly — lost on price the dealership couldn&apos;t match. Not a
                coaching failure.
              </p>
            </div>
          ) : null}

          {r.outcome === 'price_gap_no_manager' ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-700 mb-1">
                Where it actually went
              </p>
              <p className="text-sm text-amber-900 leading-relaxed">
                Road run properly, but a price / discount / part-exchange gap above the sales exec&apos;s
                authority — and the manager wasn&apos;t pulled in before the customer left. Coach
                the escalation, not the close.
              </p>
            </div>
          ) : null}

          {primaryLeakLabel ? (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
                Where the deal leaked most
              </p>
              <span className="inline-flex items-center text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                {primaryLeakLabel}
              </span>
            </div>
          ) : null}

          <ListBlock label="Leaks on the road" items={r.biggestLeaks} />

          {(r.saveThisDeal as string) ? (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-green-700 mb-1">
                Save-the-deal move given to the sales exec
              </p>
              <p className="text-sm text-green-900 leading-relaxed">
                {r.saveThisDeal as string}
              </p>
            </div>
          ) : null}

          {habitLabel || skill.why ? (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
                Skill to build (mapped to the road)
              </p>
              {habitLabel ? (
                <p className="text-sm font-semibold text-gray-800">{habitLabel}</p>
              ) : null}
              {skill.why ? (
                <p className="text-sm text-gray-700 leading-relaxed mt-0.5">{skill.why}</p>
              ) : null}
            </div>
          ) : null}

          <FieldBlock label="Next step for the sales exec" value={(r.nextStep as string) || ''} />
        </>
      )
    }
    default:
      return (
        <pre className="text-xs text-gray-700 whitespace-pre-wrap break-words">
          {JSON.stringify(r, null, 2)}
        </pre>
      )
  }
}

function ManagerWarning({ text }: { text: string }) {
  return (
    <div className="rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wide text-amber-800 mb-1">
        Manager check warning
      </p>
      <p className="text-sm text-amber-800 leading-relaxed">{text}</p>
    </div>
  )
}
