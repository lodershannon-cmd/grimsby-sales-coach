import { UserRole, SituationCategory, CoachResponse } from './types'

const STANDARD_MANAGER_WARNING =
  'Check with your manager before confirming anything commercial, legal, finance-related, pricing-related, warranty-related, discount-related, part-exchange-related or policy-related.'

const URGENT_MANAGER_WARNING =
  'This situation requires immediate manager involvement. Do not attempt to resolve, commit to, or dismiss this matter without manager approval and presence.'

interface CategoryData {
  situationRead: string
  immediateResponse: string
  questionsToAsk: string[]
  whatNotToSay: string[]
  suggestedWording: string
  escalationTrigger: string
  crmNote: string
  requiresManagerWarning: boolean
  isUrgent?: boolean
}

const categoryData: Record<SituationCategory, CategoryData> = {
  pricing_pressure: {
    situationRead:
      'The customer is expressing concern about the vehicle price. This is one of the most common situations in dealership sales. It needs empathy and structured fact-finding — not a defensive response or an impulsive concession.',
    immediateResponse:
      'Acknowledge the concern without dismissing it or making any commercial commitment. Your job right now is to understand what is driving the concern — not to defend the price or reduce it.',
    questionsToAsk: [
      'What price range were you expecting, and what led you to that expectation?',
      'Are you comparing this vehicle to a specific alternative you have seen or been quoted on?',
      'What is your preferred payment structure — cash, finance, or part-exchange?',
      'What is most important to you in this purchase beyond price?',
      'Have you considered the full cost of ownership including service plan, warranty and running costs?',
    ],
    whatNotToSay: [
      '"I can see what I can do — what will it take to sign today?"',
      '"The price is set. We do not negotiate."',
      '"If you find it cheaper, bring me the quote and I will beat it."',
      '"Finance can make the monthly feel smaller — do not worry about the price."',
      '"This is already our absolute best price."',
    ],
    suggestedWording:
      'I hear you — price is one of the most important parts of this decision and I want to make sure it works for you. Before we talk numbers, help me understand your expectations properly so I can come back to you with the right conversation. What budget were you working with, and what brought you to this specific vehicle?',
    escalationTrigger:
      'Escalate to your sales manager before agreeing to any price adjustment, discount, additional accessories, warranty inclusion, or deal structure change. Do not commit to any revised pricing without manager approval.',
    crmNote:
      'Customer raised pricing concern during initial engagement. Acknowledged and explored without commitment. Referred to manager for deal structure review.',
    requiresManagerWarning: true,
  },

  discount_request: {
    situationRead:
      'The customer is requesting a discount as a condition of proceeding. This is a common pressure tactic designed to force an immediate commercial decision — often before the real value conversation has happened. Do not react impulsively.',
    immediateResponse:
      'Do not agree to a discount. Acknowledge the customer\'s readiness to move forward — which is positive — but explain clearly that the right way to structure the deal is through the proper process with your manager involved.',
    questionsToAsk: [
      'What is driving the specific discount request — affordability, a competing offer, or something else?',
      'Is there a particular element of the deal that does not work for you right now?',
      'Have you considered all available finance and payment options?',
      'What would the deal need to look like for you to feel confident about it?',
      'Is there a specific deadline that is making today feel important to you?',
    ],
    whatNotToSay: [
      '"I can definitely get something off for you."',
      '"Let me check what I can do — how much were you thinking?"',
      '"If you sign today I can get you a deal."',
      '"I will throw in extras to make it work."',
      '"My manager will probably say yes — let me just get the papers."',
    ],
    suggestedWording:
      'I appreciate that you are ready to move forward — that is great. The right way to make sure this deal works for both of us is to structure it properly with my manager involved. I do not want to promise you something I cannot deliver. Let me bring the right person into this conversation so we can put together the best possible offer for you.',
    escalationTrigger:
      'Escalate to your sales manager immediately. Any discount, added value or deal adjustment must be manager-approved before being offered. Do not make informal promises about what might be possible.',
    crmNote:
      'Customer indicated readiness to proceed subject to commercial discussion. Escalated to manager for deal structure review. No discount or commitment made.',
    requiresManagerWarning: true,
  },

  competitor_quote: {
    situationRead:
      'The customer is using a competing offer to apply pricing pressure and push for an immediate price match or discount. This needs a calm, structured response — not a reactive concession or dismissal of the claim.',
    immediateResponse:
      'Acknowledge the information without accepting the claim or reacting defensively. Ask for details of the competing offer so it can be properly compared before any response is given.',
    questionsToAsk: [
      'Is the competing offer for the same model, year, mileage and exact specification?',
      'Does it include the same fees, accessories, warranty position and delivery conditions?',
      'Is the competing vehicle physically available and confirmed in stock right now?',
      'Is the offer in writing, or was it a verbal quote?',
      'If we could match the right offer, are you ready to proceed today?',
    ],
    whatNotToSay: [
      '"We will beat any price — guaranteed."',
      '"I can get you that discount right now."',
      '"That dealer is not being honest with you."',
      '"This price is only valid if you sign today."',
      '"Finance can make our deal work better than theirs."',
    ],
    suggestedWording:
      'I understand price is important to you. Before I respond to the other offer, I need to compare it properly — same vehicle, same specification, same fees, same conditions. Let me get the details from you and take it to my manager so we can give you a proper answer rather than a guess or a rushed commitment.',
    escalationTrigger:
      'Escalate to your sales manager before committing to any discount, price match, added value, deal structure or commercial response. Do not respond to a competitor quote without manager involvement.',
    crmNote:
      'Customer advised of competing offer from another dealership. Details requested for manager review and proper comparison. No commitment or price response made.',
    requiresManagerWarning: true,
  },

  finance_question: {
    situationRead:
      'The customer is seeking certainty about finance approval before committing. Finance approval is never guaranteed and must not be promised or implied — this is both a legal risk and a compliance matter that applies to every dealership.',
    immediateResponse:
      'Acknowledge their concern about finance without making any representation about approval likelihood. Direct them to the proper finance application process and involve your Transaction Manager or manager immediately.',
    questionsToAsk: [
      'Have they recently checked their credit profile through a bureau?',
      'Do they have a clear picture of their current income and monthly expense position?',
      'Are there existing credit agreements that may affect their application?',
      'What deposit, if any, are they planning to put down?',
      'Would they like to start a formal application so we can get real answers from the bank?',
    ],
    whatNotToSay: [
      '"Finance will definitely go through — do not worry."',
      '"With your income, you will qualify easily."',
      '"We always find a way to get finance approved."',
      '"The bank will sort it out."',
      '"Your credit looks fine from what you have told me."',
    ],
    suggestedWording:
      'Finance approval depends entirely on your credit profile and the lender\'s assessment — it is not something I am able to guarantee upfront. What I can do is help you start a proper application so we get real answers from the bank. That gives you the certainty you need rather than a guess from me. Would you like to take that step with our finance specialist?',
    escalationTrigger:
      'Refer to your Transaction Manager or manager immediately. Do not make any representations about the likelihood of finance approval under any circumstances.',
    crmNote:
      'Customer enquired about finance eligibility and approval. Process explained. Referred to the Transaction Manager for formal application and bank assessment. No approval implied or committed.',
    requiresManagerWarning: true,
  },

  trade_in_concern: {
    situationRead:
      'The customer is dissatisfied with the part-exchange valuation. This is very common and needs empathy, honest transparency about the valuation process, and manager involvement before any adjustment is discussed.',
    immediateResponse:
      'Do not get defensive, dismiss the concern, or argue. Acknowledge that everyone wants the best value for their vehicle. Explain the valuation process calmly and involve management before any price discussion happens.',
    questionsToAsk: [
      'What price were they expecting, and where did that figure come from?',
      'Do they have a recent written valuation or firm offer from another buyer?',
      'What is the full documented service and maintenance history of the vehicle?',
      'Are they aware of what similar vehicles are currently trading for in the wholesale market?',
      'Have they considered the time, admin and risk involved in a private sale versus a clean part-exchange?',
    ],
    whatNotToSay: [
      '"We are not trying to steal your car."',
      '"That is the best we can do — take it or leave it."',
      '"You will never get that price from anyone."',
      '"Private sales are risky — just take our offer."',
      '"The market is down right now, that is why it is low."',
    ],
    suggestedWording:
      'I understand this is an important part of the deal for you. Our valuations are based on current market conditions, the vehicle\'s condition and what we can realistically achieve when we resell. I want to make sure we explain that properly. Let me get the manager to walk through the valuation with you so you can see exactly how we arrived at the figure.',
    escalationTrigger:
      'Escalate to sales manager or Transaction Manager before discussing any adjustment to the part-exchange offer. Do not make informal upward adjustments or promises of "what we might be able to do".',
    crmNote:
      'Customer expressed dissatisfaction with part-exchange valuation. Process explained. Manager review requested. No revised offer made at this stage.',
    requiresManagerWarning: true,
  },

  vehicle_availability: {
    situationRead:
      'The customer wants confirmation that a specific vehicle is available before making plans to travel or commit time. Incorrect availability information causes wasted journeys, breaks trust and reflects badly on the dealership.',
    immediateResponse:
      'Never confirm availability without checking live stock first. Do not assume, guess, or overpromise. Get a confirmed answer before saying anything about availability.',
    questionsToAsk: [
      'Have you checked the live stock position for this exact vehicle — correct spec, colour and model year?',
      'Is the vehicle reserved, in process, or allocated to another customer?',
      'How far is the customer planning to travel, and what is their timeline?',
      'Do you have a suitable alternative option if the first choice is not available?',
      'Has the customer visited or enquired before?',
    ],
    whatNotToSay: [
      '"Yes, it is definitely here — come on in."',
      '"We always have that model in stock."',
      '"I will hold it for you until this afternoon."',
      '"The vehicle will be ready when you arrive."',
      '"I think we have one — let me guess."',
    ],
    suggestedWording:
      'I want to make sure you do not have a wasted trip. Let me confirm the exact availability of that vehicle right now before you make any plans. I will come back to you within [x minutes] with a confirmed answer so you can make the right decision with accurate information.',
    escalationTrigger:
      'Confirm with manager, stock controller, or fleet department before committing to availability or vehicle holds. Do not tell a customer a vehicle is available without live verification.',
    crmNote:
      'Customer enquired about specific vehicle availability. Stock status to be verified before confirmation. Customer advised that callback to follow with confirmed answer.',
    requiresManagerWarning: false,
  },

  delivery_delay: {
    situationRead:
      'The customer is frustrated about a delayed delivery and feels their time has been disrespected. This is both a complaint and a trust issue. It requires immediate empathy, accurate information, and management involvement — not excuses or blame.',
    immediateResponse:
      'Lead with empathy. Do not make excuses. Do not blame other departments. Get accurate facts before making any new commitments, and escalate to management immediately.',
    questionsToAsk: [
      'What was the original confirmed delivery date communicated to the customer?',
      'Were they given any explanation for the delay when it happened?',
      'What specifically is most inconvenient about the delay for them?',
      'Have they made arrangements based on the original date — insurance, travel, existing vehicle disposal?',
      'What would a fair resolution look like from their perspective?',
    ],
    whatNotToSay: [
      '"It is not my fault — the workshop is behind."',
      '"These things happen in this industry."',
      '"The supplier is to blame for the delay."',
      '"It will definitely be ready by [date] — I promise."',
      '"I am sure it is almost done."',
    ],
    suggestedWording:
      'I completely understand your frustration and I sincerely apologise that we have not met the commitment made to you. I am going to get the manager involved right now so we can give you an accurate status update and a realistic new timeline. You deserve a straight answer — not another guess.',
    escalationTrigger:
      'Escalate to manager and the relevant department — workshop, logistics or fleet — immediately. Do not make new delivery commitments without verified confirmation from the responsible department.',
    crmNote:
      'Customer frustrated about delivery delay. Apology expressed without specific new commitment. Manager notified for status update, revised timeline and customer recovery response.',
    requiresManagerWarning: true,
    isUrgent: true,
  },

  complaint: {
    situationRead:
      'The customer is raising a formal complaint — often about something promised or committed by another staff member. This is a service recovery situation and a potential liability matter that must be handled with full care and management involvement.',
    immediateResponse:
      'Listen fully without interrupting or challenging the claim. Do not dismiss, deflect, make promises alone, or attempt to investigate without your manager present. Acknowledge and escalate immediately.',
    questionsToAsk: [
      'Can they explain exactly what was said or committed, and when did this happen?',
      'Who did they speak with previously at the dealership?',
      'Do they have any written confirmation of what was promised?',
      'How long has this been unresolved, and have they raised it before?',
      'What resolution would feel fair and reasonable to them?',
    ],
    whatNotToSay: [
      '"That person would never have said that."',
      '"It is not our policy to do that."',
      '"I cannot do anything about what someone else promised."',
      '"That is not my problem — you need to speak to the right person."',
      '"You should have got it in writing."',
    ],
    suggestedWording:
      'Thank you for raising this directly with me. I want to make sure your concern is handled properly and fairly. I am going to get a manager involved right now who has the authority to look at this fully and give you a proper response. Please bear with me for just one moment.',
    escalationTrigger:
      'Escalate to manager immediately. Do not attempt to resolve, dispute, validate or dismiss the complaint without manager presence. This may have legal, commercial or reputational implications.',
    crmNote:
      'Customer raised formal complaint regarding previous staff commitment or service experience. Full details noted. Manager escalated for resolution response. No commitments or admissions made.',
    requiresManagerWarning: true,
    isUrgent: true,
  },

  objection_handling: {
    situationRead:
      '"I need to think about it" almost always means there is an unresolved concern that has not been identified yet. The real objection is usually beneath the surface. Your job is to surface it — not to push, pressure, or close prematurely.',
    immediateResponse:
      'Do not pressure or rush the customer. Create space and ask genuine questions to understand what is actually holding them back. Avoid closing pressure tactics — they almost always backfire and damage trust.',
    questionsToAsk: [
      '"What is the one thing that is holding you back right now?"',
      '"Is there anything about the vehicle, the deal or the process that does not feel right?"',
      '"If we could resolve that concern today, would you be ready to move forward?"',
      '"Is your hesitation about price, monthly payment, timing, or something else entirely?"',
      '"What would make you feel fully confident about this decision?"',
    ],
    whatNotToSay: [
      '"You need to decide now — this deal will not last."',
      '"I have had three other people interested in this car today."',
      '"Finance rates are going up — this is the best time to buy."',
      '"Let me just get the papers and we can sort the details later."',
      '"What is there even to think about?"',
    ],
    suggestedWording:
      'I completely understand — this is a significant purchase and I want you to feel confident about it. Can I ask what specifically is making you want to think it through? I am not trying to rush you. I just want to make sure there is nothing I can answer or clarify that would help you feel more certain.',
    escalationTrigger:
      'Escalate to manager if the objection is commercial — price, deal structure, part-exchange or finance-related — and the customer is otherwise ready to proceed.',
    crmNote:
      'Customer undecided after initial engagement. Objection explored. Nature of concern: [note without personal data]. Follow-up action scheduled.',
    requiresManagerWarning: false,
  },

  follow_up: {
    situationRead:
      'The customer has visited or enquired but has not responded to follow-up. This is a normal part of the sales process. Each contact attempt must have a clear, professional reason behind it — not just checking in.',
    immediateResponse:
      'Do not call repeatedly without offering something of value. Structure each follow-up with a specific, relevant reason for making contact. Desperation in follow-up drives customers away.',
    questionsToAsk: [
      'When was the last contact and what was the outcome of that interaction?',
      'Was any specific concern identified during their visit or last call?',
      'Have you tried alternative contact methods — text message, email?',
      'How many attempts have been made and over what period of time?',
      'Has anything changed — new stock, updated pricing, available service offer — since their visit?',
    ],
    whatNotToSay: [
      '"You have not responded to any of my calls."',
      '"I just wanted to check in again."',
      '"Are you still interested or should I stop calling?"',
      '"We have another customer looking at this car."',
      '"I am just following up."',
    ],
    suggestedWording:
      'Good [morning/afternoon]. This is [your name] from [dealership]. I wanted to follow up on the [vehicle] you viewed recently. I have [a specific update or new piece of information] that I thought would be useful for your decision. Would you have a few minutes for a quick call, or would it be easier to pop back in for another look?',
    escalationTrigger:
      'Refer to manager if you have been unsuccessful after three to four professional attempts. They may advise on a different approach, alternative contact, or whether to pause follow-up.',
    crmNote:
      'Follow-up attempt [number] made. Contact method: [call/text/email]. Outcome: [answered / no reply / callback requested]. Next follow-up scheduled: [date and method].',
    requiresManagerWarning: false,
  },

  prospecting: {
    situationRead:
      'You need to contact a lead who has not yet fully engaged. Cold or warm prospecting requires preparation, a clear value proposition and a structured opening — not an informal or desperate pitch.',
    immediateResponse:
      'Prepare your opening before making contact. Know what you are offering, why it is relevant to this person, and what a successful first call looks like. Keep it short, relevant and professional.',
    questionsToAsk: [
      'What do you know about their enquiry — which vehicle, what budget, what timeline?',
      'What is the most appropriate contact method based on how they originally enquired?',
      'Have they been contacted before by anyone at the dealership?',
      'What is your planned opening that offers value rather than just asking if they want to buy?',
      'What is your follow-up plan if they do not answer or respond?',
    ],
    whatNotToSay: [
      '"Hi, just checking if you still want to buy the car."',
      '"I have a great deal for you today only."',
      '"You enquired online — are you interested or not?"',
      '"We have a special on this weekend."',
      '"When are you coming in to see us?"',
    ],
    suggestedWording:
      'Good [morning/afternoon], this is [your name] from [dealership]. You recently showed interest in [vehicle or category]. I wanted to reach out personally to see if I can help you find the right vehicle and answer any questions. Do you have two minutes to chat about what you are looking for?',
    escalationTrigger:
      'Escalate to manager if the prospect has had multiple failed contacts, if there was a complaint or issue in a previous interaction, or if a senior-level approach is more appropriate.',
    crmNote:
      'Prospecting contact attempted. Source: [online enquiry / walk-in / referral]. Outcome: [answered / no reply / callback requested]. Next action: [date and method].',
    requiresManagerWarning: false,
  },

  test_drive: {
    situationRead:
      'A customer wants to test drive but is reluctant to provide identifying information upfront. The dealership has legal and insurance requirements for test drives that must be met — but these must be communicated respectfully and professionally.',
    immediateResponse:
      'Explain the reason for the information requirement clearly and professionally. Do not make it feel like an interrogation. Make the process feel secure, respectful and straightforward.',
    questionsToAsk: [
      'Are they comfortable providing their driver\'s licence for insurance purposes?',
      'Do they understand clearly why the information is a requirement?',
      'Is there a specific concern driving their reluctance that you can address?',
      'Have they driven this model before, or is this a first experience with it?',
      'Is the vehicle correctly prepared and ready for the test drive?',
    ],
    whatNotToSay: [
      '"We cannot let you drive without all your details — that is the rule."',
      '"Everyone must provide their ID number and proof of address."',
      '"If you do not want to give us your information, you cannot drive."',
      '"That is just our policy."',
      '"We need everything before we can proceed."',
    ],
    suggestedWording:
      'I completely understand — your privacy matters to us and we treat all information carefully. The only reason we need your driver\'s licence is to meet our insurance cover requirements while you are behind the wheel. It is standard practice across all dealerships and we do not use it for any other purpose without your permission.',
    escalationTrigger:
      'Escalate to manager if the customer refuses all documentation and still wishes to proceed. Do not allow a test drive without meeting the minimum insurance and legal documentation requirements.',
    crmNote:
      'Test drive requested. Documentation requirement explained to customer. Outcome: [agreed and completed / declined / pending]. Test drive conducted: [yes / no].',
    requiresManagerWarning: false,
  },

  handover: {
    situationRead:
      'The customer is collecting their vehicle today. This is the highest-value moment in the entire customer relationship — the first impression of ownership. A rushed or unprepared handover can undermine an otherwise excellent sale.',
    immediateResponse:
      'Prepare everything well in advance. The vehicle must be ready, clean and fuelled. All paperwork must be complete and signed. You must know the key features before the customer arrives.',
    questionsToAsk: [
      'Is the vehicle fully ready — clean, fuelled, in agreed condition, and in the right location?',
      'Has all paperwork been completed, signed and copies prepared for the customer?',
      'Has the finance provider confirmed that all documentation is complete and in order?',
      'Has the part-exchange vehicle been processed and all personal items removed?',
      'Do you know the key technology features and infotainment system to demonstrate properly?',
    ],
    whatNotToSay: [
      '"Here are the keys — you should be good to go."',
      '"Just sign here, here and here — we need to get you moving."',
      '"I will send you a video on how to use the features."',
      '"The car is around the back somewhere — let me find it."',
      '"Most of it you will figure out as you go."',
    ],
    suggestedWording:
      'Welcome back — today is an exciting day and I want to make sure you leave feeling fully confident with your vehicle. We have set time aside to go through everything properly. Let us start with the paperwork, then I will walk you through the key features and answer any questions before you drive away.',
    escalationTrigger:
      'Escalate to manager immediately if there are any outstanding paperwork issues, concerns about vehicle condition, or if the customer expresses dissatisfaction at handover.',
    crmNote:
      'Vehicle handover completed. Paperwork signed and customer copies provided. Feature demonstration conducted. Customer departed. Outstanding items, if any: [note].',
    requiresManagerWarning: false,
  },

  customer_wants_manager: {
    situationRead:
      'The customer is requesting to speak with a manager. This is not a personal rejection — it is their right and it is normal. Handle it immediately and with full grace. Brief the manager properly before the introduction.',
    immediateResponse:
      'Do not try to talk them out of it or handle it alone. Acknowledge the request immediately, commit to getting the manager, and brief the manager clearly before making the introduction so they can take over without the customer having to repeat themselves.',
    questionsToAsk: [
      'Do you know what specifically prompted the request?',
      'Is there a complaint, commercial issue or concern driving it?',
      'Is the manager aware and available right now?',
      'Is there anything small you can clarify or resolve before the handover that would help the manager?',
    ],
    whatNotToSay: [
      '"I can handle this myself — there is no need for a manager."',
      '"The manager is very busy right now."',
      '"What is it that I have done wrong?"',
      '"Can you not just tell me the problem first?"',
      '"The manager will just tell you the same thing I did."',
    ],
    suggestedWording:
      'Of course — let me get the manager for you right now. I just want to give them a quick brief on where we are so they can pick up properly without you having to repeat everything. Please give me one moment.',
    escalationTrigger:
      'Escalate immediately. Brief the manager on the situation — vehicle of interest, what has been discussed, and the reason for the escalation request if known — before making the introduction.',
    crmNote:
      'Customer requested manager involvement. Reason: [if known]. Manager notified and briefed. Introduction made. Situation handed over for resolution.',
    requiresManagerWarning: true,
    isUrgent: true,
  },

  angry_customer: {
    situationRead:
      'A customer is displaying anger in the showroom or on a call. This is a safety, dignity and service recovery matter that must be handled with calm professionalism and immediate manager escalation — never with argument or confrontation.',
    immediateResponse:
      'Lower your voice. Do not match their energy. Create physical and emotional space. Listen without interrupting. Acknowledge their frustration without agreeing to specific claims. Get your manager immediately.',
    questionsToAsk: [
      'Is there a specific complaint or incident clearly driving the anger?',
      'Is the manager aware and available right now?',
      'Are other customers or staff nearby who may be affected by this situation?',
      'Is this a safety concern that requires additional support or security?',
    ],
    whatNotToSay: [
      '"Calm down."',
      '"You are overreacting."',
      '"That is not how it happened."',
      '"I cannot help you if you behave like this."',
      '"You need to leave the showroom."',
      '"That was not my fault."',
    ],
    suggestedWording:
      'I can see that you are very frustrated right now and I genuinely want to make sure this is handled properly. I am going to get the manager involved immediately so the right person can address this with you directly. Please come with me — I want to make sure you get a proper response.',
    escalationTrigger:
      'Escalate immediately to manager or senior staff on the floor. Do not attempt to resolve complaints, disputes, pricing matters or commercial claims while a customer is in an agitated state.',
    crmNote:
      'Customer presented in agitated state at the dealership. Manager notified and involved immediately. Nature of concern: [brief description without personal data]. Outcome: [result]. No commitments made.',
    requiresManagerWarning: true,
    isUrgent: true,
  },

  unsure_what_to_say: {
    situationRead:
      'You are in a customer situation and you are not certain how to respond. This is the right instinct — pausing before speaking is always better than an incorrect or reckless answer. Recognising this is a sign of professionalism.',
    immediateResponse:
      'Buy time professionally. Acknowledge the customer. Let them know you want to give them a proper, accurate answer rather than a quick and incorrect one. Do not guess. Do not bluff.',
    questionsToAsk: [
      'What exactly has been said or asked in the conversation so far?',
      'Is this a commercial, technical, legal, or relational matter?',
      'Is the manager or a subject matter expert available to assist right now?',
      'What do you actually know for certain — and what are you guessing at?',
    ],
    whatNotToSay: [
      '"I do not know."',
      '"Let me Google that quickly."',
      '"I think... maybe... I am not entirely sure."',
      '"Another sales executive would know — let me call them over."',
      '"I will guess and confirm it later."',
    ],
    suggestedWording:
      'That is a great question and I want to make sure I give you the right answer rather than a guess. Let me take a moment to get you accurate information — I would rather be correct than quick. Give me just one moment.',
    escalationTrigger:
      'If the question relates to pricing, finance, warranty, legal matters, complaints or dealership policy — escalate to your manager before answering. When in genuine doubt, escalate. Always.',
    crmNote:
      'Customer raised query requiring clarification or specialist input. Time requested to obtain accurate response. Follow-up action: [note what needs to be confirmed and by whom].',
    requiresManagerWarning: false,
  },

  other: {
    situationRead:
      'You are navigating a dealership situation that may not fit neatly into a standard category. The same core principles always apply: listen carefully, ask before you answer, fact-find before committing, and escalate wherever there is any uncertainty.',
    immediateResponse:
      'Acknowledge the situation. Ask clarifying questions before responding. Do not guess or improvise on commercial, policy or legal matters. Involve your manager where there is any doubt.',
    questionsToAsk: [
      'What exactly is the customer asking for, expressing or expecting?',
      'Is this a complaint, a question, a negotiation or a service request?',
      'Does this involve commercial, legal, finance or warranty elements?',
      'Is your manager aware of what is happening?',
    ],
    whatNotToSay: [
      '"I will handle it myself — do not worry."',
      '"That is not how we do things."',
      '"Let me figure it out as I go."',
      '"I know how to deal with this."',
      '"It is probably fine."',
    ],
    suggestedWording:
      'I want to make sure I give you the right response to this. Let me ask a couple of questions so I fully understand the situation before I answer. I want to be accurate rather than quick.',
    escalationTrigger:
      'Escalate to manager if the situation involves commercial commitments, complaints, legal risk, finance, warranty, or anything you are not fully certain about.',
    crmNote:
      'Customer situation handled. Nature of enquiry: [brief description without personal data]. Outcome: [result]. Follow-up action required: [if applicable].',
    requiresManagerWarning: false,
  },
}

function getRoleNote(role: UserRole): string {
  switch (role) {
    case 'beginner_sales_executive':
      return 'Remember: your job right now is to listen, ask good questions, and escalate when unsure — not to resolve everything alone. Involving your manager is a strength, not a weakness.'
    case 'experienced_sales_executive':
      return 'The instinct to handle it yourself is natural. But on commercial and policy matters, manager approval protects you as much as it protects the dealership.'
    case 'sales_manager':
      return 'Your presence and controlled response sets the standard for your entire team. How you handle this becomes the example they follow next time.'
    default:
      return ''
  }
}

function adjustWording(
  wording: string,
  role: UserRole,
  category: SituationCategory
): string {
  if (role === 'sales_manager') {
    if (
      category === 'angry_customer' ||
      category === 'complaint' ||
      category === 'customer_wants_manager'
    ) {
      return `As the manager now taking over this situation: ${wording}`
    }
    if (category === 'follow_up' || category === 'prospecting') {
      return `When coaching your team on this situation, the correct wording is: ${wording}`
    }
  }
  return wording
}

export function generateCoachResponse(
  role: UserRole,
  category: SituationCategory,
  scenario: string
): CoachResponse {
  const template = categoryData[category]
  const roleNote = getRoleNote(role)

  const situationRead = roleNote
    ? `${template.situationRead}\n\n${roleNote}`
    : template.situationRead

  const suggestedWording = adjustWording(template.suggestedWording, role, category)

  const managerApprovalWarning = template.requiresManagerWarning
    ? template.isUrgent
      ? URGENT_MANAGER_WARNING
      : STANDARD_MANAGER_WARNING
    : ''

  return {
    situationRead,
    immediateResponse: template.immediateResponse,
    questionsToAsk: template.questionsToAsk,
    whatNotToSay: template.whatNotToSay,
    suggestedWording,
    escalationTrigger: template.escalationTrigger,
    crmNote: template.crmNote,
    managerApprovalWarning,
  }
}
