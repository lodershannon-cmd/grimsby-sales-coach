/**
 * Grimsby Sales Coach — training modules for salespeople.
 *
 * Each module points at the content that already lives in the coach (the
 * sales process, call scripts, products, how-tos), gives the key points to
 * learn, a practice exercise to do with the coach, and three check questions
 * with the answer underneath.
 */

export interface TrainingModule {
  id: string
  title: string
  why: string
  keyPoints: string[]
  /** Pages to read, as [label, href]. */
  read: [string, string][]
  practise: string
  check: { q: string; a: string }[]
}

export const TRAINING: TrainingModule[] = [
  {
    id: 'first-week',
    title: '1. Your first week: systems and the basics',
    why: 'You cannot sell if you cannot log a customer, find a car or tag a call.',
    keyPoints: [
      'Know which system does what: DealerWeb for enquiries, Pinnacle (moving to Pinewood) for customer records and the Contact Diary, Wildix for calls, Velocity for stock, eVA for appraisals, STOCK+ for car movements.',
      'Every enquiry goes into DealerWeb with the postcode and GDPR ticked.',
      'Never type customer details into this coach.',
    ],
    read: [['Help: which system for what', '/help']],
    practise: 'Ask the coach: "Talk me through logging a new walk-in customer from start to finish."',
    check: [
      { q: 'Where do you log a new enquiry?', a: 'In DealerWeb, with the postcode taken and GDPR ticked before saving.' },
      { q: 'What happens if a K.I.T call is not tagged in Wildix?', a: 'It does not count.' },
      { q: 'What does a missed STOCK+ scan cost?', a: '£500.' },
    ],
  },
  {
    id: 'online-phone',
    title: '2. Online enquiries and the phone',
    why: 'Most customers contact us before they visit. Speed and a booked appointment win the sale.',
    keyPoints: [
      'Acknowledge online enquiries within 15 minutes and send a personalised RE-ACT video.',
      'Phone daytime leads within one hour; overnight leads the next working morning, before 10:00.',
      'Every call is to book an appointment with two times offered, not to quote a price.',
      'Never ask an online customer whether they are buying today.',
    ],
    read: [['Sales process: online enquiry', '/process#online-enquiry'], ['Call scripts', '/scripts']],
    practise: 'Practise: a customer emails asking for your best price on a used car. Write your reply and get it scored.',
    check: [
      { q: 'How fast must an online enquiry be acknowledged?', a: 'Within 15 minutes, with a personalised RE-ACT video.' },
      { q: 'What is the goal of every enquiry call?', a: 'A booked appointment, with two times offered.' },
      { q: 'A customer asks for a price on the phone. What do you do?', a: 'Explain the price depends on the car, their part-exchange and how they pay, and book them in to do it properly.' },
    ],
  },
  {
    id: 'meet-needs',
    title: '3. Meet, greet and needs',
    why: 'You can only recommend the right car once you know what the customer needs and who decides.',
    keyPoints: [
      'Greet within one minute, by name. Never "Can I help you?".',
      'Find out about their current car, how they use it, who decides, what matters most, and when they want the new car.',
      'Summarise the brief back and get a yes.',
    ],
    read: [['Sales process: meet, greet and needs', '/process#meet-greet']],
    practise: 'Practise: a couple walks in and says they are "just looking". Write what you say first.',
    check: [
      { q: 'Why not ask "Can I help you?"', a: 'The answer is almost always "just looking". Ask an open question instead.' },
      { q: 'Who else must you find out about early?', a: 'Everyone involved in the decision.' },
      { q: 'What do you do at the end of the needs stage?', a: 'Summarise what matters most to them and get a yes.' },
    ],
  },
  {
    id: 'part-exchange',
    title: '4. The part-exchange appraisal',
    why: 'Used cars are the biggest money on the site, and the appraisal is where you learn most about the customer.',
    keyPoints: [
      'Always appraise with the customer, on eVA, with at least 14 photos including the spare wheel well.',
      'Ask about faults, history and keys. Look for lifestyle clues and set up the products.',
      'Never give a figure. The sales manager values it in Velocity.',
    ],
    read: [['Sales process: part-exchange', '/process#part-exchange'], ['Products', '/products']],
    practise: 'Ask the coach: "The customer asks what their car is worth before the appraisal. What do I say?"',
    check: [
      { q: 'Who gives the part-exchange figure?', a: 'The sales manager (or Transaction Manager or Dealer Principal) after inspecting it and valuing it in Velocity. Never the salesperson.' },
      { q: 'How many photos as a minimum?', a: '14, including the spare wheel well.' },
      { q: 'Name two products you can set up during the appraisal.', a: 'Any two of: cosmetic repair (scuffs), alloy wheel and tyre (kerbing), paint protection (condition rating).' },
    ],
  },
  {
    id: 'present-demo',
    title: '5. Presentation and test drive',
    why: 'Customers buy what they have felt, not what they have been told.',
    keyPoints: [
      'Five-point walkaround, selling benefits that match their needs. Ask "Does it meet or exceed your expectations?"',
      'Only the features that matter to them. No feature-dumping.',
      'Test drive of at least 20 minutes on the set route. Do not chat while they drive.',
    ],
    read: [['Sales process: present and demo', '/process#present-demo']],
    practise: 'Practise: present three features of a car to a customer who said safety and space matter most.',
    check: [
      { q: 'What question closes each part of the walkaround?', a: '"Does it meet or exceed your expectations?"' },
      { q: 'How long is the test drive?', a: 'At least 20 minutes, on the set route.' },
      { q: 'If it is a couple, where do you sit?', a: 'In the back, and offer both of them a drive.' },
    ],
  },
  {
    id: 'close-offer',
    title: '6. Trial close, offer and objections',
    why: 'Every customer who has driven the car is asked for the business, every time.',
    keyPoints: [
      'Trial close every time. Set up the "promise" before the figures.',
      'Agree the car price and part-exchange with your sales manager. The Transaction Manager presents finance.',
      'Find the real objection, answer it, commit the customer before you leave your desk.',
      'Nobody walks without seeing a manager and a Transaction Manager.',
    ],
    read: [['Sales process: trial close and offer', '/process#trial-close-offer']],
    practise: 'Practise: "I need to think about it." Write your answer and get it scored.',
    check: [
      { q: 'Who presents monthly payments?', a: 'The Transaction Manager. Never the salesperson.' },
      { q: 'What do you get before you leave your desk to see the manager?', a: 'A clear yes: "If I can get £X, we can do business today?"' },
      { q: 'Who can agree a lost sale?', a: 'Only the sales manager.' },
    ],
  },
  {
    id: 'follow-up',
    title: '7. No sale, follow-up and keeping in touch',
    why: 'Most lost sales are lost because we stop calling, not because the customer bought elsewhere.',
    keyPoints: [
      'A handwritten Be Back card the same day.',
      'Every live customer is contacted every working day until they buy or say no. The next call is the next working day.',
      `Make your K.I.T calls every day, red overdue names first, tagged "K.I.T Call" in Wildix.`,
    ],
    read: [['Sales process: no sale', '/process#no-sale'], ['Call scripts', '/scripts']],
    practise: 'Practise: a customer who visited last week is not answering. Write the text you send.',
    check: [
      { q: 'What do you send a customer who did not buy on the day?', a: 'A handwritten Be Back card, the same day.' },
      { q: 'Is "Call me back in a week" accepted?', a: 'No. Find the real reason and book them in within one or two days.' },
      { q: 'How do you log a K.I.T call in Pinewood?', a: 'Reason "Record update", Method "Telephone", and tag it "K.I.T Call" in Wildix.' },
    ],
  },
  {
    id: 'products',
    title: '8. Products and the fully stacked deal',
    why: 'Products protect the customer\'s car and pay you on every sale.',
    keyPoints: [
      'Build every deal fully stacked. Never remove a product; only the Transaction Manager does, after the customer declines it.',
      'You find the need and plant the seed. The Transaction Manager explains cover, price and terms.',
      'Never give a product away or discount it to close a deal.',
    ],
    read: [['Products', '/products']],
    practise: 'Ask the coach: "How do I set up alloy wheel cover during the appraisal without sounding pushy?"',
    check: [
      { q: 'Who removes a product from a deal?', a: 'Only the Transaction Manager, after the customer has declined it to them.' },
      { q: 'What does a free product count for on the pay plan?', a: 'Nothing.' },
      { q: 'Name the four qualifying products.', a: 'GAP or Asset Protection, Cosmetic Repair, Alloy Wheel and Tyre Insurance, Paint Protection.' },
    ],
  },
  {
    id: 'handover',
    title: '9. Handover and after',
    why: 'The handover decides whether the customer comes back and recommends you.',
    keyPoints: [
      'Check the car yourself the day before. Never hand over a car you have not checked.',
      'Give the handover 30 to 45 minutes. Set up the phone, the app and the features that matter to them.',
      'Contact-after-delivery call within 48 hours, tagged in Wildix.',
    ],
    read: [['Sales process: handover', '/process#handover'], ['Call scripts: after delivery', '/scripts/cad']],
    practise: 'Practise: write the after-delivery call opening for a customer who collected a car yesterday.',
    check: [
      { q: 'When is the after-delivery call made?', a: 'Within 48 hours of handover, tagged in Wildix.' },
      { q: 'Can you ask for a particular survey score?', a: 'No, never.' },
      { q: 'What do you ask for at every handover?', a: 'A referral.' },
    ],
  },
  {
    id: 'compliance',
    title: '10. Staying legal: finance wording, data and complaints',
    why: 'One wrong message can cost the business a fine and you your commission.',
    keyPoints: [
      'D. M. Keith is a credit broker, not a lender, and an appointed representative of ITC Compliance. Never promise finance, a rate or a monthly payment.',
      'Never put "0% APR", a rate, deposit or monthly figure in a text, email or post unless the full Representative Example and disclosures go with it.',
      'Never type or repeat customer personal details in this coach. Contact stops when a customer asks.',
      'Never agree or refuse a rejection, refund or replacement. Log the complaint the same day and refer it to the Dealer Principal.',
    ],
    read: [['Coach: check my wording', '/check-wording']],
    practise: 'Paste a text you would send a customer into "Check my wording" and see what it flags.',
    check: [
      { q: 'Can you text a customer "0% APR available on this car"?', a: 'No, not without the full Representative Example and disclosures. If they do not fit, mention no money at all.' },
      { q: 'A customer says the car is faulty and wants their money back. What do you say?', a: 'Listen, do not agree or refuse anything, log it the same day and refer it to the Dealer Principal.' },
      { q: 'A customer asks you to stop calling. What do you do?', a: 'Record it the same day and email privacy@dmkeith.com with a screenshot. No more contact.' },
    ],
  },
  {
    id: 'pay',
    title: '11. How you earn',
    why: 'Doing it the Grimsby way is also how you earn the most.',
    keyPoints: [
      'Commission comes from volume, used finance penetration, products per sale and the £30 used 48-hour bonus.',
      'You lose a deal\'s commission if APEX is not completed properly or the after-delivery call is not made and tagged.',
      'Always check your own signed pay plan.',
    ],
    read: [['Ask the coach about your pay plan', '/coach']],
    practise: 'Ask the coach: "What do I lose if a car is still unable to admin when commissions are published?"',
    check: [
      { q: 'What is the used 48-hour bonus?', a: '£30 for each used car handed over within 48 hours of the order, measured in DealerWeb.' },
      { q: 'What does a valid complaint attributable to you cost?', a: '£250.' },
      { q: 'What happens to commission if finance is cancelled within three months?', a: 'It is reclaimed.' },
    ],
  },
]
