/**
 * Grimsby Sales Coach — call scripts.
 *
 * Single source of truth for the call scripts shown on /scripts and fed to
 * the coach. Written in plain British English so a salesperson can read the
 * lines out loud. Words in [square brackets] are filled in on the call;
 * customer details are never typed into the coach.
 *
 * Sources: Shannon Loder's K.I.T guide (16 and 18 December 2026, from the
 * group Keep in Touch Call Policy), the 2027 sales executive bonus plan,
 * the Grimsby lead rules, the Honda Christmas flash sale outreach, ITC
 * Compliance / FCA rules and UK GDPR / PECR.
 */

import { CAD_CALL_HOURS, KIT_CALLS_PER_DAY, MOTABILITY_RENEWAL_DAYS } from './settings'

export interface ScriptStage {
  title: string
  /** Lines to say, in order. */
  say: string[]
  /** Short coaching notes for this stage. */
  notes?: string[]
}

export interface ScriptResponse {
  /** What the customer says. */
  ifTheySay: string
  /** What to say back. */
  youSay: string
  /** What to do next. */
  then?: string
}

export interface CallScript {
  id: string
  title: string
  /** One line: when to use this script. */
  when: string
  /** What a good call ends with. */
  goal: string
  /** Why it matters to the salesperson. */
  why: string
  before: string[]
  stages: ScriptStage[]
  /** Things the customer says that mean there may be a sale. */
  listenFor: { signal: string; bridge: string }[]
  responses: ScriptResponse[]
  noAnswer: string[]
  log: string[]
  never: string[]
}

export const CALL_SCRIPTS: CallScript[] = [
  {
    id: 'kit',
    title: 'Keep-in-touch (K.I.T) call',
    when: `Every working day: ${KIT_CALLS_PER_DAY} calls, red overdue names in the Pinewood Contact Diary first.`,
    goal: 'Details checked, any service or MOT booked, and any sign of a change turned into an appointment.',
    why: 'Existing customers are the easiest sale on the site: in the Grimsby figures they convert at 48%, against 6% for online leads. A K.I.T call that is not tagged in Wildix does not count.',
    before: [
      'Open the Pinewood Contact Diary and start with the red overdue names.',
      'Read the record before you dial: the car, its age and mileage, service history, when the MOT and service are due, any finance end date, and the last note.',
      'Have Wildix ready so you can tag the call while you are on it.',
    ],
    stages: [
      {
        title: 'Open',
        say: [
          'Hello, is that [customer\'s name]?',
          'It\'s [your name] from D. M. Keith [brand] in Grimsby. Have you got two minutes?',
          'It\'s just our keep-in-touch call. We ring all our customers to make sure the car is right and that we\'ve got your details correct.',
        ],
      },
      {
        title: 'Check the details',
        say: [
          'Can I check we still have the right mobile number and email for you?',
          'And are you still at the same address in [town]?',
        ],
        notes: [
          'Ask them to confirm their details. Do not read their full address, phone number or email out to them until you are sure you are speaking to the customer.',
          'Update anything that has changed while you are on the call.',
        ],
      },
      {
        title: 'Check the car',
        say: [
          'How is the [model] treating you?',
          'Is there anything at all you\'re not happy with?',
        ],
        notes: [
          'If they raise a fault or a complaint, listen, do not argue, and do not promise a repair or a cost. Log it the same day with an owner and tell your sales manager.',
        ],
      },
      {
        title: 'Book the service or MOT',
        say: [
          'I can see your [service / MOT] is due in [month]. Shall I book that in for you now while I\'ve got you?',
          'We\'ve got [day] or [day]. Which is better for you?',
        ],
      },
      {
        title: 'Ask the question that finds the sale',
        say: [
          'Is the [model] still right for you, or has anything changed: work, family, how far you drive?',
          'And is there anyone in your family or at work thinking of changing their car this year? If there is, would you pass my number on to them?',
        ],
        notes: [
          'Never take a friend\'s or relative\'s details without their permission. Ask the customer to pass your number on instead.',
        ],
      },
    ],
    listenFor: [
      { signal: 'Mileage is much higher than they planned.', bridge: 'It sounds like you\'re doing more miles than the car was set up for. It might be worth looking at your options before it costs you. Could you pop in [day] or [day]?' },
      { signal: 'Family, job or commute has changed.', bridge: 'That\'s a big change. Is the [model] still the right size for you? Let\'s have a look together, no obligation. I can do [day] or [day].' },
      { signal: 'The car is three years old or more, or the warranty is ending.', bridge: 'Your warranty finishes in [month]. A lot of our customers look at their options before then. Would it help to see what your car is worth against something newer?' },
      { signal: 'Their finance agreement ends within the next year.', bridge: 'Your agreement finishes in [month]. Use the renewal call script and book them in with the Transaction Manager.' },
      { signal: 'They mention looking at other cars or other dealers.', bridge: 'What have you been looking at? Before you decide anything, let me show you what we can do. Could you come in [day] or [day]?' },
    ],
    responses: [
      { ifTheySay: 'I\'m busy right now.', youSay: 'No problem at all. When\'s a better time, later today or tomorrow?', then: 'Book the callback in the diary for the exact time they give you.' },
      { ifTheySay: 'Why are you ringing me?', youSay: 'It\'s our keep-in-touch call. We ring every customer to check the car is right and your details are up to date. It only takes two minutes.' },
      { ifTheySay: 'Please don\'t ring me again.', youSay: 'Of course. I\'ll make sure that\'s recorded today. Sorry to have bothered you.', then: 'Email privacy@dmkeith.com with a screenshot of the record the same day. No more calls, texts or emails.' },
      { ifTheySay: 'I\'ve had a problem with the car.', youSay: 'I\'m sorry to hear that. Tell me what\'s been happening so I can get the right person to look at it.', then: 'Do not admit fault or promise a repair. Log it as a complaint the same day with an owner and tell your sales manager.' },
      { ifTheySay: 'I\'m thinking of changing it.', youSay: 'That\'s good timing. Let\'s get you in so we can show you your options properly. I\'ve got [day] at [time] or [day] at [time].', then: 'Open an enquiry in DealerWeb with GDPR ticked, book the appointment and confirm it the day before.' },
    ],
    noAnswer: [
      'Leave one short voicemail: "Hi [customer\'s name], it\'s [your name] from D. M. Keith [brand] Grimsby with a quick courtesy call about your [model]. I\'ll try you again later, or you can reach me on [your number]."',
      'Try again later the same day, then the next working day.',
      'Still log the attempt on the record and tag it in Wildix.',
    ],
    log: [
      'Tag the call "K.I.T Call" in Wildix the same day. Untagged calls do not count.',
      'Log it on the customer record at the time of the call: Reason "Record update", Method "Telephone".',
      'Note at least "KIT call, record checked okay", plus anything you booked or found.',
      'Update any details that changed. Records not updated within 48 hours are not accepted.',
    ],
    never: [
      'Read a customer\'s full details out before you know you are speaking to them.',
      'Promise a repair, a cost, a goodwill gesture or a part-exchange value.',
      'Quote a finance figure, settlement or monthly payment.',
      'Discuss the customer\'s car or account with anyone else without their permission.',
    ],
  },
  {
    id: 'renewal',
    title: 'Finance renewal call',
    when: `Customers whose finance agreement ends soon, from the Transaction Manager's daily renewal list (pulled at 09:15). Motability customers from ${MOTABILITY_RENEWAL_DAYS} days out.`,
    goal: 'An appointment with the Transaction Manager, with everyone who decides, before the agreement ends.',
    why: 'Renewals are the warmest sale there is and they drive the brand scorecards: Skoda needs new finance renewals at 63% and used at 36%, and Grimsby is well below that.',
    before: [
      'Check the agreement end date, the car, its mileage and its condition notes.',
      'Do not work out or quote an equity, settlement or payment figure. That comes from the lender, through the Transaction Manager.',
      'Look at what is in stock that would suit them, so you have a reason for them to come in.',
      'Know two appointment times when the Transaction Manager is free.',
    ],
    stages: [
      {
        title: 'Open',
        say: [
          'Hello, is that [customer\'s name]? It\'s [your name] from D. M. Keith [brand] in Grimsby.',
          'I\'m ringing because your finance agreement on the [model] finishes in [month], and I want to make sure you know all your options well before then, so there are no surprises.',
        ],
      },
      {
        title: 'Explain the choices (information, not advice)',
        say: [
          'When an agreement like yours ends, there are usually three choices: hand the car back, pay the final payment and keep it, or use any value in the car towards a new one.',
          'Our Transaction Manager, [name], can show you exactly where you stand with your own figures.',
        ],
        notes: [
          'Describe the choices. Do not tell the customer which one is best for them, and do not give any figures.',
        ],
      },
      {
        title: 'Find out what has changed',
        say: [
          'How has the [model] been for you?',
          'Has your mileage been what you expected?',
          'Is anything different now: family, work, how far you drive?',
        ],
        notes: [
          'If the customer mentions money worries, illness, a bereavement or anything else that makes them vulnerable, slow down, be kind, note it and tell the Transaction Manager. Consumer Duty applies.',
        ],
      },
      {
        title: 'Book the appointment',
        say: [
          'The best thing is to sit down with [name] for about half an hour. You\'ll see your figures and your options in black and white, with no obligation.',
          'I\'ve got [day] at [time] or [day] at [time]. Which suits you better?',
          'Will anyone else be involved in the decision? It\'s best if they can come too.',
          'If you can bring your driving licence and the car, we can look at everything in one visit.',
        ],
      },
    ],
    listenFor: [
      { signal: 'They are over their mileage allowance.', bridge: 'Going over the mileage can cost you at the end. Let [name] show you your options before then. Could you come in [day] or [day]?' },
      { signal: 'They like the car but want something newer.', bridge: 'We\'ve got [model] in at the moment that might suit you. Come and see it when you see [name].' },
      { signal: 'They need a bigger or smaller car now.', bridge: 'Let\'s find the right car first, then [name] will show you how the numbers work.' },
    ],
    responses: [
      { ifTheySay: 'Just tell me what I owe, or what my payment would be.', youSay: 'I\'d rather not guess. Your figures come from the finance company and [name] will have them exactly. That\'s why I\'d like to book you in.' },
      { ifTheySay: 'I\'m going to keep the car and pay the final payment.', youSay: 'That\'s absolutely one of your options. Would it still be worth seeing the others, so you can compare? There\'s no obligation.' },
      { ifTheySay: 'I owe more than the car is worth.', youSay: 'That does happen, and there may still be options. [name] can look at it properly for you.', then: 'Book them with the Transaction Manager. Never lose-sale a negative equity customer on the phone.' },
      { ifTheySay: 'I\'ll just hand it back.', youSay: 'That\'s fine. Can I make sure you know how the hand-back works, and would it help to see what else is available before you decide?', then: 'Note the decision and ask permission to keep in touch.' },
      { ifTheySay: 'I\'m going to another dealer.', youSay: 'Thanks for telling me. What made you decide that? Before you commit, would it be worth comparing with what we can do?', then: 'Record the reason. Only the sales manager can agree a lost sale.' },
      { ifTheySay: 'I can\'t afford anything at the moment.', youSay: 'Thank you for telling me. There\'s no pressure at all. Would it help if [name] went through your options with you?', then: 'Treat this as a possible sign of vulnerability. Note it and tell the Transaction Manager. Do not push.' },
    ],
    noAnswer: [
      'Leave one short voicemail asking them to call you back about their [model]. Do not mention finance, amounts or dates on the voicemail.',
      'Try again later the same day, then the next working day.',
      'Log every attempt and tag it in Wildix.',
    ],
    log: [
      'Tag the call both "K.I.T Call" and "Renewal" in Wildix. Only the K.I.T tag is counted on the group report.',
      'Note the outcome on the customer record: the appointment date and time, or the reason and the date of the next call.',
      'If they are thinking of changing, open an enquiry in DealerWeb with GDPR ticked and tell the Transaction Manager.',
    ],
    never: [
      'Quote a settlement, equity figure, rate, deposit or monthly payment.',
      'Tell the customer which option is best for them financially.',
      'Create false urgency ("you must decide today").',
      'Put any money figure in a text or email without the full FCA wording.',
    ],
  },
  {
    id: 'prospecting',
    title: 'Prospecting call (old enquiries, lost sales and service customers)',
    when: 'Re-contacting previous enquiries, customers who did not buy, and service customers. Use it on a quiet afternoon and when a car or an offer matches someone you spoke to before.',
    goal: 'A booked appointment with everyone who decides, or a clear reason and a date to call again.',
    why: 'In the Grimsby figures, service customers convert at 44% and existing customers at 48%, far above online leads. Most of the leads we lose are lost because we stop calling, not because the customer bought elsewhere.',
    before: [
      'Read the previous enquiry notes: what they wanted, what happened, why they did not buy.',
      'Have one real reason to call: a car that matches, a new model, or a genuine offer this month.',
      'Check the customer has not asked us to stop contacting them, and that marketing calls are allowed: if they have not agreed to calls from us, screen the number against TPS (and CTPS for business numbers) first.',
      'Know two appointment times.',
    ],
    stages: [
      {
        title: 'Open with the reason',
        say: [
          'Hello, is that [customer\'s name]? It\'s [your name] from D. M. Keith [brand] in Grimsby.',
          'You were looking at a [model] with us back in [month]. I\'m ringing because [a car has just come in that matches what you wanted / the new model has arrived / there\'s an offer on this month].',
          'Is it still something you\'re thinking about?',
        ],
      },
      {
        title: 'Find out what happened',
        say: [
          'What have you done since we last spoke?',
          'What would make the right car for you now?',
        ],
      },
      {
        title: 'Book the appointment',
        say: [
          'The best way is to come and see it. I can do [day] at [time] or [day] at [time]. Which is better for you?',
          'Will anyone else be part of the decision? It\'s worth bringing them along.',
          'If you\'d like to secure this particular car for your test drive, we can hold it with a £99 deposit, which is fully refundable.',
        ],
        notes: [
          'Offer the £99 refundable deposit as information, never as pressure.',
        ],
      },
    ],
    listenFor: [
      { signal: 'Their circumstances have changed since the enquiry.', bridge: 'So what you need now is a bit different. Let me find the right car for that before you come in.' },
      { signal: 'They are still driving the same car.', bridge: 'So you\'re still in the [model]. Let\'s see what it\'s worth now. Bring it with you on [day].' },
      { signal: 'A service customer is waiting in the showroom.', bridge: 'While your car\'s in, can I show you what it\'s worth against something newer? It only takes ten minutes, with no obligation.' },
    ],
    responses: [
      { ifTheySay: 'I\'ve bought something else.', youSay: 'Congratulations. Can I ask what made you choose it? It helps us get better.', then: 'Record the reason. Ask if you can keep in touch. The sales manager decides whether it becomes a lost sale.' },
      { ifTheySay: 'Not yet, maybe in March.', youSay: 'That\'s fine. What\'s happening in March? If we look now, you\'ll know your options in good time. Could you come in [day] or [day]?', then: 'If they will not book, set the next call for a set date, never a vague one.' },
      { ifTheySay: 'Just give me your best price.', youSay: 'The price depends on the car, your part-exchange and how you want to pay, so I\'d rather give you a real figure than a guess. Let\'s sit down and do it properly.', then: 'Never quote a price to win the visit.' },
      { ifTheySay: 'Grimsby is too far for me.', youSay: 'I understand. A lot of our customers come in from further out, and we\'ll have everything ready so it\'s one visit. I can do [day] or [day].', then: 'Offer a walkaround video of the car first if that helps.' },
      { ifTheySay: 'Please stop contacting me.', youSay: 'Of course. I\'ll make sure that\'s recorded today. Thank you for your time.', then: 'Email privacy@dmkeith.com with a screenshot the same day. No further contact.' },
    ],
    noAnswer: [
      'Leave one short voicemail with your name, D. M. Keith [brand] Grimsby and your number.',
      'No answer and no voicemail: try again at 4pm, then 6pm, then the next working day.',
      'Follow up with a text: "Hi [customer\'s name], it\'s [your name] at D. M. Keith [brand] Grimsby. I tried to call about the [model]. When\'s a good time to ring you back? If you\'d rather we didn\'t contact you, just let me know."',
    ],
    log: [
      'Note the call in DealerWeb: what was said, and the appointment date and time, or the reason and the date of the next call.',
      'GDPR must be ticked on every DealerWeb enquiry.',
      'Book the next call for the next working day unless an appointment is made.',
    ],
    never: [
      'Ring someone who has asked not to be contacted.',
      'Quote a price, payment or rate to win the visit.',
      'Put "0% APR", a payment or a deposit figure in a text or email without the full FCA wording.',
      'Use false urgency. Only say an offer ends on a date if it really does.',
    ],
  },
  {
    id: 'cad',
    title: 'Contact-after-delivery (CAD) call',
    when: `Within ${CAD_CALL_HOURS} hours of every handover.`,
    goal: 'A happy customer, any problem caught early, and the call tagged in Wildix.',
    why: `No CAD call within ${CAD_CALL_HOURS} hours, tagged in Wildix, means no commission on that deal. It is also where customer satisfaction scores are won or lost.`,
    before: [
      'Make sure the car is set as Delivered in DealerWeb.',
      'Have the handover details to hand: the car, the products bought, and anything still to do.',
    ],
    stages: [
      {
        title: 'Open',
        say: [
          'Hello, is that [customer\'s name]? It\'s [your name] from D. M. Keith [brand] Grimsby.',
          'I just wanted to check you got home safely and that you\'re happy with your new [model].',
        ],
      },
      {
        title: 'Check everything',
        say: [
          'Have you had a chance to set up the [app / connected services]?',
          'Is there anything you\'re not sure about, or anything you\'d like me to show you again?',
          'Is there anything at all we could have done better?',
        ],
      },
      {
        title: 'Set up the future',
        say: [
          'You may get a short survey from [brand] about your experience. If you\'re happy with how we\'ve looked after you, we\'d really appreciate you filling it in.',
          'And if anyone you know is thinking of changing their car, please pass my number on.',
        ],
        notes: [
          'Never ask for a particular score or offer anything in return for a survey.',
        ],
      },
    ],
    listenFor: [
      { signal: 'Anything they are unhappy about.', bridge: 'Thank you for telling me. I\'ll get that sorted and come back to you by [time].' },
    ],
    responses: [
      { ifTheySay: 'Something is wrong with the car.', youSay: 'I\'m sorry. Tell me what\'s happening and I\'ll get the right person on it today.', then: 'Log it the same day with an owner, tell your sales manager and the service team. Do not promise a repair or an outcome.' },
      { ifTheySay: 'Everything is great.', youSay: 'That\'s brilliant to hear. Thank you for choosing us.' },
    ],
    noAnswer: [
      'Leave one short voicemail and try again within the same day.',
      'Log the attempt. The call still has to be completed and tagged in time.',
    ],
    log: [
      `Tag the call in Wildix within ${CAD_CALL_HOURS} hours of handover.`,
      'Log it as "CS follow up call/email", not "phone out".',
      'Record any issue as a complaint the same day if it is one.',
    ],
    never: [
      'Ask for a particular survey score or offer anything for a good score.',
      'Promise a repair or goodwill without the sales manager.',
    ],
  },
]

export function getScript(id: string): CallScript | undefined {
  return CALL_SCRIPTS.find((s) => s.id === id)
}
