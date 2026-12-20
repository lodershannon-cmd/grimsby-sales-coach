import { GRIMSBY_CORPUS } from './grimsby'
import { GRIMSBY_TOOLS_CORPUS } from './grimsbyTools'

/**
 * Grimsby Sales Coach — Knowledge Base Retrieval
 *
 * Lightweight keyword-based retrieval over the approved corpus of UK motor
 * retail guidance documents. No vector database required for the pilot —
 * documents are scored against the query using term frequency over a
 * curated keyword map.
 *
 * Each document is pre-indexed with:
 *   - A short excerpt used as the corpus addendum in the system prompt.
 *   - A set of trigger keywords that indicate relevance.
 *
 * The retriever returns the top-N most relevant excerpts for injection
 * into the OpenAI system prompt via composeSystemPrompt. Responses that
 * cite corpus content will note "Based on dealership guidance" so the
 * staff member understands the source.
 *
 * Future upgrade path: replace this keyword scorer with a Supabase
 * pgvector table + text-embedding-3-small for semantic search when the
 * corpus grows beyond ~20 documents.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Corpus registry
// ─────────────────────────────────────────────────────────────────────────────

interface CorpusDocument {
  /** Short identifier shown in prompt attribution */
  id: string
  /** Title printed in the system prompt header */
  title: string
  /** Keywords that boost this document's relevance score */
  keywords: string[]
  /**
   * The condensed guidance injected into the system prompt.
   * Keep each excerpt under ~600 words to limit token overhead.
   */
  excerpt: string
}

const LEGACY_CORPUS: CorpusDocument[] = [
  {
    id: 'sales-process',
    title: 'UK Dealership Sales Process',
    keywords: [
      'sales process', 'steps', 'greet', 'greeting', 'needs analysis',
      'test drive', 'walk-around', 'proposal', 'closing', 'close',
      'handover', 'delivery', 'sell', 'selling', 'vehicle selection',
      'demonstrat', 'present', 'eight steps', '8 steps',
    ],
    excerpt: `UK DEALERSHIP SALES PROCESS (Approved Guidance)
The 8 steps: (1) Meet & Greet — stand up, walk to the customer, never wait behind a desk. Ask "What brings you in today?" not "Can I help you?" (2) Needs Analysis — ask open questions before showing vehicles. Who is it for? What do they use it for? Cash or finance? (3) Vehicle Selection & Walk-Around — present only vehicles that match needs. Benefits not features. (4) Test Drive — every serious buyer must be offered a test drive. Get the licence first. Join the drive. (5) The Proposal — use the price list, never quote from memory. Prepare price, discount allowed and part-exchange allowed on paper; the Transaction Manager quotes the monthly payment, not the sales exec. (6) Handle Objections — objections are buying signals; no fixed script. Find the crux, work out what you missed on the road, and if you can't overcome it yourself, involve your manager so it doesn't stop the deal. Never drop price yourself. (7) Close — only after the road is done. Ask "What do we need to do to make the deal happen today?", then trade any concession for commitment with "if I, will you?". If you can't close the deal, close the appointment. (8) Handover & Follow-Up — delivery must be as good as the sale. Three-day check-in call. Log every contact in the CRM.`,
  },

  {
    id: 'objections',
    title: 'Objection Handling',
    keywords: [
      'objection', 'expensive', 'too much', 'price', 'cheaper', 'competitor',
      'think about', 'not sure', 'wife', 'husband', 'family', 'finance rate',
      'colour', 'color', 'not ready', 'consider', 'maybe', 'check', 'feel felt found',
    ],
    excerpt: `OBJECTION HANDLING (Approved Guidance)
Objections are buying signals — a customer who objects is still engaged.
Framework: (1) Acknowledge — never argue. (2) Ask — clarify the real concern. (3) Respond — address the real concern, not the surface objection. (4) Confirm — check your response landed.

Key responses:
- "Too expensive" → "What budget were you working with? I want to make sure we look at the right options." Never drop price without manager approval.
- "Need to think about it" → "What is the main thing you want to think through? I may be able to help now." Agree a specific callback time before they leave.
- "Spouse/family needs to see it" → Welcome this. Offer a second appointment.
- "Seen it cheaper elsewhere" → "Same spec and mileage?" Explore the full package. Do not badmouth competitors. Do not promise to beat the price without manager approval.
- "Finance rate too high" → Refer directly to the Transaction Manager. Do not guess alternative rates.
MANDATORY: Always escalate pricing, discounts, and finance rate discussions to manager or the Transaction Manager.`,
  },

  {
    id: 'customer-communication',
    title: 'Customer Communication Standards',
    keywords: [
      'greeting', 'communication', 'language', 'angry', 'upset', 'frustrated',
      'difficult', 'text', 'message', 'follow up', 'culture', 'respect',
      'professional', 'presentation', 'body language', 'tone', 'rude', 'attitude',
      'emotion', 'calm', 'de-escalate',
    ],
    excerpt: `CUSTOMER COMMUNICATION STANDARDS (Approved Guidance)
Never assume a customer's ability to afford based on appearance.

Text and email: respond within one hour during business hours (Grimsby lead rule). Full sentences. Never send price/finance over text without context caveat. Sign off with name and dealership.

When a customer is upset: (1) Stay calm, lower your voice. (2) Use their name if you know it. (3) "I hear you — let me make sure I understand what happened." (4) Take notes visibly. (5) Do not promise what you cannot deliver. (6) Do not argue about who is right. (7) Involve your manager immediately if it escalates.

Never say: "That's not my problem." "I don't know" (without a plan). "We can't do that" — instead say "Here is what we can do."`,
  },

  {
    id: 'escalation-protocol',
    title: 'Manager Escalation Protocol',
    keywords: [
      'manager', 'escalate', 'escalation', 'approve', 'approval',
      'discount', 'price', 'finance', 'warranty', 'part-exchange', 'trade in',
      'delivery date', 'complaint', 'legal', 'gdpr', 'consumer',
      'vin', 'registration', 'personal data', 'disciplinary', 'involve manager',
    ],
    excerpt: `MANAGER ESCALATION PROTOCOL (Approved Guidance)
Escalating is professional behaviour that protects everyone.

MANDATORY escalation before confirming anything in:
- Pricing/discounts: any discount, competitor price match, removing fees.
- Finance/the Transaction Manager: specific rate, approval prediction, deposit amounts, finance products.
- Part-exchange: any valuation figure — always via system/Sales Manager.
- Warranty: what is/isn't covered, whether a fault is covered.
- Delivery dates: specific dates only after written confirmation from Workshop.
- Complaints: log and involve manager immediately. Legal threats → dealer principal.
- Personal data: ID, reg, VIN, finance account, banking details, addresses.

Professional wording to use: "I want to get you exactly the right answer — let me bring in [manager's name]."
Wording to avoid: "I'll have to ask my boss." "That's not up to me."
After escalation: log the outcome in the CRM — what was promised, by whom, by when.`,
  },







  {
    id: 'qualifying-the-customer',
    title: 'Qualifying the Customer — Understanding Needs',
    keywords: [
      'qualify', 'qualifying', 'needs analysis', 'needs', 'questions', 'open questions',
      'budget', 'listen', 'understand', 'use', 'purpose', 'who drives', 'replace',
      'cash', 'finance', 'business', 'private', 'when', 'timeline', 'decision maker',
      'right vehicle', 'selection', 'discovery',
    ],
    excerpt: `QUALIFYING THE CUSTOMER (Grimsby Sales Coach Approved Guidance)

WHY QUALIFYING COMES BEFORE SHOWING A VEHICLE:
Most sales executives show a vehicle too quickly — before they understand the customer's life, needs, budget, or timeline. The result: they demonstrate the wrong vehicle, lose credibility, and end up in a price conversation before they have built any value. Qualifying correctly means you show the RIGHT vehicle the FIRST time. That alone closes more deals.

THE RULE: LISTEN MORE THAN YOU SPEAK.
In the needs analysis phase, the customer should be speaking for at least 60% of the time. Your job is to ask, listen, and understand — not to fill the silence with vehicle features.

THE KEY QUESTIONS (every qualifying session):
1. "What are you replacing or adding to?" — Tells you the category and size.
2. "What do you use it for day-to-day?" — Tells you what matters: fuel economy, load capacity, city driving, long-distance, off-road.
3. "Who else will be driving it?" — Family? Employees? Changes the vehicle type and features needed.
4. "Are you looking at new or used, or are you open to both?" — Sets the range.
5. "Were you thinking of paying cash or using finance?" — Tells you how to structure the proposal.
6. "Is this a private purchase or a business vehicle?" — Affects VAT, financing, and documentation.
7. "Have you seen anything specific that caught your eye?" — Reveals what they are already thinking.
8. "What would the perfect vehicle look like for you?" — Open-ended. Lets them tell you exactly what to sell them.

DO NOT ASK ABOUT BUDGET LIKE THIS:
- Wrong: "What's your budget?" — many customers find this intrusive early on.
- Better: "Were you working with a monthly payment in mind, or was it more a total price?" — Softer, more natural, and gets you the same information.

ACTIVE LISTENING IN QUALIFYING:
- Take notes visibly. Customers trust that you heard them when you write it down.
- Repeat back what you heard: "So you need something that can handle school runs during the week and a Lake District trip in August — have I got that right?"
- Never interrupt. Never assume. Never jump to a vehicle before you have the full picture.

WHAT HAPPENS WHEN YOU SKIP QUALIFYING:
- You show the wrong vehicle. Customer loses interest or feels misunderstood.
- You end up in a price discussion before you've built any value.
- The customer leaves to "think about it" — because they don't feel understood.
- You have no ammunition to handle objections because you don't know what really matters to them.

LOCAL CONTEXT:
- Most customers research online before arriving — they often already know the model. Your job is still to confirm their thinking, not skip the process.
- Large family groups sometimes arrive together. Qualify the decision-maker, but acknowledge everyone warmly.
- Do not rush qualifying because the floor is busy. A 10-minute needs analysis saves a 60-minute failed demo.`,
  },

  {
    id: 'vehicle-presentation',
    title: 'Vehicle Presentation and Building Value',
    keywords: [
      'vehicle presentation', 'present', 'walk-around', 'walk around', 'demo',
      'demonstrate', 'feature', 'benefit', 'value', 'build value', 'justify price',
      'expensive', 'price', 'worth', 'show the car', 'show the vehicle',
      'product knowledge', 'selling features', 'explain', 'walkaround',
      'highlight', 'selling points', 'value building', 'feature benefit',
    ],
    excerpt: `VEHICLE PRESENTATION AND BUILDING VALUE (Grimsby Sales Coach Approved Guidance)

WHY THIS STEP DECIDES THE PRICE CONVERSATION:
Most objections about price happen because the sales executive skipped or rushed the vehicle presentation. When a customer fully understands what they are getting — when they can feel, see, and connect with the vehicle — the price becomes easier to justify. A thorough presentation builds perceived value before any number is mentioned. Customers who say "it's too expensive" have usually not been given enough reasons to feel it is worth the price.

THE GOLDEN RULE — BENEFITS, NOT FEATURES:
A feature is what the vehicle HAS. A benefit is what that means for THIS customer in THEIR life.
- Wrong: "It has a 2.0 turbocharged engine."
- Right: "The 2.0 turbo means you get strong overtaking power on the A180 without the fuel bill of a bigger engine."
- Wrong: "It has a panoramic sunroof."
- Right: "Your kids will love that roof on road trips — it makes the cabin feel completely open."

Qualify FIRST. You only know which features matter once you know the customer's life. A daily commuter into Hull cares about fuel economy and parking sensors. A Lincolnshire farmer cares about ground clearance and towing. A young professional cares about connectivity and how the car looks. Tailor every presentation to what you learnt during the needs analysis. Never do a generic rundown.

THE STRUCTURED WALK-AROUND (4 positions):
Position 1 — Exterior front: Design, grille, headlights, approach angle. "Notice how the front is planted — that's confidence on the road."
Position 2 — Driver's side: Door seals, side profile, wheel arch, alloys. Open the driver's door and let them sit in before you say anything. Let them feel it first.
Position 3 — Rear: Boot space, tow hitch if relevant, rear lights. Lift the boot. Show the spare tyre. "You could fit a full family trip in there easily."
Position 4 — Interior from passenger side: Infotainment, safety features, storage, leg room. Let the customer's hands touch controls. Never talk AT them — talk WITH them.

KEY PRINCIPLES FROM GRIMSBY SALES TRAINING:
1. SLOW DOWN. Sales executives rush. The customer's brain needs time to attach emotional value to the vehicle. Pause. Let them look.
2. INVOLVE THEM PHYSICALLY. Open the bonnet. Show the engine bay. Let them press buttons. Physical contact creates ownership feelings before the sale is made.
3. TIE BACK TO THE CUSTOMER. After every feature-benefit statement, link it to something specific they said during qualification: "You mentioned you drive the N2 every day — that's exactly why this lane-keep assist is worth paying attention to."
4. THE PRICE OBJECTION IS YOUR FAULT IF YOU SKIPPED THIS. If a customer says "that's too expensive" after a proper walk-around, there is a conversation to have. If they say it after a rushed 5-minute demo, the presentation failed — not the customer.
5. NEVER APOLOGISE FOR THE PRICE IN ADVANCE. Phrases like "it's not the cheapest but…" or "I know it's a lot of money…" destroy value before you've built it. Present with confidence.
6. DO NOT COMPARE TO COMPETITORS UNPROMPTED. If the customer raises a competitor, respond calmly. Never badmouth. "I can only speak to what this vehicle offers — let me show you what makes it worth the money."

COMMON VEHICLE PRESENTATION MISTAKES ON THE SHOWROOM FLOOR:
- Talking non-stop without pausing for the customer to respond or react.
- Presenting features that have nothing to do with what the customer said they needed.
- Standing next to the customer while they sit in the vehicle, instead of crouching to their eye level.
- Pointing at things from a distance instead of physically demonstrating them.
- Starting with price before completing the presentation.
- Skipping the boot, the engine bay, or the rear — especially with family buyers.
- Using manufacturer jargon without translating it into real-life meaning.

CLOSING THE PRESENTATION:
Before moving to the test drive or proposal, ask: "What do you like most about what you have seen so far?" This anchors their positive feelings, surfaces any gaps, and moves the conversation forward naturally. If they struggle to name anything they liked, your presentation has work to do — ask what was missing.`,
  },

  {
    id: 'follow-up-habits',
    title: 'Follow-Up Habits and CRM Discipline',
    keywords: [
      'follow up', 'follow-up', 'crm', 'callback', 'call back', 'text',
      'contact', 'reach out', 'message', 'referral', 'log', 'record',
      'reminder', 'schedule', 'pipeline', 'pipeline', 'prospect', 'hot lead',
      'ghosted', 'no response', 'day 3', 'day 7', 'same day',
    ],
    excerpt: `FOLLOW-UP HABITS (Approved Guidance)
Most deals are lost because the salesperson stopped following up — not because the customer chose a competitor.

Framework:
- Same day/Day 1: Thank-you text referencing something personal from the conversation. Attach a photo of the vehicle they showed interest in.
- Day 3: Gentle check-in without pressure. Address any specific concern they raised.
- Day 7: If no response, try a different channel. Keep it brief.
- After Day 7: Log in CRM, set 30-day re-engagement reminder. Do not bombard.

CRM discipline (non-negotiable): Log every customer interaction — date, method, what was discussed, what they said, next step agreed, next follow-up date. If it is not in the CRM, it did not happen.

Text rules: respond during business hours. Full sentences. No message stacking. Never add a customer to a group message. Follow the FCA wording rules for any money mention.

Referral opportunity: After a successful handover — "If you know anyone looking for a vehicle, I would love to help them."`,
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Retrieval
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Scores a document against the query by counting keyword hits.
 * Case-insensitive, partial-word match (substring).
 */
function scoreDocument(doc: CorpusDocument, queryLower: string): number {
  let score = 0
  for (const keyword of doc.keywords) {
    if (queryLower.includes(keyword.toLowerCase())) {
      score += 1
    }
  }
  return score
}

// Grimsby pack first, then the general sales-craft documents.
const EXCLUDED_LEGACY_IDS = new Set<string>()
const CORPUS: CorpusDocument[] = [
  ...GRIMSBY_CORPUS,
  ...GRIMSBY_TOOLS_CORPUS,
  ...LEGACY_CORPUS.filter((doc) => !EXCLUDED_LEGACY_IDS.has(doc.id)),
]

/**
 * Returns the top `maxDocs` corpus excerpts relevant to the query.
 * Returns an empty array when no document scores above the threshold.
 */
export function retrieveKnowledge(
  query: string,
  options: { maxDocs?: number; minScore?: number } = {}
): CorpusDocument[] {
  const { maxDocs = 3, minScore = 1 } = options
  const queryLower = query.toLowerCase()

  const scored = CORPUS.map((doc) => ({
    doc,
    score: scoreDocument(doc, queryLower),
  }))
    .filter(({ score }) => score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxDocs)

  return scored.map(({ doc }) => doc)
}

/**
 * Formats retrieved documents as a system-prompt addendum.
 * Returns an empty string when no relevant documents are found.
 *
 * The header instructs the model to cite corpus content so staff members
 * understand they are receiving approved dealership guidance.
 */
export function buildKnowledgeAddendum(query: string): string {
  const docs = retrieveKnowledge(query)
  if (docs.length === 0) return ''

  const sections = docs
    .map((doc) => `### ${doc.title}\n\n${doc.excerpt}`)
    .join('\n\n---\n\n')

  return `APPROVED DEALERSHIP GUIDANCE — the following content is D. M. Keith Grimsby guidance approved by the Dealer Principal. Where it gives a Grimsby rule, follow it exactly. Reference it where relevant. When your response is based on this guidance, you may note "Based on dealership guidance" so the user understands the source.\n\n${sections}`
}
