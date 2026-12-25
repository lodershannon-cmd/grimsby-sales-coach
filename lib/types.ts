export type UserRole =
  | 'beginner_sales_executive'
  | 'experienced_sales_executive'
  | 'sales_manager'

export type SituationCategory =
  | 'pricing_pressure'
  | 'discount_request'
  | 'competitor_quote'
  | 'finance_question'
  | 'trade_in_concern'
  | 'vehicle_availability'
  | 'delivery_delay'
  | 'complaint'
  | 'objection_handling'
  | 'follow_up'
  | 'prospecting'
  | 'test_drive'
  | 'handover'
  | 'customer_wants_manager'
  | 'angry_customer'
  | 'unsure_what_to_say'
  | 'other'

export interface CoachResponse {
  situationRead: string
  immediateResponse: string
  questionsToAsk: string[]
  whatNotToSay: string[]
  suggestedWording: string
  escalationTrigger: string
  crmNote: string
  /**
   * NEW (9-point framework, 2026-05-28): a short, dealership-aware instruction
   * on when and how to follow up — channel, timing, what to say in one line.
   * OPTIONAL so historical sessions in the DB (which were saved under the
   * older 8-field shape) still type-check and still render. The system prompt
   * instructs the AI to always emit it for new responses.
   */
  followUpTiming?: string
  managerApprovalWarning: string
}

export interface Scenario {
  id: string
  title: string
  description: string
  category: SituationCategory
  suggestedRole?: UserRole
}

export interface SafetyCheckResult {
  hasIssue: boolean
  message: string
}

export interface CoachRequest {
  role: UserRole
  category: SituationCategory
  scenario: string
}

export interface HistoryEntry {
  id: string
  role: UserRole
  category: SituationCategory
  scenarioText: string
  response: CoachResponse
  createdAt: number
}

export const ROLE_LABELS: Record<UserRole, string> = {
  beginner_sales_executive: 'Beginner Sales Executive',
  experienced_sales_executive: 'Experienced Sales Executive',
  sales_manager: 'Sales Manager',
}

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  beginner_sales_executive:
    'New to dealership sales. More detailed guidance, step-by-step wording and escalation prompts.',
  experienced_sales_executive:
    'Familiar with the sales floor. Focused on technique, professionalism and follow-up discipline.',
  sales_manager:
    'Responsible for team performance, customer recovery and commercial risk management.',
}

export const CATEGORY_LABELS: Record<SituationCategory, string> = {
  pricing_pressure: 'Pricing Pressure',
  discount_request: 'Discount Request',
  competitor_quote: 'Competitor Quote',
  finance_question: 'Finance Question',
  trade_in_concern: 'Part-Exchange Concern',
  vehicle_availability: 'Vehicle Availability',
  delivery_delay: 'Delivery Delay',
  complaint: 'Complaint',
  objection_handling: 'Objection Handling',
  follow_up: 'Follow-Up',
  prospecting: 'Prospecting',
  test_drive: 'Test Drive',
  handover: 'Handover',
  customer_wants_manager: 'Customer Wants Manager',
  angry_customer: 'Angry Customer',
  unsure_what_to_say: 'Unsure What to Say',
  other: 'Other',
}

export const MANAGER_TRIGGER_CATEGORIES: SituationCategory[] = [
  'pricing_pressure',
  'discount_request',
  'competitor_quote',
  'finance_question',
  'trade_in_concern',
  'delivery_delay',
  'complaint',
  'customer_wants_manager',
  'angry_customer',
]

// ─────────────────────────────────────────────────────────────────────
// Follow-up workflow types — distinct from the generic 9-part coach.
// The follow-up workflow asks structured inputs and returns a short,
// mobile-friendly message the staff member can paste into text / SMS.
// ─────────────────────────────────────────────────────────────────────

export type FollowUpTone = 'professional' | 'warmer' | 'urgent'
export type FollowUpChannel = 'whatsapp' | 'sms' | 'email' | 'phone'
export type FollowUpStage =
  | 'after_first_visit'
  | 'after_test_drive'
  | 'awaiting_finance'
  | 'awaiting_trade_in_valuation'
  | 'no_response_warm'
  | 'no_response_cold'
  | 'post_handover'
  | 'other'

export const FOLLOW_UP_TONE_LABELS: Record<FollowUpTone, string> = {
  professional: 'Professional',
  warmer: 'Warmer',
  urgent: 'Time-sensitive',
}

export const FOLLOW_UP_CHANNEL_LABELS: Record<FollowUpChannel, string> = {
  whatsapp: 'Text message',
  sms: 'SMS',
  email: 'Email',
  phone: 'Phone call script',
}

export const FOLLOW_UP_STAGE_LABELS: Record<FollowUpStage, string> = {
  after_first_visit: 'After first showroom visit',
  after_test_drive: 'After a test drive',
  awaiting_finance: 'Awaiting finance approval',
  awaiting_trade_in_valuation: 'Awaiting part-exchange valuation',
  no_response_warm: 'No response yet (warm lead)',
  no_response_cold: 'No response in a while (cold lead)',
  post_handover: 'Post-handover check-in',
  other: 'Other',
}

export interface FollowUpRequest {
  role: UserRole
  stage: FollowUpStage
  tone: FollowUpTone
  channel: FollowUpChannel
  vehicleInterest: string  // anonymised — "new Polo", "used Hilux"
  notes: string            // anonymised free text — what's relevant to the follow-up
}

export interface FollowUpResponse {
  bestResponse: string       // the primary message wording
  warmerVariant: string      // a slightly warmer version
  shorterVariant: string     // a tighter version for SMS / very busy customers
  whyItWorks: string         // 1-2 sentences
  nextStep: string           // what the staff member does next
  managerApprovalWarning: string  // empty string if no commercial element
}

// ─────────────────────────────────────────────────────────────────────
// Objection workflow types — live conversation guidance, not message writing.
// Returns the read, the best response, questions to ask, traps to avoid,
// an alternative wording, escalation trigger, and manager-approval warning.
// ─────────────────────────────────────────────────────────────────────

export type ObjectionType =
  | 'price_too_high'
  | 'cheaper_quote_elsewhere'
  | 'need_to_think'
  | 'need_partner_input'
  | 'wrong_vehicle'
  | 'finance_uncertainty'
  | 'trade_in_low'
  | 'delivery_too_long'
  | 'service_or_warranty_concern'
  | 'other'

export type ObjectionStage =
  | 'first_contact'
  | 'after_demo'
  | 'after_test_drive'
  | 'mid_negotiation'
  | 'closing'
  | 'awaiting_finance'

export const OBJECTION_TYPE_LABELS: Record<ObjectionType, string> = {
  price_too_high: 'Price is too high',
  cheaper_quote_elsewhere: 'Has a cheaper quote elsewhere',
  need_to_think: '"I need to think about it"',
  need_partner_input: 'Needs partner/family input',
  wrong_vehicle: 'Not sure this is the right vehicle',
  finance_uncertainty: 'Worried about finance approval',
  trade_in_low: 'Part-exchange offer feels too low',
  delivery_too_long: 'Delivery is too far away',
  service_or_warranty_concern: 'Service or warranty concern',
  other: 'Other',
}

export const OBJECTION_STAGE_LABELS: Record<ObjectionStage, string> = {
  first_contact: 'First contact',
  after_demo: 'After product demo',
  after_test_drive: 'After test drive',
  mid_negotiation: 'Mid negotiation',
  closing: 'Closing / about to sign',
  awaiting_finance: 'Awaiting finance',
}

export interface ObjectionRequest {
  role: UserRole
  objectionType: ObjectionType
  stage: ObjectionStage
  vehicleInterest: string   // anonymised
  customerWords: string     // anonymised — what the customer actually said
  notes: string             // anonymised context
}

export interface ObjectionResponse {
  whatCustomerMayMean: string
  bestResponse: string
  questionsToAsk: string[]
  whatNotToSay: string[]
  alternativeWording: string
  escalationTrigger: string
  managerApprovalWarning: string
}

// ─────────────────────────────────────────────────────────────────────
// Complaint workflow types — mandatory manager-check on every response.
// Designed for the unhappy customer moment. Returns calm response wording,
// non-admitting apology, specific escalation steps, a follow-up task, and
// an unmissable manager handover prompt.
// ─────────────────────────────────────────────────────────────────────

export type ComplaintType =
  | 'about_vehicle'
  | 'about_service_or_workshop'
  | 'about_delivery_delay'
  | 'about_finance'
  | 'about_warranty'
  | 'about_pricing'
  | 'about_a_colleague'
  | 'threatened_legal'
  | 'threatened_public_review'
  | 'other'

export type ComplaintStatus =
  | 'just_raised'
  | 'been_ongoing'
  | 'customer_escalated_themselves'
  | 'customer_waiting_for_response'

export type ComplaintDesiredOutcome =
  | 'wants_to_be_heard'
  | 'wants_repair'
  | 'wants_replacement'
  | 'wants_refund'
  | 'wants_explanation'
  | 'wants_apology'
  | 'unclear'

export type ComplaintUrgency = 'low' | 'medium' | 'high' | 'urgent'

export const COMPLAINT_TYPE_LABELS: Record<ComplaintType, string> = {
  about_vehicle: 'About the vehicle (defect, condition)',
  about_service_or_workshop: 'About service or workshop',
  about_delivery_delay: 'About a delivery delay',
  about_finance: 'About finance (Transaction Manager)',
  about_warranty: 'About warranty cover',
  about_pricing: 'About pricing / charges',
  about_a_colleague: 'About a colleague',
  threatened_legal: 'Threatened legal action',
  threatened_public_review: 'Threatened public review',
  other: 'Other',
}

export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  just_raised: 'Just raised — first contact',
  been_ongoing: 'Been ongoing for a while',
  customer_escalated_themselves: 'Customer already escalated to manager',
  customer_waiting_for_response: 'Customer is waiting for our response',
}

export const COMPLAINT_OUTCOME_LABELS: Record<ComplaintDesiredOutcome, string> = {
  wants_to_be_heard: 'Wants to be heard / acknowledged',
  wants_repair: 'Wants a repair',
  wants_replacement: 'Wants a replacement',
  wants_refund: 'Wants a refund or money back',
  wants_explanation: 'Wants an explanation',
  wants_apology: 'Wants an apology',
  unclear: 'Not sure yet',
}

export const COMPLAINT_URGENCY_LABELS: Record<ComplaintUrgency, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent — customer is angry or escalating',
}

export interface ComplaintRequest {
  role: UserRole
  complaintType: ComplaintType
  status: ComplaintStatus
  desiredOutcome: ComplaintDesiredOutcome
  urgency: ComplaintUrgency
  notes: string  // anonymised
}

export interface ComplaintResponse {
  situationRead: string
  calmResponse: string
  apologyWithoutAdmission: string
  questionsToAsk: string[]
  whatNotToSay: string[]
  escalationSteps: string[]
  followUpTask: string
  managerApprovalWarning: string  // always present for complaints
}

// ─────────────────────────────────────────────────────────────────────
// Habit coaching workflow — internal staff coaching, not customer-facing.
// Practical micro-coaching for the daily dealership-floor habits that
// separate strong sales executives from average ones. Tone is respectful,
// direct, non-shaming.
// ─────────────────────────────────────────────────────────────────────

export type HabitArea =
  // ── Sales process flow (in order) ───────────────────────────────────
  | 'punctuality'
  | 'meet_and_greet'
  | 'qualifying_the_customer'
  | 'vehicle_presentation'
  | 'test_drive_professionalism'
  | 'closing_discipline'
  | 'handover_thoroughness'
  // ── Professional support habits ──────────────────────────────────────
  | 'presentation_and_grooming'
  | 'follow_up_discipline'
  | 'crm_hygiene'
  | 'prospecting_discipline'
  | 'active_listening'
  | 'time_management'
  | 'workplace_behaviour'
  | 'whatsapp_etiquette'
  | 'cross_department_etiquette'
  | 'other'

export type HabitState =
  | 'just_starting'
  | 'struggling'
  | 'improving'
  | 'refreshing'

export const HABIT_AREA_LABELS: Record<HabitArea, string> = {
  // ── Sales process flow (in order) ────────────────────────────────────
  punctuality:              'Punctuality — showing up and being ready',
  meet_and_greet:           'Meet and greet — first impression',
  qualifying_the_customer:  'Qualifying the customer — understanding needs',
  vehicle_presentation:     'Vehicle presentation — building value',
  test_drive_professionalism: 'Test drive professionalism',
  closing_discipline:       'Closing discipline',
  handover_thoroughness:    'Handover and delivery thoroughness',
  // ── Professional support habits ───────────────────────────────────────
  presentation_and_grooming:   'Personal presentation and grooming',
  follow_up_discipline:        'Follow-up discipline',
  crm_hygiene:                 'CRM hygiene and note-keeping',
  prospecting_discipline:      'Prospecting discipline',
  active_listening:            'Active listening with customers',
  time_management:             'Time management on the floor',
  workplace_behaviour:         'Workplace behaviour and respect',
  whatsapp_etiquette:          'Professional text and email habits',
  cross_department_etiquette:  'Working with the Transaction Manager, service and parts',
  other:                       'Other',
}

export const HABIT_STATE_LABELS: Record<HabitState, string> = {
  just_starting: 'New to this — just starting',
  struggling: 'Struggling with it',
  improving: 'Improving — want to level up',
  refreshing: 'Experienced — want a refresher',
}

export interface HabitRequest {
  role: UserRole
  habitArea: HabitArea
  state: HabitState
  challenge: string  // free-text — what is getting in the way?
}

export interface HabitResponse {
  whyItMatters: string         // 2-3 sentences, dealership-floor framing
  todayAction: string          // one specific thing to do today
  thisWeekChecklist: string[]  // 4-6 items for the week
  commonPitfalls: string[]     // 3-5 traps people fall into
  managerApprovalWarning: string  // usually empty for habits
}

// ─────────────────────────────────────────────────────────────────────
// Sales Process workflow — stage-by-stage guide for UK dealership sales.
// Different from objection/complaint: this is structured walk-through of
// "how to do this stage well", not "what to say in this live moment".
// ─────────────────────────────────────────────────────────────────────

export type SalesStage =
  | 'greeting_first_contact'
  | 'qualifying'
  | 'vehicle_presentation'
  | 'test_drive'
  | 'trade_in'
  | 'finance_introduction'
  | 'negotiation'
  | 'closing'
  | 'delivery_handover'
  | 'after_sale_check_in'

export const SALES_STAGE_LABELS: Record<SalesStage, string> = {
  greeting_first_contact: 'Greeting / first contact',
  qualifying: 'Qualifying the customer',
  vehicle_presentation: 'Vehicle presentation',
  test_drive: 'Test drive',
  trade_in: 'Part-exchange evaluation',
  finance_introduction: 'Transaction Manager introduction',
  negotiation: 'Negotiation',
  closing: 'Closing the deal',
  delivery_handover: 'Delivery / handover',
  after_sale_check_in: 'After-sale check-in',
}

export interface SalesProcessRequest {
  role: UserRole
  stage: SalesStage
  context: string  // optional free-text — what's specific about today?
}

export interface SalesProcessResponse {
  stageObjective: string        // 2-3 sentences — what this stage achieves
  stepByStep: string[]          // 6-10 ordered steps to do this stage well
  questionsToAsk: string[]      // 3-5 stage-specific qualifying questions
  whatToConfirm: string[]       // 3-5 things to confirm with manager / policy / colleagues
  commonMistakes: string[]      // 3-5 mistakes staff make at this stage
  whatComesNext: string         // bridge into the next stage
  managerApprovalWarning: string  // standard wording when commercial elements arise
}

// ─────────────────────────────────────────────────────────────────────
// Practice (role-play) workflow types — build the muscle without a real
// customer in the room. Staff types a customer scenario + their proposed
// reply; coach returns a score, what worked, what to improve, a better
// wording, why it works, and a follow-up practice task.
// ─────────────────────────────────────────────────────────────────────

export type PracticeMoment =
  | 'greeting'
  | 'qualifying'
  | 'objection_response'
  | 'price_discussion'
  | 'trade_in_discussion'
  | 'finance_discussion'
  | 'complaint_handling'
  | 'follow_up_message'
  | 'closing'
  | 'handover'
  | 'other'

export const PRACTICE_MOMENT_LABELS: Record<PracticeMoment, string> = {
  greeting: 'Greeting a new customer',
  qualifying: 'Qualifying questions',
  objection_response: 'Responding to an objection',
  price_discussion: 'Talking about price',
  trade_in_discussion: 'Talking about a part-exchange',
  finance_discussion: 'Talking about finance',
  complaint_handling: 'Handling a complaint',
  follow_up_message: 'Drafting a follow-up message',
  closing: 'Closing the deal',
  handover: 'Vehicle handover',
  other: 'Other',
}

export interface PracticeRequest {
  role: UserRole
  moment: PracticeMoment
  customerScenario: string  // anonymised — what's happening
  staffReply: string        // the wording the staff member would actually use
}

export interface PracticeResponse {
  score: number                 // 1-5, integer
  scoreReason: string           // 1-2 sentences explaining the score
  whatYouDidWell: string[]      // 2-4 specific positives
  whatToImprove: string[]       // 2-4 specific things to change
  betterWording: string         // improved version of staffReply
  whyItWorks: string            // 1-2 sentences on the improvement
  nextPracticeTask: string      // follow-up scenario to try
  managerApprovalWarning: string  // when commercial elements appear
}

// ─────────────────────────────────────────────────────────────────────
// Check-wording workflow — paste your draft, get a safer version.
// Distinct from Practice: this is "review my actual draft before I
// send it", not "score a hypothetical reply". No score — just safety
// verdict + issues + corrected version + principles.
// ─────────────────────────────────────────────────────────────────────

export type DraftType =
  | 'whatsapp'
  | 'sms'
  | 'email'
  | 'spoken_reply'
  | 'crm_note'
  | 'social_or_review_response'
  | 'other'

export type CheckVerdict = 'safe' | 'needs_work' | 'unsafe'

export const DRAFT_TYPE_LABELS: Record<DraftType, string> = {
  whatsapp: 'Text message',
  sms: 'SMS',
  email: 'Email',
  spoken_reply: 'Spoken reply to a customer',
  crm_note: 'CRM note',
  social_or_review_response: 'Social / review response',
  other: 'Other',
}

export const CHECK_VERDICT_LABELS: Record<CheckVerdict, string> = {
  safe: 'Safe to send',
  needs_work: 'Needs work',
  unsafe: 'Do not send as-is',
}

export interface CheckWordingRequest {
  role: UserRole
  draftType: DraftType
  draftText: string
  context: string  // optional — what's the situation?
}

export interface CheckWordingResponse {
  verdict: CheckVerdict
  verdictReason: string         // 1-2 sentences
  issuesFound: string[]         // specific problems detected
  improvedVersion: string       // safer rewrite
  principlesApplied: string[]   // 2-4 principles the improvements protect
  managerApprovalWarning: string  // when commercial elements appear
}

// ─────────────────────────────────────────────────────────────────────
// Deal Check workflow — lost-deal process diagnostic (opt-in coaching).
// Offered AFTER the sales exec submits the Lost Lead Audit (decision B). Walks the
// road to the sale backwards to find which step leaked, returns 1-2 leaks,
// a save-the-deal action and the skill to build. Closing is weighted
// heaviest. No customer PII — open-text notes are scanned and used
// transiently, never stored.
// ─────────────────────────────────────────────────────────────────────

export type DealCheckStep =
  | 'meet_greet'
  | 'needs_analysis'   // includes SPEEDS
  | 'decision_maker'
  | 'walk_around'
  | 'test_drive'
  | 'proposal'
  | 'objection'
  | 'closing'          // weighted heaviest
  | 'next_step'

export type DealCheckAnswer = 'yes' | 'no' | 'partly'

export const DEAL_CHECK_STEP_LABELS: Record<DealCheckStep, string> = {
  meet_greet:      'Meet and greet',
  needs_analysis:  'Found what drives the customer',
  decision_maker:  'Decision-maker identified',
  walk_around:     'Walk-around on what matters most',
  test_drive:      'Test drive',
  proposal:        'Presented the deal',
  objection:       'Objection isolated',
  closing:         'Asked for the business',
  next_step:       'Firm next step locked',
}

// The yes/no/partly questions the sales exec taps through, in their own floor language.
export const DEAL_CHECK_STEP_QUESTIONS: Record<DealCheckStep, string> = {
  meet_greet:     'Did you greet properly and earn the right to ask — not jump straight to selling?',
  needs_analysis: 'Did you find out what matters most to this customer — safety, economy, performance, looks — before showing a vehicle?',
  decision_maker: 'Did you find out who else is in the decision (e.g. a partner)?',
  walk_around:    'Did you build the walk-around on the 2-3 things that matter most to them, told as benefits — not a full feature dump?',
  test_drive:     'Did you get them behind the wheel?',
  proposal:       'Did you agree the price and part-exchange with your sales manager and hand the customer to the Transaction Manager for finance — with no monthly figure from you?',
  objection:      'When they hesitated, did you find the real reason and work it — instead of accepting "I\'ll think about it" and letting them walk?',
  closing:        'Did you actually ask for the business / try a trial close?',
  next_step:      'Did you agree a specific follow-up time and log it — or let them leave with "come back to me"?',
}

// The three honest outcomes of a Deal Check. The diagnosis must NEVER force a
// road-step leak when the sales exec ran the road properly (that was the bug).
export type DealCheckOutcome =
  | 'process_leak'         // a road step was genuinely skipped or rushed
  | 'price_gap_no_manager' // clean road, lost on a price/discount/part-exchange gap, manager NOT involved → manager-gate
  | 'clean_lost_on_price'  // clean road, manager WAS involved, genuine price loss — not a coaching failure

export type DealCheckPriceGap = 'yes' | 'no'
export type DealCheckManagerInvolved = 'yes' | 'partly' | 'no'

// The two extra self-check questions that let the Deal Check tell "you skipped a
// step" apart from "you did everything right, it was a price call above your pay grade".
export const DEAL_CHECK_PRICE_GAP_QUESTION =
  "Did it come down to a price, discount or part-exchange you couldn't decide on your own?"
export const DEAL_CHECK_MANAGER_QUESTION =
  "Did you get your sales manager involved before the customer left?"

export interface DealCheckRequest {
  role: UserRole
  leadSaveRecordId?: string          // links to the lost lead, when available
  answers: Partial<Record<DealCheckStep, DealCheckAnswer>>
  priceGap?: DealCheckPriceGap             // did it come down to a price/discount/part-exchange you couldn't decide?
  managerInvolved?: DealCheckManagerInvolved  // (if priceGap = yes) did you get your manager involved before the customer left?
  factFindNotes: string              // open text — what did you ask? (PII-scanned, not stored)
  speedsNotes: string                // open text — which top-3 SPEEDS triggers? (PII-scanned, not stored)
}

export interface DealCheckResponse {
  outcome: DealCheckOutcome          // which of the three honest outcomes this is
  whatProbablyHappened: string       // plain-language read of what actually happened
  biggestLeaks: string[]             // process_leak: 1-2 human-readable road leaks. Other outcomes: []
  primaryLeak: DealCheckStep | null  // process_leak: the #1 leak step. Other outcomes: null
  saveThisDeal: string               // the recovery move — what to do now
  buildThisSkill: {
    habitArea: HabitArea             // reuse the existing Habit-coaching areas
    why: string
  } | null                           // process_leak: a habit to build. Other outcomes: null
  nextStep: string
  managerApprovalWarning: string     // standard wording when commercial elements apply
}
