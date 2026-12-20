/**
 * Grimsby Sales Coach — D. M. Keith Grimsby knowledge pack.
 *
 * Sources: "Grimsby Sales Coach: briefing from the SL GRIM project",
 * 14 December 2026, set by Shannon Loder (Dealer Principal); D. M. Keith Used
 * Car Stock Management Policy V20 (11 December 2026); Shannon's used car
 * email of 16 December 2026; ITC Compliance complaint handling, December 2026.
 *
 * Deliberately left OUT of this pack:
 *  - Site profit and loss figures (briefing section 4). Managers only.
 *  - Individual staff results and private notes about staff.
 *  - Sales manager pay gateways, manufacturer dealer incentives and anyone's
 *    personal pay plan. The group Sales Executive bonus plan IS included.
 *
 * Shannon's rulings of 20 December 2026: contact-after-delivery call within
 * 48 hours; overnight leads called the next working morning before 10:00;
 * lost sales agreed by the sales manager only; loss deals approved by the
 * Dealer Principal or Craig Carter only.
 * Used car pricing and ageing now follow Group policy V20 (Craig Carter,
 * issued 11 December 2026, enforced from 1 January 2027).
 * Salespeople do not price cars or approve losses, so the coach only ever
 * tells them to take these to their sales manager.
 *
 * Update this file when Shannon confirms or changes a standard. Keep each
 * excerpt under about 600 words.
 */

export interface GrimsbyCorpusDocument {
  id: string
  title: string
  keywords: string[]
  excerpt: string
}

export const GRIMSBY_CORPUS: GrimsbyCorpusDocument[] = [
  {
    id: 'grimsby-standards',
    title: 'Grimsby Standards (set by the Dealer Principal)',
    keywords: [
      'standard', 'standards', 'rule', 'rules', 'policy', 'allowed', 'must',
      'video', 'deposit', '£99', 'refundable', 'transaction manager', 'stacked',
      'display', 'offers', 'postcode', 'stock search', 'nothing available',
      'leave', 'holiday', 'handover', 'hand over', 'loss', 'price', 'pricing',
    ],
    excerpt: `GRIMSBY STANDARDS — these come from the Dealer Principal and are not optional.
Used cars (the biggest money on the site):
- Every used car enquiry gets an honest walkaround video that shows any marks.
- When a test drive is booked on a specific car, offer the £99 refundable deposit to secure that car. Offer it as information, never as pressure.
- Salespeople do not set prices. Pricing belongs to the sales managers.
- No car is ever agreed at a loss by a salesperson. If a deal might be at a loss, stop and take it to your sales manager before anything is said to the customer.
Every customer and every deal:
- Every customer sees a Transaction Manager. No customer leaves the site without the Transaction Manager seeing them. Every phone or online deal that is going somewhere gets a call from the Transaction Manager.
- The salesperson always builds a fully stacked deal and never removes a product. Only the Transaction Manager takes a product off, and only after the customer has declined it to them.
- Every follow-up note ends with a booked appointment or test drive date and time, or the reason they are not booked and the date of the next call. "No answer" on its own is not a note.
- Every test drive goes into DealerWeb on the day with the signed form.
- Every live customer is contacted every working day until they buy or say no.
Showroom and forecourt:
- Same-model cars are displayed together, with colours mixed.
- Everyone knows the current offers. If you do not know an offer, ask your sales manager before the customer does.
- Take the customer's postcode on every enquiry before it is saved.
- Never tell a customer "nothing available" until you have done and logged a full stock search: our stock, group stock on Velocity, factory stock and other dealers.
- Before you go on leave, hand your live customers to a named colleague.`,
  },
  {
    id: 'grimsby-daily-routine',
    title: 'Grimsby Daily and Weekly Routine (sales team)',
    keywords: [
      'morning', 'meeting', 'routine', 'daily', 'today', 'diary', 'training',
      'start', '09:00', 'close', '17:30', 'end of day', 'call sheet', 'weekly',
      'one-to-one', 'one to one', 'wildix', 'tag', 'k.i.t', 'kit call', 'renewal',
    ],
    excerpt: `GRIMSBY DAILY ROUTINE FOR SALESPEOPLE
- Staff start at 09:00. From 09:00 to 09:30 your sales manager holds the team morning meeting and goes through yesterday's appointments booked and kept.
- Training is between 09:30 and 10:30: sales training on Wednesdays, valuation and used car training on Thursdays.
- Call new leads fast. Daytime leads are called within one hour. Overnight leads are called the next working morning, before 10:00.
- Call every customer due a reminder call today and log it today.
- Keep-in-touch and renewal calls are done every day with nothing left outstanding. Every customer is called in the week they collect their car.
- Tag keep-in-touch calls "K.I.T Call" in Wildix during the call or within 20 minutes. Renewal calls are tagged both "K.I.T Call" and "Renewal". The group report only counts the K.I.T tag, so a call tagged "Renewal" alone does not count.
- Your sales manager sits with you every day to go through your diary and ring customers together.
- At 17:30 test drive forms are counted against DealerWeb, every deal must be on the deal log, and your daily call sheet goes to the Dealer Principal showing calls made, outcomes in writing and a tick that each call was tagged.
- One-to-ones are monthly, with your own sales manager, recorded on the group system.`,
  },
  {
    id: 'grimsby-leads',
    title: 'Grimsby Lead Handling and Follow-Up Rules',
    keywords: [
      'lead', 'leads', 'overnight', 'last night', 'enquiry', 'enquiries', 'follow up', 'follow-up', 'call back',
      'callback', 'no answer', 'answer machine', 'voicemail', 'appointment', 'book',
      'booking', 'confirm', 'lost sale', 'lost', 'cold', 'not interested', 'next week',
      'byd lead', 'note', 'notes', 'crm', 'pinnacle', 'pinewood', 'reminder',
    ],
    excerpt: `GRIMSBY LEAD HANDLING
What every call is for: to book an appointment, not to quote a price. Offer the customer two times. Ask for every person who will make the decision to come in, and for any documents they need to bring. Every call ends with a booked time to come in.
Confirming appointments: confirm every appointment by call or text the day before and on the morning.
Daily contact rules:
SPEED: daytime leads are called within one hour; overnight leads are called the next working morning, before 10:00.
1. Every live customer is contacted every working day until they buy or say no.
2. The next call is always the next working day.
3. If a salesperson is off for any reason, the sales manager or Transaction Manager calls their customers that day.
4. "Call me back in a week" is not accepted. Find the real reason and book the customer in within one or two days.
5. Only the sales manager can agree a lost sale, and only when the customer has said clearly they are not buying. A deal at a loss is different: only the Dealer Principal or Craig Carter can approve it.
6. Every note ends with the appointment or test drive booked, or the reason and tomorrow's call.
7. Moving a diary date is not a follow-up.
8. No enquiry is dropped after one contact. The sales manager calls at the second and third contact.
A vague note such as "might pop in next week" is not an appointment. A no-answer is never enough on its own: the note says what was tried, when, and when the next call is.
BYD leads are actioned within 24 hours on a business day, logged in DealerWeb and moved on in the BYD lead system with the right status.
Enquiries are not graded hot, medium or cold at Grimsby.`,
  },
  {
    id: 'grimsby-deal-products',
    title: 'Grimsby Deal Desking, Transaction Manager and Products',
    keywords: [
      'finance', 'apr', 'rate', 'monthly', 'payment', 'deposit', 'products', 'product',
      'gap', 'diamondbrite', 'cosmetic', 'tyre', 'alloy', 'desk', 'desking', 'deal',
      'figures', 'quote', 'transaction manager', 'tm', 'motability', 'pcp', 'hp',
      'connected car', 'skoda id', 'd-link', 'brand connect', 'paperwork', 'idd',
    ],
    excerpt: `HOW A GRIMSBY DEAL IS DESKED
1. Build a fully stacked deal and never remove a product.
2. Tell the Transaction Manager before figures go to the customer.
3. A manager desks every deal before it is presented. Never send a quote that has not been desked.
4. Finance and products are offered and recorded on every deal.
5. The part-exchange is appraised to the 14-photo standard before it is signed off.
6. Walk the customer to the Transaction Manager and introduce them by name before they leave.
7. Phone and online deals are passed to the Transaction Manager the same day.
8. The handover, and every product sold or declined, is recorded in DealerWeb and the deal log the same day.
Products: Diamondbrite, GAP, cosmetic repair, tyre and alloy cover. Never give a product away free or discount it to close a deal: free counts as nothing on the pay plan and discounted paint protection counts as half. Any concession is the sales manager's decision.
Only Transaction Managers and sales managers submit finance proposals. A salesperson never submits finance. If the Transaction Manager is busy or off, the customer waits or the sales manager sees them.
Skoda: the Transaction Manager sets up the customer's Skoda ID and activates Connected Car at handover. Honda and BYD: Brand Connect (D-Link) is activated on every car.
Motability: Motability cars are handled separately and must be taxed as Motability. Ask your sales manager or Transaction Manager for the Motability process.
What a salesperson must never say or do about finance (FCA rules):
- Never promise finance, a rate or a monthly payment.
- Never quote "0% APR", a rate, a deposit or a monthly figure in an advert, post, text or message unless the full Representative Example and Representative APR, the credit broker statement, the lender's name and the commission disclosure are all shown with it. If the full wording does not fit, do not mention money at all.
- Use the manufacturer's approved wording. Make sure the Initial Disclosure Document is shown.
- No false urgency.
- On safety kit, say "designed to help protect", never "will protect".`,
  },
  {
    id: 'grimsby-used-px',
    title: 'Part-Exchange Appraisal (Group policy V20 and the Grimsby standard)',
    keywords: [
      'part-exchange', 'part exchange', 'px', 'trade-in', 'trade in', 'appraisal', 'appraise',
      'valuation', 'value', 'eva', 'photos', 'pictures', 'images', 'hpi', 'mot history',
      'unseen', 'distance', 'prestige', 'bmw', 'mercedes', 'audi', 'land rover', 'alfa',
      'remap', 'remapped', 'chipped', 'warning light', 'figure', 'offer', 'keys', 'v5c',
      'logbook', 'spare key', 'cherished', 'private plate', 'non-franchise', 'underwrite',
    ],
    excerpt: `PART-EXCHANGE APPRAISAL — D. M. KEITH USED CAR STOCK MANAGEMENT POLICY V20 AND THE GRIMSBY STANDARD
The salesperson's job, every part-exchange, with the car present:
1. Complete the full eVA appraisal: service history, number of keys, cambelt status, number of owners, and every mechanical and bodywork defect. Cost in removing non-franchise accessories and fixed tow bars.
2. Start it and road test it. Record any warning lights (engine, ABS, traction control, emissions or any other), faults, rattles and noises. Check the infotainment, air conditioning, door locks and bonnet release work, and that the engine, gearbox and drivetrain behave normally.
3. Take at least 14 photos (Grimsby standard; the Group minimum is 12). They must include the dashboard with the engine running showing the mileage and any warning lights, the engine bay with the bonnet up, the coolant level, the inside of the oil filler cap, and the spare wheel well with the boot open.
4. Check the MOT history and run the HPI check in Velocity. Note MOT advisories, maintenance due, tyres and brakes so they are priced into the offer.
5. Never give the customer a figure, a range or a hint. Not even "about".
Then the sales manager (or the Transaction Manager or Dealer Principal when they are away) inspects the car in person, takes the customer's keys, values it in Velocity and records RETAIL or TRADE. Only then is the customer given the figure.
Prestige cars (BMW, Mercedes-Benz, Audi, Land Rover, Alfa Romeo) go past the Dealer Principal before any price is given. Embargoed cars (any Land Rover over three years old, and low-rated non-franchise cars) need the Group Used Car Director's approval before any figure is given. Some non-franchise cars need an outside trade underwrite first; the valuer handles that, so allow time and do not promise a figure today.
Remapped ("chipped") cars cannot be retailed. If you suspect a remap, say so on the appraisal.
An unseen part-exchange gets a letter or email explaining the value may change when the car is seen. Distance customers can get a value in principle from the registration, mileage and photos, signed off by the sales manager in eVA.
Collection rules: no V5C at collection means a £250 holding fee (refunded in full if the V5C arrives within seven days, half from day 8 to 14, nothing after 14 days). A declared spare key that cannot be supplied is dealt with by the Dealer Principal. Cherished plates need the V5C sorted before the deal. No writing up a part-exchange value without a Director's written authority.`,
  },
  {
    id: 'grimsby-used-selling',
    title: 'Selling Used Cars at Grimsby (Group policy V20)',
    keywords: [
      'used', 'used car', 'advert', 'adverts', 'auto trader', 'description', 'grabber',
      'attention grabber', 'headline', 'reserve', 'reservation', 'deposit', 'secure', 'hold',
      'delivery', 'collect', 'collection', 'warranty', 'car care plan', 'mot', 'service',
      'discount', 'price', 'aged', 'days', 'video', 'walkaround', 'sold', 'transfer',
    ],
    excerpt: `SELLING USED CARS — WHAT THE SALESPERSON NEEDS TO KNOW (POLICY V20)
- Every retail used car is photographed (at least 40 photos), videoed with a narrated walkaround and online within 24 hours of arriving.
- Every used enquiry gets an honest walkaround video showing any marks.
- Salespeople do not negotiate price or condition. Pass every request to your sales manager. There are no discounts in the first 30 days in stock, and pricing decisions on older cars sit with management and the Group Used Car Director.
- A car is only secured when the deposit and the order or reservation are recorded in Pinnacle and Velocity shows Under Offer, Sold Subject to Finance or Sold. A car sold on finance stays Sold Subject to Finance until approval comes through. A reservation fee alone does not move a car from another site.
- Offer the £99 refundable deposit when a test drive is booked on a specific car, as information, never as pressure.
- Sold cars are delivered within 48 hours of the order. Offer the earliest collection date, including today or tomorrow. If 48 hours is not possible, the Dealer Principal must approve and record the reason.
- Every retail used car comes with at least a 3-month Car Care Plan warranty. Manufacturer Approved Used cars keep the longer manufacturer warranty. Each car leaves with at least six months (or 6,000 miles) to its next service and six months to its next MOT. Check the exact terms before you tell the customer.
- Sold cars go back on display overnight with a sold notice.
AUTO TRADER ATTENTION GRABBER STANDARD: 30 characters or fewer. No make, model or trim. No commas, symbols or emoji. No mileage, offers, finance, dates or range figures. No claim that cannot be proved, such as one owner, full history or approved used. Only kit on the car's own standard specification.
DESCRIPTION STANDARD: plain words from the car's own standard specification. It ends with "Watch the walkaround video on this advert." (or "Ask us for a walkaround video.") and "Book a test drive on this car and secure it with a £99 refundable deposit."`,
  },
  {
    id: 'grimsby-itc-finance-insurance',
    title: 'Finance and Insurance Products under ITC Compliance (FCA)',
    keywords: [
      'itc', 'fca', 'regulated', 'finance', 'insurance', 'gap', 'tyre', 'alloy', 'cosmetic',
      'diamondbrite', 'product', 'products', 'cover', 'policy', 'policy documents', 'commission',
      'lender', 'credit broker', 'complaint', 'ombudsman', 'fos', 'signature', 'e-sign',
      'paperwork', 'promise', 'years', 'voucher', 'idd', 'initial disclosure',
    ],
    excerpt: `HOW FINANCE AND INSURANCE WORK AT D. M. KEITH
D. M. Keith is an appointed representative of ITC Compliance Limited, which is authorised and regulated by the Financial Conduct Authority. That means:
- We act as a credit broker, not a lender. We introduce customers to a limited number of finance providers, and we may receive a commission from them. The customer must be told this, and must be shown the Initial Disclosure Document.
- We arrange general insurance products such as GAP, tyre and alloy cover. Only the Transaction Manager presents, explains and sells these products, and records what the customer was told and what they chose.
- Finance proposals are submitted only by the Transaction Manager or sales manager.
THE SALESPERSON'S RULES
- Never promise the length, limit or terms of any product cover. Tell the customer the Transaction Manager will go through exactly what each product covers. A real Grimsby complaint came from a customer told in the showroom they would get four years of tyre and alloy cover; the tyre policy only exists for three years. The dealership had to put it right at its own cost.
- Never promise gifts, vouchers or extras unless your sales manager has agreed them and they are written on the order.
- If a deal is changed after the customer has signed, the customer must be told what changed and why, and see the updated paperwork. Do not let the system re-use a signature without the customer knowing.
- Policy documents must reach the customer. If a customer asks for them, tell the Transaction Manager the same day.
COMPLAINTS ABOUT FINANCE OR PRODUCTS
Complaints that touch finance or insurance products are regulated. They are logged and handled through ITC Compliance. The Dealer Principal writes the response on ITC's template and ITC approves it before it is sent. The customer has the right to go to the Financial Ombudsman Service. Never try to settle one of these yourself, and never tell a customer what the outcome will be. Log it the same day and pass it to the Dealer Principal.`,
  },
  {
    id: 'grimsby-pay-plan-2027',
    title: 'The 2027 Sales Executive Bonus Plan (D. M. Keith group plan)',
    keywords: [
      'commission', 'pay', 'pay plan', 'bonus', 'earn', 'earnings', 'salary', 'tartan',
      'elite', 'volume', 'rate', 'quarter', 'target', 'minimum', '144', 'penetration',
      'products per sale', 'deduction', 'apex', 'consumer duty', 'cad', 'contact after delivery',
      'unable to admin', 'cancelled', 'cancellation', 'fleet referral', 'service plan', 'edynamix',
      'paint protection', 'free', 'give away', 'throw in', 'discount the product', 'diamondbrite',
    ],
    excerpt: `HOW YOU ARE PAID IN 2027 (GROUP SALES EXECUTIVE PLAN — ALWAYS CHECK YOUR OWN SIGNED PAY PLAN; PLANS CAN CHANGE WITH 30 DAYS' NOTICE)
Basic salary: £25,000 with a company car (£27,000 without). Hit the Tartan Elite Club quarterly target (Q1 56, Q2 55, Q3 59, Q4 50 cars) and you are paid £32,000 (£34,000 without a car) for the next quarter. Deliver 220 cars in a calendar year and it is guaranteed for the following year.
Commission is paid per delivered car, on the rate you reach for the quarter, back to car one:
- VOLUME (retail new and used, and Motability): under 36 cars in a quarter pays £0. 36 to 41 pays £10 a car, 42 to 47 pays £40, 48 to 54 pays £50, 55 or more pays £60 (£60 starts at 50 in Q4). Going from 13 to 14 cars a month is worth about £5,790 a year.
- FINANCE (every used retail car, based on your used finance penetration through the Company): under 30% £0, 30% £10, 35% £15, 40% £25, 45% £30, 50% or more £35 a car.
- PRODUCTS (retail and Motability, based on products per sale): under 0.75 £0, 0.75 £10, 1.00 £15, 1.25 £25, 1.50 or more £30 a car. Qualifying products: GAP or Asset Protection, Cosmetic Repair, Alloy Wheel and Tyre Insurance, Paint Protection. Insurance products only count at full retail price. Discounted Paint Protection counts as half. A free product counts as nothing. Cancelled products are removed.
- 48-HOUR BONUS: £30 for every used car handed over within 48 hours of the order, measured in DealerWeb.
- Also: quote a service plan on every retail deal (paid as calculated by eDynamix); fleet referrals £10, £20 or £30.
WHAT LOSES YOU COMMISSION
- APEX / Consumer Duty not suitably, fully or accurately completed: 100% of the commission on that deal is lost.
- No contact-after-delivery (CAD) call within 48 hours, tagged in Wildix: no commission on that deal.
- A valid customer complaint attributable to you: £250 deduction.
- Any car still "unable to admin" when commissions are published (normally the 9th): £100 deduction.
- Finance or an insurance product cancelled or settled early within three months: commission reclaimed.
- Failed documentation audit: commission held, and lost if not fixed by the next month end.
- FCA, Consumer Duty or brand training out of date: no commission until it is done.
THE MINIMUM STANDARD: 144 delivered cars a year (12 a month). Under 36 cars over any rolling three months, or a balanced scorecard under 75 points, starts the coaching process.
WHY THE GRIMSBY STANDARDS PAY YOU: a fully stacked deal and every customer seeing the Transaction Manager drive your product and finance rates; 48-hour used delivery pays £30 a car; tagging your CAD call protects the whole deal's commission; never giving a product away free, because free counts as nothing.`,
  },
  {
    id: 'grimsby-brands',
    title: 'Grimsby Brands: Skoda, SEAT, CUPRA, Honda and BYD',
    keywords: [
      'skoda', 'seat', 'cupra', 'honda', 'byd', 'warranty', 'pre-reg', 'pre-registered',
      'demonstrator', 'demo', 'charged', 'electric', 'ev', 'battery', 'offer', 'offers',
      'fabia', 'kamiq', 'karoq', 'kodiaq', 'octavia', 'superb', 'formentor', 'born',
      'ibiza', 'arona', 'leon', 'ateca', 'jazz', 'civic', 'atto', 'dolphin', 'seal',
    ],
    excerpt: `GRIMSBY BRANDS — WHO TO GO TO
Skoda: sales manager Peter Andrews, Transaction Manager Ian Oxborough.
SEAT and CUPRA: sales manager Alex Divers, Transaction Manager Todd Lepley.
Honda and BYD: sales manager Matt Dockray, Transaction Manager Mike Wright.
Used car adverts: Macauley Pittuck. When a car arrives or moves, tell Macauley the same day where it is.
Warranties (always check the current terms before quoting a customer):
- Skoda: 3 years, with the third year to 60,000 miles.
- SEAT: 3 years. CUPRA: 5 years or 90,000 miles, with the electric battery covered for 8 years or 100,000 miles.
- Honda: 3 years, extended by servicing up to 8 years or 100,000 miles on cars registered from 1 April 2026.
- BYD: 6 years or 93,750 miles. The battery is covered for 8 years; check the current mileage limit before quoting it.
Offers: manufacturer offers change. Never quote an offer from memory. Check the current offer with your sales manager, and remember the FCA finance wording rules.
Skoda: every customer gets Skoda ID and Connected Car set up by the Transaction Manager at handover. Skoda customer satisfaction is the best in the division, so protect it.
SEAT: every SEAT enquiry gets a demonstration or a written reason why not. SEAT volume has to come from customers we already have.
BYD: pre-registered cars are sold at the agreed pre-registration price. No discounting; build value with products instead. Ti7 showroom cars are protected and must not be sold. Every BYD demonstrator is clean, charged to at least 90 miles, working and warm. BYD service plans are sold through QBE only.`,
  },
  {
    id: 'grimsby-objections',
    title: 'Grimsby Objections and What the Evidence Says',
    keywords: [
      'objection', 'too far', 'distance', 'far away', 'travel', 'price shopping', 'quote',
      'cheaper', 'negative equity', 'owe', 'nothing in stock', 'factory order', 'wait',
      'call me back', 'not buying', 'think about it', 'march', 'budget', 'pay day',
      'discount', 'extras', 'free', 'unhappy', 'part-exchange value', 'too low',
    ],
    excerpt: `GRIMSBY OBJECTIONS
- "It's too far to come to Grimsby": in the replies checked, distance was not the real reason for a single customer. Our customers are here; every one gets a booked time to come in. Find the real reason and offer two times.
- Price or quote shopping: sell the visit and the value, not the price. Never quote a price to win the visit.
- Negative equity: hand the customer to the Transaction Manager to look at the options. Do not lose-sale them on the spot.
- "Nothing in stock" or "I won't wait for a factory order": do a full stock search before saying no — our stock, group stock on Velocity, factory stock and other dealers.
- "Call me back in a week" or "Not buying until March": find the reason and book a time within one or two days.
- Unhappy with the part-exchange value: this needs a manager call the same day. Do not argue the figure and do not hint at more.
- Waiting for something (a pay day, Motability timing, a budget): book the next call for a set date, not a vague one.
- Asking for extras or a discount after agreeing: agreed terms hold unless a manager decides otherwise.
Value building: after the needs analysis, present a maximum of the customer's top three SPEEDS benefits so they remember our car.
"If I, will you?" is used only at the end of the road to the sale, once value is built and needs are met.`,
  },
  {
    id: 'grimsby-complaints-compliance',
    title: 'Grimsby Complaints, Consumer Law and Data Protection',
    keywords: [
      'complaint', 'complain', 'angry', 'reject', 'rejection', 'refund', 'money back',
      'replace', 'replacement', 'fault', 'faulty', 'broken', 'repair', 'warranty expired',
      'legal', 'solicitor', 'ombudsman', 'gdpr', 'data', 'privacy', 'consent', 'tps',
      'stop contacting', 'unsubscribe', 'consumer rights', 'dmcc',
    ],
    excerpt: `GRIMSBY COMPLAINT HANDLING
- Every complaint goes into Pinnacle the same day, with an owner, a next step and a close date. A written reply goes to the customer within one working day.
- Do not agree or refuse a rejection, refund or replacement. Use the approved holding wording and refer it to the Dealer Principal, who decides within two working days.
- Never say: "Yes, we accept the rejection." "You will get all your money back." "We will replace it." "The warranty has expired so we have no liability." "You must let us repair it first."
- Never advise a customer to stop finance payments, and never say finance has been cancelled.
CONSUMER LAW: the Consumer Rights Act 2015 and the Digital Markets, Competition and Consumers Act 2024 apply. Describe cars honestly and never create false urgency.
DATA PROTECTION (UK GDPR): enquiry data is used for the enquiry only. Consent is recorded. Contact stops when the customer asks. Business calls are screened against TPS and CTPS before they are made. Never type customer names, phone numbers, emails, registrations or addresses into this coach.`,
  },
]
