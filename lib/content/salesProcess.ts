/**
 * Grimsby Sales Coach — the Grimsby sales process.
 *
 * Shannon Loder's Grimsby process, with the best parts of the D. M. Keith
 * group CPR process (Consult, Personalise, Recommend) built in. Where the two
 * differ, the Grimsby rule wins:
 *  - The salesperson agrees the car price and the part-exchange with the
 *    sales manager. The Transaction Manager presents all finance figures and
 *    products. No "4-square" of monthly payments from the salesperson, and no
 *    negotiating on a monthly figure.
 *  - The customer gets the current ITC Compliance status disclosure (the old
 *    "FSA IDD" wording is out of date).
 *  - No claims we cannot prove about how part-exchanges are valued.
 */

import { CAD_CALL_HOURS, LEAD_ACKNOWLEDGE_MINUTES, DAYTIME_LEAD_MINUTES, OVERNIGHT_LEAD_DEADLINE } from './settings'

export interface ProcessStage {
  id: string
  title: string
  /** One line: what this stage is for. */
  purpose: string
  steps: string[]
  /** Lines to say, word for word if it helps. */
  say?: string[]
  /** The manager touch point in this stage, if any. */
  manager?: string
  never?: string[]
  /** Shown when a stage is waiting for Shannon's material. */
  pending?: string
}

export const SALES_PROCESS_NAME = 'The Grimsby sales process (Consult, Personalise, Recommend)'

export const SALES_PROCESS: ProcessStage[] = [
  {
    id: 'online-enquiry',
    title: '1. Online enquiry',
    purpose: 'Answer fast, log it properly and turn it into an appointment.',
    steps: [
      `Acknowledge every online enquiry within ${LEAD_ACKNOWLEDGE_MINUTES} minutes, by the customer's preferred method (phone, email or text).`,
      'Send every online lead a personalised RE-ACT video straight away, using the template.',
      `Phone the customer within ${DAYTIME_LEAD_MINUTES} minutes during the day. Overnight leads are called ${OVERNIGHT_LEAD_DEADLINE}.`,
      'Log the enquiry in DealerWeb: the car (make, model, stock number), where the enquiry came from, the date and time, and what the customer asked. Take the postcode and tick GDPR before saving.',
      'Qualify with open questions: what they are looking at and why, whether they have a part-exchange, how they paid for their current car, and when they could come in for a test drive.',
      'Every email should show the customer something useful (a link to the car, the walkaround video) and end with a question they can easily say yes to.',
      'The goal of every contact is a booked appointment with two times offered.',
    ],
    say: [
      'Hi [customer\'s name], thank you for your enquiry about the [car]. I\'d be delighted to help. Would you prefer a quick call, or some information by email?',
      'We have a real need for good part-exchanges at the moment. Would I be right in thinking that what you get for your car will make a big difference to what you buy and who you buy from?',
      'Are you making payments on your current car at the moment? When is the next one due? Is it a PCP or a more traditional hire purchase plan?',
    ],
    never: [
      'Ask an online customer whether they are buying today.',
      'Quote a price, payment or rate to win the appointment.',
    ],
  },
  {
    id: 'meet-greet',
    title: '2. Meet, greet and find out what they need',
    purpose: 'Build trust in the first minutes, then learn enough to recommend the right car.',
    steps: [
      'Greet every customer within one minute of them arriving, on the forecourt or at the door. Smile, introduce yourself by name and shake hands if they offer.',
      'Ask their name and use it. Find out whether they have an appointment and who they are seeing.',
      'Do not ask "Can I help you?" (the answer is always "just looking"). Ask an open question instead.',
      'Offer a drink and a seat before you start asking about the car.',
      'Check whether this is a first visit and how they found us (website, Auto Trader, recommendation, passing). Log it in DealerWeb.',
      'Find out who else is involved in the decision. If they are not here, find out when they can come, and book it.',
      'Ask about their current car: what they have, how long they have had it, what they like and what they would change, and how many miles they do a year.',
      'Ask about their life and use: who drives it, family, work, commuting, towing, parking, hobbies, and how long they plan to keep the next car.',
      'Ask what matters most to them, and get them to rank it: for example space, running costs, safety, technology, electric range, reliability.',
      'Ask what they have already looked at, including other dealers, and what they liked.',
      'Ask how they normally pay for a car (cash, hire purchase, PCP, Motability or a company scheme) and what monthly budget they are comfortable with. Record it for the Transaction Manager. Do not work out or quote finance yourself.',
      'Ask when they want to be driving the new car, and why then.',
      'Summarise back what you have heard ("So what matters most is...") and get a yes. This is the brief you will present against.',
      'Tell them early that they will meet the team: your sales manager and a Transaction Manager. Every customer does.',
    ],
    say: [
      'Good morning, welcome to D. M. Keith [brand]. I\'m [your name]. Have you been in to see us before?',
      'What\'s brought you in to see us today?',
      'Tell me about the car you\'ve got now. What do you love about it, and what would you change?',
      'If you could have the perfect car for the next few years, what would it have to do for you?',
      'Who else will be driving it, or helping you decide?',
      'So, just so I\'ve got this right: the most important things for you are [one], [two] and [three]. Is that right?',
    ],
    never: [
      'Pre-judge a customer by their age, appearance or the car they arrived in.',
      'Talk price, discount or monthly payments before you know what they need.',
      'Leave a customer waiting alone in the showroom. If you are busy, greet them and get a colleague.',
    ],
  },
  {
    id: 'part-exchange',
    title: '3. Part-exchange appraisal — always with your customer',
    purpose: 'Appraise the car properly and learn about the customer while you do it.',
    steps: [
      'Ask: "Would you like a price on your current car?" Then take the customer out to it.',
      'Appraise it on eVA with at least 14 photos, the spare wheel well included.',
      'Ask what faults they know about, what service history they can show, and how many keys there are.',
      'Walk round the car with them: look in the boot and under the bonnet. Look for clues about their lifestyle, work, family and hobbies.',
      'Ask whether the car has paint protection, cosmetic repair or alloy wheel cover. This sets up the products the Transaction Manager will present later.',
      'Ask the customer to rate their car out of 10. It helps when the valuation is discussed later.',
      'If they have time, go for a drive in it. Let them drive and show it off to you. Ask questions while they drive.',
      'Tell them where to park it.',
      'Tell them: "Our used car team will now value it properly against today\'s market."',
    ],
    manager: 'Management contact 1: brief your sales manager on everything you have learned. The sales manager goes out and welcomes the customer personally, and inspects and values the car in Velocity. You never give a figure.',
    never: [
      'Give or hint at a part-exchange figure.',
      'Promise how the car will be valued or what it is worth.',
    ],
  },
  {
    id: 'present-demo',
    title: '4. Present the car and test drive',
    purpose: 'Show the car against what the customer told you, then let them feel it.',
    steps: [
      'Take them to your desk and offer a drink.',
      'Put their details into DealerWeb.',
      'Give them the ITC Compliance status disclosure.',
      'Present the car with a five-point walkaround, selling the benefits that match what they told you: "From what you told me, I recommend these features, because they give you these benefits."',
      'Choose three to five exterior features you know will appeal. At the end, summarise and ask: "Does the outside of the car meet or exceed your expectations?" Handle any doubts professionally.',
      'Do the same for the interior. Present only the features that matter to them. Do not feature-dump.',
      'Take them for a test drive, assumptively: "Let\'s take it out."',
      'Before you go, tell reception and your manager you are out, and take your phone.',
      'Bring the car close to the showroom door. Drive first to the changeover point, then let the customer drive the set route of at least 20 minutes.',
      'Do not chat while they drive. If it is a couple, offer both of them a drive, and you sit in the back.',
      'Direct them where to park. Get out of the car, do not sit chatting, and go straight to the trial close.',
    ],
    manager: 'Management contact 2: a quick strategy word with your sales manager, who comes out and introduces themselves to the customer.',
  },
  {
    id: 'trial-close-offer',
    title: '5. Trial close and offer',
    purpose: 'Confirm the car is right, agree the deal, and hand to the Transaction Manager.',
    steps: [
      'Trial close beside the car, every time without exception: confirm the test drive met or exceeded expectations, recap what they loved, then ask whether they would like to go ahead today if the figures are right.',
      'Back at your desk, offer a drink.',
      'Set up the negotiation: "Would you do me a favour? Once I\'ve shown you the figures, if there\'s anything stopping you going ahead, will you promise to tell me what it is?"',
      'Agree the price of the car and the part-exchange with your sales manager. Build the deal fully stacked: never remove a product.',
      'Ask for the business with a soft assumptive or choice question: "Shall I set it up for you?" "Would you like delivery this week or next?"',
      'If they hesitate, remind them they promised to tell you what is stopping them, and find the real objection. It is usually the price or the delivery date.',
      'Answer the real objection with a genuine solution, and build value in the car and in how we look after them.',
      'Commit them before you leave your desk: "So if I can get £[price] for your car, we can do business today?" Get a clear yes.',
      'If your sales manager says no, tell the customer it cannot be done at that figure and stop talking. Let them come back with what could work, then re-commit them before you go back.',
      'If the customer still does not accept, the sales manager takes over the negotiation directly. No three or four trips to the manager\'s office.',
      'Take the deposit, agree the handover date and get the order signed. The car is only secured when the deposit and order are in Pinnacle and Velocity shows it as under offer or sold.',
      'Introduce the customer to the Transaction Manager, who presents the finance options, the monthly figures and the products.',
    ],
    manager: 'Management contact 3: nobody walks. Every customer sees a manager and a Transaction Manager before they leave, sale or no sale.',
    never: [
      'Present monthly payments, a "4-square" of finance figures or a rate. That is the Transaction Manager\'s job.',
      'Negotiate on the monthly payment. Agree the price of the car and the part-exchange.',
      'Use false urgency, or pressure a customer who has said no.',
      'Agree a lost sale. Only the sales manager can.',
    ],
  },
  {
    id: 'no-sale',
    title: '6. No sale on the day',
    purpose: 'Stand out from every other salesperson they will see.',
    steps: [
      'Send a handwritten "Be Back" card the same day. Keep a supply of cards ready with the body written; you only fill in the name.',
      'Handwrite the envelope too. It is the first post they will open.',
      'If you genuinely cannot, send a text through Pinewood, but the handwritten card works best.',
      'Note the reason in DealerWeb and book the next call for the next working day.',
    ],
    say: [
      'Dear [first name], thank you for taking the time to visit our D. M. Keith [brand] showroom. It was a real pleasure meeting you and understanding more about what you\'re looking for in your next car. If there\'s anything more I can do to help with your decision, please get in touch. I look forward to welcoming you to the D. M. Keith family soon. Kind regards, [your name]',
    ],
  },
  {
    id: 'handover',
    title: '7. Handover and after',
    purpose: 'Deliver on time, make it memorable and keep the customer for life.',
    steps: [
      'Used cars are handed over within 48 hours of the order wherever possible (the 48-hour bonus is measured in DealerWeb).',
      'Confirm the handover time with the customer the day before, and tell them what to bring (driving licence, the part-exchange V5C, keys and service book).',
      'The day before, check the car yourself: valeted inside and out, fuel or charge as promised, plates and accessories fitted, any promised work done, and no damage. Never hand over a car you have not checked.',
      'Make sure the Transaction Manager has completed the paperwork and APEX before the customer arrives.',
      'Give the customer your full attention for the handover. Allow at least 30 to 45 minutes and do it somewhere clean and quiet.',
      'Walk them round the car again, then sit in it with them: set up the seat, mirrors, phone pairing and the manufacturer app, and show them the features they told you matter. For electric cars, show charging, the charging cable and the range settings.',
      'Go through the service plan, warranty, roadside assistance and how to book a service. Introduce them to a member of the service team if you can.',
      'Explain that they may receive a short survey from the manufacturer, and ask them to call you first if anything is not right. Never ask for a particular score.',
      'Ask for a referral: "Do you know anyone else who is thinking of changing their car?"',
      'Set the car as Delivered in DealerWeb.',
      `Make the contact-after-delivery call within ${CAD_CALL_HOURS} hours and tag it in Wildix. No call, no commission on that deal.`,
      'Put the customer into your K.I.T calls.',
    ],
    never: [
      'Hand over a car that is dirty, low on fuel or charge, or missing anything promised.',
      'Rush the handover because the next customer is waiting.',
      'Ask for a particular survey score, or offer anything in return for one.',
    ],
  },
]
