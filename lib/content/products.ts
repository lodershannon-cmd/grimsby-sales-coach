/**
 * Grimsby Sales Coach — value-added products.
 *
 * Source: "Grimsby value-added products: sales guide and customer questions"
 * v2, 16 December 2026 (corrected: Diamondbrite not on 0%). Prices and the
 * finance rule are from Todd Lepley, Transaction Manager, 14 December 2026.
 *
 * Two audiences, kept apart on purpose:
 *  - What the SALESPERSON says (benefits, features, `faq[].a`, `say`) carries
 *    no prices, rates or monthly figures. Shannon's rule: the Transaction
 *    Manager presents all finance and products; a salesperson never quotes a
 *    monthly payment or a rate.
 *  - What the TRANSACTION MANAGER presents (`price`, `howToPay`, `faq[].tm`,
 *    TM_PRODUCT_LINES) holds the figures. The Products page shows it in a
 *    "Transaction Manager presents this" box. It is NOT put into the coach's
 *    knowledge, and the output safety check strips any figure the coach writes.
 *
 * `check: true` marks the guide's † items: standard AutoTrust (Car Care Plan)
 * terms published for other dealers, not yet confirmed against our own policy
 * documents. They are shown with "check our policy before quoting".
 */

export interface ProductFeature {
  text: string
  /** † in the guide: standard AutoTrust terms, check our policy before quoting. */
  check?: boolean
}

export interface ProductFaq {
  q: string
  /** What the salesperson can say. No prices, rates or monthly figures. */
  a: string
  /** The full answer with figures, for the Transaction Manager. */
  tm?: string
  check?: boolean
}

export interface Product {
  id: string
  name: string
  /** Transaction Manager presents. */
  price?: string
  /** Transaction Manager presents. */
  howToPay?: string
  whatItIs: string
  features: ProductFeature[]
  /** What the customer gets out of it, in their terms. */
  benefits: string[]
  suits: string[]
  /** How to sell it, step by step, from the salesperson's side. */
  howToSell: string[]
  faq: ProductFaq[]
  /** How to plant the seed earlier in the sale. */
  setItUp: string[]
  say: string[]
  /** Where the salesperson stops. */
  leaveToTm: string
  countsOnPayPlan: string
  never: string[]
  customerLink?: string
}

export const PRODUCTS_SOURCE =
  'From the Grimsby value-added products guide v2 (16 December 2026). Prices and the finance rule are from Todd Lepley, 14 December 2026.'

export const PRODUCTS_INTRO =
  'Every deal is built fully stacked, every product is offered on every deal, and every customer sees a Transaction Manager. Your job is to find the need and plant the seed. The Transaction Manager explains the cover, the price and how to pay, and makes the sale. Never give a product away or discount it to close a deal.'

/** How every product is sold (guide page 1). */
export const PRODUCT_RULES: string[] = [
  'Every customer sees a Transaction Manager, and every product is offered on every deal.',
  'Explain each product honestly. The customer gets the policy documents and the Validation Certificate.',
  'Record what was offered and what the customer chose in the deal file.',
  'The insurance products are sold under ITC Compliance rules. If you are not sure of an answer, ask a Transaction Manager. Never guess.',
  'Most policies must be bought within 30 days of delivery, so they are offered at the handover at the latest.',
  'Every product is optional. Never say or suggest that a product is needed to get finance.',
]

/** The finance rule and the figures (guide page 1). Transaction Manager presents. */
export const TM_FINANCE_RULE: string[] = [
  'Only one product is allowed in the finance agreement: Diamondbrite. Never put any other product into the finance agreement.',
  'The insurance products (Cosmetic Repair, Alloy Wheel, Tyre and GAP) can be spread at 0% APR over 10 months, so the customer pays no interest.',
  'Diamondbrite is classed as an accessory, so it is NOT available on 0%. The customer either pays for it in full, or it goes into their finance agreement. There is no other option.',
  'The three fixed-price insurance products together (Cosmetic Repair, Alloy Wheel and Tyre) cost £842.22, about £84.22 a month over 10 months at 0%. Diamondbrite is not included, because it cannot go on 0%.',
]

/** Lines from the guide that contain figures. For the Transaction Manager to say. */
export const TM_PRODUCT_LINES: string[] = [
  'Diamondbrite goes straight into your finance, so it is only a few pounds on your monthly payment. The wheel, tyre and cosmetic cover can be spread over ten months at 0%, so there is no interest to pay.',
  'The wheel, tyre and cosmetic cover together is about £84 a month for ten months at 0%, and then it is paid for. After that you have up to 18 wheel repairs, 18 cosmetic repairs and 5 tyre claims over three years, with no excess.',
]

export const PRODUCTS: Product[] = [
  {
    id: 'diamondbrite',
    name: 'Diamondbrite Advanced Ceramic Protection',
    price: '£599',
    howToPay: 'Can go in the finance agreement (the only product that can). NOT available on 0% over 10 months, because it is classed as an accessory. Pay in full, or include it in the finance agreement. No other option.',
    whatItIs: 'A professional ceramic coating for the paintwork, plus protection for the seat fabric and, in some packages, the leather. It is applied by a trained applicator and backed by a manufacturer guarantee. It suits new and used cars, electric cars, hybrids, Motability cars and vans.',
    features: [
      { text: 'An ultra-hard ceramic barrier over the paint that keeps a high-gloss finish.' },
      { text: 'Repels everyday dirt and contaminants that damage paintwork.' },
      { text: 'Every fibre of the seat fabric is coated with an invisible protector.' },
      { text: 'A ceramic leather protector seals the interior against stains. Not in every package: check ours before you say yes.', check: true },
      { text: 'If damage cannot be removed, Diamondbrite repairs it and reapplies the protection at no cost for as long as the customer owns the car.' },
    ],
    benefits: [
      'The car stays glossy and looks newer for longer.',
      'Washing is quicker and easier, because dirt does not stick.',
      'Spills on the seats wipe off instead of staining.',
      'A better-looking car is worth more when they part-exchange it.',
    ],
    suits: ['Customers who are proud of their car and keep it clean.', 'Customers who park outside, near trees or by the coast: Grimsby\'s sea air and salted roads are a real reason.', 'Families with children and pets, because of the seat protection.', 'Customers who will part-exchange the car later and want the best value.'],
    setItUp: ['At the appraisal, ask the customer to rate their current car out of 10 and how they keep it clean.', 'Ask where the car is parked: outside, near trees, near the coast.', 'In the walkaround, talk about how the paint and the seats will look in three years.'],
    howToSell: [
      'Find the need at the appraisal: how they look after the car, where it is parked, children, pets, spills.',
      'Link it to what they told you, in their words.',
      'Make it clear it is a ceramic coating applied by a trained applicator, not a polish.',
      'Introduce the Transaction Manager by name to present it with the other products.',
    ],
    faq: [
      { q: 'Can I put it on my finance?', a: '[Transaction Manager] will show you the ways you can pay for it.', tm: 'Yes. Diamondbrite is the only product that can go into the finance agreement.' },
      { q: 'I\'m paying cash. Can I spread the cost of Diamondbrite?', a: '[Transaction Manager] will go through how you can pay for it.', tm: 'No. Diamondbrite is classed as an accessory, so it is not available on 0% over 10 months. A cash buyer pays for it in full.' },
      { q: 'What does the guarantee cover?', a: 'Paint fading and loss of gloss; stains on fabric from water, coffee, soft drinks and milk; and bird lime damage, as long as the bird lime is washed off as soon as possible.' },
      { q: 'How long does it last?', a: 'The guarantee lasts as long as you own the car, subject to Diamondbrite\'s terms.' },
      { q: 'Do I need to do anything to look after it?', a: 'Yes. Wash it with the Diamondbrite ceramic aftercare products (ceramic shampoo and detailer), and wash bird lime off straight away. The care instructions come with the guarantee.' },
      { q: 'Does it cover the leather?', a: 'Only if leather protection is in the package. I\'ll check that for you rather than guess.', check: true },
      { q: 'What if something does stain or damage the finish?', a: 'You contact Diamondbrite through the guarantee. If the damage cannot be removed, they repair it and reapply the protection at no cost.' },
      { q: 'Is it just a polish?', a: 'No. It is a ceramic coating applied by a trained applicator, with a manufacturer guarantee.' },
    ],
    say: ['You obviously look after your cars. Would you like the new one protected from day one, so it stays like that? [Transaction Manager\'s name] will show you how it works.'],
    leaveToTm: 'The Transaction Manager presents Diamondbrite with the other products, including the price and how to pay.',
    countsOnPayPlan: 'Yes, a qualifying product. Discounted paint protection counts as half, and a free one counts as nothing.',
    never: ['Give it away or discount it to close the deal. Any concession is the sales manager\'s decision.', 'Say it covers the leather until you have checked our package.', 'Call it a polish or a wax.'],
    customerLink: 'diamondbrite.co.uk/new-ceramic',
  },
  {
    id: 'cosmetic',
    name: 'Cosmetic Repair Insurance',
    price: '£429',
    howToPay: 'Not in the finance agreement. Can be spread over 10 months at 0%: £42.90 a month.',
    whatItIs: 'Cover for small dents, scratches, scuffs and chips, many of them caused by other people in car parks. A mobile repairer fixes the damage at the customer\'s home or workplace, without a claim on their motor insurance.',
    features: [
      { text: 'Up to 18 cosmetic repairs over 3 years.' },
      { text: 'Damage up to 30cm.' },
      { text: 'Repairs done at home or at work, at a time that suits the customer.' },
      { text: 'No excess.' },
      { text: 'No claim on the motor insurance, so no effect on the no-claims discount.' },
      { text: 'If a mobile repair is not possible, AutoTrust usually contributes up to £150 towards a bodyshop repair.', check: true },
    ],
    benefits: [
      'They are never without the car while it is repaired.',
      'Small damage does not cost them money at part-exchange or at the end of a PCP.',
      'It costs nothing each time they claim.',
      'Their no-claims discount is protected.',
    ],
    suits: ['Customers who park in town, at work, at the supermarket or in tight spaces.', 'Families.', 'Customers who will hand the car back at the end of a PCP.'],
    setItUp: ['At the part-exchange appraisal, point out any scuffs, scratches or dents on their current car and ask how they happened.', 'Ask where they park at home and at work.'],
    howToSell: [
      'At the appraisal, find the marks on their current car and ask how they happened.',
      'Ask whether they got them repaired, and what it would have cost or what it will cost them at part-exchange.',
      'Explain the repairer comes to them, and it does not touch their car insurance.',
      'Introduce the Transaction Manager by name to go through it.',
    ],
    faq: [
      { q: 'Will it affect my no-claims discount?', a: 'No. It does not go through your motor insurance.' },
      { q: 'Do I need to bring the car in?', a: 'No. The repairer comes to your home or workplace.' },
      { q: 'What size of damage is covered?', a: 'Up to 30cm.' },
      { q: 'How many times can I claim?', a: 'Up to 18 repairs over 3 years, with no excess.' },
      { q: 'What if it is too big for a mobile repair?', a: '[Transaction Manager] will go through exactly what happens then, from our policy document.', tm: 'AutoTrust usually pays a contribution, up to £150, towards a bodyshop repair. Check our policy document.', check: true },
      { q: 'Is anything not covered?', a: 'Damage that is not minor, or that a cosmetic repair cannot fix: for example flat surfaces such as the roof, bonnet or boot lid, where the repairer cannot get a good finish. [Transaction Manager] will show you the policy.', check: true },
      { q: 'Can it go on my finance?', a: '[Transaction Manager] will show you the ways you can pay for it.', tm: 'No, but you can spread it over 10 months at 0%: £42.90 a month.' },
    ],
    say: ['I noticed a couple of scuffs on your current car. That\'s really common, most happen in car parks. Would it help to have those fixed at your home, without touching your insurance? [Transaction Manager\'s name] will go through it with you.'],
    leaveToTm: 'An insurance product sold under ITC Compliance. The Transaction Manager explains the cover, the price and how to pay.',
    countsOnPayPlan: 'Yes, a qualifying product, at full retail price only.',
    never: ['Promise that a particular repair will be covered.', 'Quote the bodyshop contribution until it is confirmed for our policy.'],
    customerLink: 'carcareplan.wistia.com/medias/e4wrdrhm89 (video, 1 min 38 sec)',
  },
  {
    id: 'alloy',
    name: 'Alloy Wheel Insurance',
    price: '£235',
    howToPay: 'Not in the finance agreement. Can be spread over 10 months at 0%: £23.50 a month. The most popular policy.',
    whatItIs: 'Cover for accidental damage to the alloy wheels, such as kerbing, scuffs and scrapes. A repairer fixes the wheel at the customer\'s home or workplace.',
    features: [
      { text: 'Up to 18 professional repairs over 3 years.' },
      { text: 'No excess.' },
      { text: 'Repairs done at home or at work.' },
      { text: 'Rated five stars by Defaqto.' },
    ],
    benefits: [
      'Damaged wheels are one of the most common and expensive deductions at part-exchange and at the end of a PCP.',
      'The car keeps its showroom look.',
      'It costs nothing each time they claim.',
    ],
    suits: ['Cars with larger alloy wheels or low-profile tyres.', 'Customers who do a lot of town driving or parallel parking.', 'Customers on a PCP who will hand the car back.'],
    setItUp: ['At the appraisal, look at their current wheels with them. Kerbing is the easiest hook there is.', 'In the walkaround, point out the wheel size on the new car.'],
    howToSell: [
      'At the appraisal, look at their wheels with them and point out any kerbing.',
      'Ask what kerbed wheels cost them at part-exchange or PCP hand-back.',
      'On the new car, point out the wheel size during the walkaround.',
      'Introduce the Transaction Manager by name to go through it.',
    ],
    faq: [
      { q: 'What is covered?', a: 'Accidental damage to your alloy wheels, such as kerbing, scuffs and scrapes.' },
      { q: 'How many times can I claim?', a: 'Up to 18 repairs over 3 years.' },
      { q: 'Is there an excess?', a: 'No.' },
      { q: 'Do I need to bring the car in?', a: 'No. The repair is done at your home or workplace.' },
      { q: 'When can I buy it?', a: 'It must be bought within 30 days of taking delivery of the car, so now is the best time.', check: true },
      { q: 'How do I claim?', a: 'Use the claim details on your Validation Certificate and keep your policy number to hand.' },
      { q: 'Can it go on my finance?', a: '[Transaction Manager] will show you the ways you can pay for it.', tm: 'No, but you can spread it over 10 months at 0%: £23.50 a month.' },
    ],
    say: ['Your wheels have picked up a bit of kerbing, like most do. The new car has bigger alloys, so it\'s worth looking at the wheel cover. [Transaction Manager\'s name] will show you.'],
    leaveToTm: 'An insurance product sold under ITC Compliance. The Transaction Manager explains the cover, the price and how to pay.',
    countsOnPayPlan: 'Yes, a qualifying product, at full retail price only.',
    never: ['Promise that a particular wheel repair will be covered.'],
    customerLink: 'carcareplan.wistia.com/medias/5gleh2y4ng (video, 1 min 43 sec)',
  },
  {
    id: 'tyre',
    name: 'Tyre Insurance',
    price: '£178.22',
    howToPay: 'Not in the finance agreement. Can be spread over 10 months at 0%: about £17.82 a month.',
    whatItIs: 'Cover for tyres damaged by punctures, blowouts and malicious damage. The customer has the tyre replaced, sends the invoice, and Car Care Plan pays back the cost of the tyre and fitting.',
    features: [
      { text: 'Covers punctures, blowouts and malicious damage.' },
      { text: 'Car Care Plan reimburses the cost of the tyre and fitting.' },
      { text: 'Up to 5 claims in 3 years.' },
      { text: 'No excess.' },
      { text: 'For cars up to 8 years old and under 80,000 miles when the policy starts.', check: true },
    ],
    benefits: [
      'A replacement tyre on a modern car is expensive. This covers it.',
      'They can get the tyre fitted when it happens and claim the money back.',
    ],
    suits: ['Cars with low-profile or larger tyres.', 'Customers who drive a lot, or on rural roads.'],
    setItUp: ['Ask whether they have had a puncture or a damaged tyre recently, and what it cost.', 'In the walkaround, point out the tyre size on the new car.'],
    howToSell: [
      'Ask whether they have had a puncture or a damaged tyre, and what it cost.',
      'Explain they get the tyre fitted when it happens and claim the money back.',
      'Pair it with the alloy wheel cover: the wheel and tyre are the most common bill.',
      'Introduce the Transaction Manager by name to go through it.',
    ],
    faq: [
      { q: 'What is covered?', a: 'Punctures, blowouts and malicious damage to the tyres.' },
      { q: 'How do I claim?', a: 'You report the claim within 7 days of the damage. The tyre fitter gives the details and photos needed, then you send the invoice. [Transaction Manager] will give you the claims number.', tm: 'Report the claim within 7 days of the damage (AutoTrust claims line 0344 573 8002).', check: true },
      { q: 'How many times can I claim?', a: 'Up to 5 times in 3 years.' },
      { q: 'Is anything not covered?', a: 'Tyres with tread under 2mm at the time of the damage; malicious damage without a crime reference number; theft of tyres; and tyres that are not "E" marked. [Transaction Manager] will show you the policy.', check: true },
      { q: 'Is there a limit per tyre?', a: 'There is a claim limit per tyre, shown on your Validation Certificate. [Transaction Manager] will tell you ours.', check: true },
      { q: 'Can it go on my finance?', a: '[Transaction Manager] will show you the ways you can pay for it.', tm: 'No, but you can spread it over 10 months at 0%: about £17.82 a month.' },
    ],
    say: ['Have you had a puncture or a damaged tyre recently? On this car the tyres aren\'t cheap. [Transaction Manager\'s name] will show you the tyre cover.'],
    leaveToTm: 'An insurance product sold under ITC Compliance. The Transaction Manager explains the cover, the limit per tyre, the price and how to pay.',
    countsOnPayPlan: 'Yes, a qualifying product, at full retail price only.',
    never: ['Quote a claim limit per tyre until it is confirmed for our policy.'],
    customerLink: 'carcareplan.wistia.com/medias/wv7tb97p0i (video, 1 min 11 sec)',
  },
  {
    id: 'gap',
    name: 'GAP Insurance (Asset Protection)',
    price: 'Priced on the car\'s value. A Transaction Manager quotes it.',
    howToPay: 'Not in the finance agreement. Can be spread over 10 months at 0%.',
    whatItIs: 'If the car is stolen or written off, the motor insurer only pays its market value on that day, which can be far less than the customer paid. GAP Insurance pays the difference between that market value and the price they paid.',
    features: [
      { text: 'Pays the gap between the motor insurer\'s payout and the price paid, if the car is stolen or written off.' },
      { text: 'Pays the greater of the purchase price or the amount needed to settle the finance early.', check: true },
      { text: 'Covers up to £250 of the customer\'s motor insurance excess.' },
      { text: 'Rated five stars by Defaqto, regulated by the FCA and protected by the FSCS.' },
      { text: 'Maximum payout £50,000 (cars up to £50,000) or £65,000 (cars above £50,000).', check: true },
    ],
    benefits: [
      'If the worst happens, they are not left paying finance on a car they no longer have.',
      'They have the money to replace the car with the same model.',
      'It matters most in the first years, when the car loses value fastest.',
    ],
    suits: ['Customers buying on finance.', 'New and nearly new cars, which lose value fastest.', 'Customers putting down a large deposit or part-exchange they would not want to lose.'],
    setItUp: ['In the needs stage, ask how long they plan to keep the car and how they are paying.', 'If they mention a previous write-off or theft, tell the Transaction Manager.'],
    howToSell: [
      'Find the need early: how they are paying and how much they are putting in.',
      'Use a real example they can picture, such as a write-off in the first year, without quoting figures.',
      'Link it to what they told you: "You said you\'re putting your part-exchange in as the deposit. GAP is about protecting that."',
      'Introduce the Transaction Manager by name to show them how it works.',
    ],
    faq: [
      { q: 'What happens if my car is written off?', a: 'Your motor insurer confirms the write-off and offers a settlement. Do not accept that settlement until the GAP claims team has approved the valuation. GAP then pays the difference.' },
      { q: 'How do I claim?', a: 'You contact Car Care Plan within 120 days of the loss, and before accepting the insurer\'s offer. [Transaction Manager] will give you the claims details.', tm: 'Contact Car Care Plan within 120 days of the loss, before accepting the insurer\'s offer: 0344 573 8069 or GAPclaims@carcareplan.co.uk.', check: true },
      { q: 'How quickly do I get paid?', a: 'The claims team normally replies within 10 working days. Approved payments usually arrive within 3 to 5 working days.' },
      { q: 'Which cars can have it?', a: '[Transaction Manager] will check your car qualifies.', tm: 'Cars 10 years old or under. New cars under £12,000 and used cars under £5,000 are not covered. The customer must have fully comprehensive motor insurance and be 18 or over.', check: true },
      { q: 'What is not covered?', a: 'Negative equity, deposits, registration fees, road tax, fuel, warranty costs and arrears on the finance.', check: true },
      { q: 'How much is it?', a: 'It depends on the car\'s value. [Transaction Manager] will quote it for you.' },
      { q: 'Can it go on my finance?', a: '[Transaction Manager] will show you the ways you can pay for it.', tm: 'No, but you can spread it over 10 months at 0%.' },
      { q: 'Do I have to have it to get finance?', a: 'No. It\'s completely your choice. It\'s there to protect you.' },
    ],
    say: ['If the car was ever written off or stolen, would you want to be sure you weren\'t left paying for a car you no longer have? [Transaction Manager\'s name] will show you how GAP works.'],
    leaveToTm: 'GAP is an insurance product sold under ITC Compliance. The Transaction Manager explains the cover, quotes the price and shows how to pay. You only introduce the need.',
    countsOnPayPlan: 'Yes, a qualifying product, at full retail price only.',
    never: ['Promise what it will pay out or how long it lasts.', 'Say it is compulsory or needed to get finance.', 'Quote a price: it depends on the car\'s value and the Transaction Manager quotes it.'],
    customerLink: 'carcareplan.com/policy-holder/consumer/asset-protection-insurance',
  },
  {
    id: 'service-plan',
    name: 'Service plan',
    whatItIs: 'A way for the customer to spread the cost of the car\'s servicing into monthly payments, so servicing is never a surprise bill.',
    features: [],
    benefits: [
      'Servicing is spread into small monthly payments, so there is never a big bill.',
      'Protects them against price rises for the services covered.',
      'A full main dealer service history helps the car\'s value and any warranty.',
    ],
    suits: ['Almost every retail customer, new or used.', 'Customers who want predictable monthly costs.'],
    setItUp: ['Ask how much they spent on servicing last year and how they paid for it.', 'Ask whether their current car has a full service history.'],
    howToSell: [
      'Ask what they paid for servicing last year and whether it came as a surprise.',
      'Ask how many miles they do, so the plan fits.',
      'Point out that a full main dealer history is worth money when they sell or part-exchange.',
      'It is quoted in eDynamix on every retail new and used deal.',
    ],
    faq: [
      { q: 'What happens if I sell the car?', a: '[Transaction Manager] will explain what happens to the plan if you sell or change the car.' },
      { q: 'Can I service it somewhere else?', a: 'The plan is for servicing with us. [Transaction Manager] will explain how it works.' },
      { q: 'Does it include MOTs and tyres?', a: '[Transaction Manager] will show you exactly what each plan includes.' },
    ],
    say: ['Would it help to have the servicing taken care of, so there\'s never a big bill? [Transaction Manager\'s name] will quote it for you.'],
    leaveToTm: 'A service plan is quoted on every retail new and used deal using eDynamix.',
    countsOnPayPlan: 'Paid as eDynamix calculates it.',
    never: ['Quote a monthly figure yourself.'],
  },
  {
    id: 'used-warranty',
    name: 'Used car warranty',
    whatItIs: 'Every retail used car leaves with at least a 3-month Car Care Plan warranty. Manufacturer Approved Used cars keep the longer manufacturer warranty. Longer cover can be offered.',
    features: [],
    benefits: [
      'Peace of mind that a mechanical or electrical failure will not mean a big unexpected bill.',
      'Every retail used car already has cover, and longer cover can be added.',
      'Shows the customer we stand behind the cars we sell.',
    ],
    suits: ['Every used car customer, especially on older or higher-mileage cars.'],
    setItUp: ['Ask how long they plan to keep the car and how they would feel about an unexpected repair bill.'],
    howToSell: [
      'Tell every used car customer early that the car comes with a warranty. It builds trust.',
      'Ask how long they plan to keep the car and how they would feel about an unexpected repair bill.',
      'Let the Transaction Manager show them how to extend it.',
    ],
    faq: [
      { q: 'What does the warranty cover?', a: '[Transaction Manager] will go through exactly what is and isn\'t covered, and the claim process.' },
      { q: 'How long is it?', a: 'Every retail used car comes with at least three months, and Approved Used cars keep the longer manufacturer warranty. [Transaction Manager] can show you how to extend it.' },
      { q: 'Does it cover wear and tear?', a: 'I\'d rather not guess. [Transaction Manager] will show you exactly what\'s included.' },
    ],
    say: ['Every car we sell comes with a warranty. If you\'d like longer peace of mind, [Transaction Manager\'s name] can show you how to extend it.'],
    leaveToTm: 'The Transaction Manager explains the cover and any extension. Check the exact terms before telling the customer anything.',
    countsOnPayPlan: 'Ask your Transaction Manager.',
    never: ['Promise that a particular repair or part is covered.', 'Say "it\'s covered for everything".'],
  },
]

/** Questions that apply to every insurance product (guide page 7). */
export const INSURANCE_FAQ: ProductFaq[] = [
  { q: 'Can I cancel?', a: 'Yes. Within the first 30 days you get a full refund. After that the refund is pro-rata, less a cancellation fee. There is no refund if a successful claim has already been made.', check: true },
  { q: 'What happens if I sell the car?', a: 'The cover ends when the car is sold or transferred.', check: true },
  { q: 'Can I buy it later?', a: 'Most policies must be bought within 30 days of delivery, so the best time is now, at the handover.', check: true },
  { q: 'Who provides it?', a: 'AutoTrust, from Car Care Plan, which is authorised and regulated by the Financial Conduct Authority.' },
  { q: 'Why not just claim on my car insurance?', a: 'Small claims usually cost more in excess and lost no-claims discount than the repair is worth. These policies have no excess and do not touch your car insurance.' },
  { q: 'Do I have to buy them?', a: 'No. Every product is optional. We offer them because they protect the car and its value.' },
]

/** Todd Lepley's open items (guide page 7). */
export const PRODUCTS_STILL_TO_CONFIRM: string[] = [
  'Our exact policy limits: the claim limit per tyre, the bodyshop contribution on Cosmetic Repair, and the alloy repair limits.',
  'How long GAP cover lasts and how it is priced.',
  'Whether leather protection is in our Diamondbrite package.',
]

export const CHECK_NOTE =
  'Standard AutoTrust (Car Care Plan) terms. Check our own policy documents before quoting.'
