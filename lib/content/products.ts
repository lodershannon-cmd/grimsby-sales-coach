/**
 * Grimsby Sales Coach — products, from the salesperson's side.
 *
 * What each product is in plain words, who it suits, how to set it up during
 * the sale, and where the salesperson stops and the Transaction Manager takes
 * over. Cover levels, prices and terms are deliberately NOT here: they come
 * from the Transaction Managers and the product providers, and the
 * salesperson never promises them.
 */

export interface Product {
  id: string
  name: string
  whatItIs: string
  /** What the customer gets out of it, in their terms. */
  benefits: string[]
  suits: string[]
  /** How to sell it, step by step, from the salesperson's side. */
  howToSell: string[]
  /** Questions customers ask, with a safe answer. */
  faq: { q: string; a: string }[]
  /** How to plant the seed earlier in the sale. */
  setItUp: string[]
  say: string[]
  /** Where the salesperson stops. */
  leaveToTm: string
  countsOnPayPlan: string
  never: string[]
}

export const PRODUCTS_INTRO =
  'Every deal is built fully stacked, and every customer sees a Transaction Manager. Your job is to find the need and plant the seed. The Transaction Manager explains the cover, the price and the terms, and makes the sale. Never give a product away or discount it to close a deal.'

export const PRODUCTS: Product[] = [
  {
    id: 'gap',
    name: 'GAP or Asset Protection',
    whatItIs: 'If the car is written off or stolen, the motor insurer usually pays its market value at the time, which can be much less than the customer paid or still owes. GAP is designed to help cover that difference.',
    benefits: [
      'Protects the money the customer has put into the car: their deposit and their part-exchange.',
      'Means a write-off or theft does not leave them paying for a car they no longer have.',
      'Peace of mind for the length of the agreement, especially in the first years when the car loses value fastest.',
    ],
    howToSell: [
      'Find the need early: ask how they are paying and how much they are putting in.',
      'Use a real example they can picture, such as a write-off on the A180 in the first year, without quoting figures.',
      'Link it to what they told you: "You said you\'re putting your part-exchange in as the deposit. GAP is about protecting that."',
      'Tell them the Transaction Manager will show them how it works, then make the introduction by name.',
    ],
    faq: [
      { q: 'Doesn\'t my car insurance cover this?', a: 'Your insurer normally pays what the car is worth on the day, which can be less than you paid or still owe. GAP is designed to help cover that difference. [Transaction Manager] will show you exactly how.' },
      { q: 'Do I have to have it to get finance?', a: 'No. It\'s completely your choice. It\'s there to protect you.' },
      { q: 'How much does it cost and how long does it last?', a: '[Transaction Manager] will go through the options and prices with you, so you can decide.' },
      { q: 'Can I buy it somewhere else?', a: 'Yes, you can. [Transaction Manager] will explain ours so you can compare.' },
    ],
    suits: ['Customers buying on finance.', 'New and nearly new cars, which lose value fastest.', 'Customers putting down a large deposit or part-exchange they would not want to lose.'],
    setItUp: ['In the needs stage, ask how long they plan to keep the car and how they are paying.', 'If they mention a previous write-off or theft, note it for the Transaction Manager.'],
    say: ['If the car was ever written off, would you want to be sure you were not left out of pocket? [Transaction Manager\'s name] will show you how that works.'],
    leaveToTm: 'GAP is an insurance product. The Transaction Manager explains the cover, the price and the terms, and sells it under ITC Compliance. You only introduce the need.',
    countsOnPayPlan: 'Yes, a qualifying product, at full retail price only.',
    never: ['Promise what it will pay out or how long it lasts.', 'Say it is compulsory or needed to get finance.'],
  },
  {
    id: 'cosmetic',
    name: 'Cosmetic Repair',
    whatItIs: 'Cover designed to repair small scuffs, scratches and dents to the bodywork, so the car stays looking good and holds its value when the customer changes it.',
    benefits: [
      'Keeps the car looking as good as the day they collected it.',
      'Avoids paying out for small repairs that add up over the years.',
      'Helps avoid charges for minor damage when a car goes back at the end of a PCP, and helps the value at part-exchange time.',
    ],
    howToSell: [
      'At the appraisal, find the marks on their current car and ask how they happened.',
      'Ask what a repair would have cost them, and whether they bothered to get it done.',
      'Link it to how the new car will look in three years and what it will be worth.',
      'Introduce the Transaction Manager to explain the cover.',
    ],
    faq: [
      { q: 'What kind of damage is covered?', a: 'It\'s designed for small scuffs, scratches and dents. [Transaction Manager] will show you exactly what is and isn\'t included.' },
      { q: 'Do I have to bring the car in?', a: '[Transaction Manager] will explain how repairs are arranged.' },
      { q: 'Is it worth it if I\'m careful?', a: 'Most marks happen when the car is parked, not while you are driving it. It\'s worth looking at the cover and deciding for yourself.' },
    ],
    suits: ['Customers who park in town, at work or in tight spaces.', 'Families, and customers who will hand the car back at the end of a PCP.'],
    setItUp: ['At the part-exchange appraisal, point out any scuffs or dents on their current car and ask how they happened.', 'Ask where they park at home and at work.'],
    say: ['I noticed a couple of scuffs on your current car. That\'s really common. Would it help to have those sorted for you on the new one? [Transaction Manager\'s name] will go through it with you.'],
    leaveToTm: 'An insurance product. The Transaction Manager explains what is covered, the limits and the price.',
    countsOnPayPlan: 'Yes, a qualifying product, at full retail price only.',
    never: ['Promise that a particular repair will be covered.'],
  },
  {
    id: 'alloy-tyre',
    name: 'Alloy Wheel and Tyre Insurance',
    whatItIs: 'Cover designed to repair kerbed alloy wheels and to repair or replace tyres damaged by things like punctures.',
    benefits: [
      'Kerbed wheels repaired, so the car keeps looking right.',
      'Avoids unexpected bills for damaged tyres, which can be expensive on modern cars.',
      'Protects the value of the car at part-exchange or PCP hand-back time.',
    ],
    howToSell: [
      'At the appraisal, look at their wheels and tyres with them and point out any kerbing.',
      'Ask whether they have had a puncture or a damaged tyre, and what it cost.',
      'On the new car, point out the wheel size and tyre type during the walkaround.',
      'Introduce the Transaction Manager to explain the cover.',
    ],
    faq: [
      { q: 'What does it cover?', a: 'It\'s designed for kerbing damage to alloy wheels and damage to tyres. [Transaction Manager] will go through exactly what\'s included and the limits.' },
      { q: 'I\'ve already got breakdown cover. Isn\'t that the same?', a: 'Breakdown cover gets you going again. This is designed to repair or replace the wheel or tyre itself. [Transaction Manager] can explain the difference.' },
      { q: 'How much is it?', a: '[Transaction Manager] will show you the options and prices.' },
    ],
    suits: ['Cars with larger alloy wheels or low-profile tyres.', 'Customers who do a lot of town driving or parallel parking.'],
    setItUp: ['At the appraisal, look at their current wheels with them. Kerbing is the easiest hook there is.', 'Ask whether they have had a puncture or a damaged tyre recently.'],
    say: ['Your wheels have picked up a bit of kerbing, like most do. The new car has [size]-inch alloys, so it\'s worth looking at the wheel and tyre cover. [Transaction Manager\'s name] will show you.'],
    leaveToTm: 'An insurance product. The Transaction Manager explains the cover, the limits and the price.',
    countsOnPayPlan: 'Yes, a qualifying product, at full retail price only.',
    never: ['Promise how many repairs or tyres it covers.'],
  },
  {
    id: 'paint',
    name: 'Paint protection (Diamondbrite)',
    whatItIs: 'A protective treatment for the paintwork and interior, designed to keep the car looking newer for longer and make it easier to clean.',
    benefits: [
      'Keeps the paintwork and interior looking newer for longer.',
      'Makes the car easier to clean, and helps protect against things like bird droppings, tree sap and road salt.',
      'Helps the car hold its value when they change it.',
    ],
    howToSell: [
      'At the appraisal, ask them to rate their current car out of 10 and how they keep it clean.',
      'Ask where the car is parked: outside, near trees, near the coast. Grimsby\'s sea air and salted roads are a real reason.',
      'In the walkaround, show them the paint and the interior and talk about how it will look in three years.',
      'Introduce the Transaction Manager to present it with the other products.',
    ],
    faq: [
      { q: 'Isn\'t it just a wax?', a: 'No, it\'s a protective treatment designed to last much longer than a wax. [Transaction Manager] will show you what\'s included.' },
      { q: 'Does it cover the interior too?', a: '[Transaction Manager] will go through exactly what\'s included.' },
      { q: 'Can you throw it in for free?', a: 'I\'m not able to do that, but [Transaction Manager] will show you the options. Any concession would be my sales manager\'s decision.' },
    ],
    suits: ['Customers who are proud of their car and keep it clean.', 'Customers who park outside, near trees or by the coast.', 'Customers who will trade the car in later and want the best value.'],
    setItUp: ['At the appraisal, ask the customer to rate their car out of 10 and ask whether it had paint protection.', 'In the presentation, mention how the paint and interior will look in three years.'],
    say: ['You obviously look after your cars. Would you like the new one protected from day one so it stays like that? [Transaction Manager\'s name] can show you the options.'],
    leaveToTm: 'The Transaction Manager presents it with the other products.',
    countsOnPayPlan: 'Yes, a qualifying product. Discounted paint protection counts as half, and a free one counts as nothing.',
    never: ['Give it away or discount it to close the deal. Any concession is the sales manager\'s decision.'],
  },
  {
    id: 'service-plan',
    name: 'Service plan',
    whatItIs: 'A way for the customer to spread the cost of the car\'s servicing into monthly payments, so servicing is never a surprise bill.',
    benefits: [
      'Servicing is spread into small monthly payments, so there is never a big bill.',
      'Protects them against price rises for the services covered.',
      'A full main dealer service history helps the car\'s value and any warranty.',
    ],
    howToSell: [
      'Ask what they paid for servicing last year and whether it came as a surprise.',
      'Ask how many miles they do, so the plan fits.',
      'Point out that a full main dealer history is worth money when they sell or part-exchange.',
      'Quote it in eDynamix or ask the Transaction Manager to, on every retail deal.',
    ],
    faq: [
      { q: 'What happens if I sell the car?', a: '[Transaction Manager] will explain what happens to the plan if you sell or change the car.' },
      { q: 'Can I service it somewhere else?', a: 'The plan is for servicing with us. [Transaction Manager] will explain how it works.' },
      { q: 'Does it include MOTs and tyres?', a: '[Transaction Manager] will show you exactly what each plan includes.' },
    ],
    suits: ['Almost every retail customer, new or used.', 'Customers who want predictable monthly costs.'],
    setItUp: ['Ask how much they spent on servicing last year and how they paid for it.', 'Ask whether their current car has a full service history.'],
    say: ['Would it help to have the servicing taken care of in a small monthly amount, so there\'s never a big bill? [Transaction Manager\'s name] will quote it for you.'],
    leaveToTm: 'A service plan is quoted on every retail new and used deal using eDynamix.',
    countsOnPayPlan: 'Paid as eDynamix calculates it.',
    never: ['Quote a monthly figure yourself unless you have produced it in eDynamix.'],
  },
  {
    id: 'used-warranty',
    name: 'Used car warranty',
    whatItIs: 'Every retail used car leaves with at least a 3-month Car Care Plan warranty. Manufacturer Approved Used cars keep the longer manufacturer warranty. Longer cover can be offered.',
    benefits: [
      'Peace of mind that a mechanical or electrical failure will not mean a big unexpected bill.',
      'Every retail used car already has cover, and longer cover can be added.',
      'Shows the customer we stand behind the cars we sell.',
    ],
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
    suits: ['Every used car customer, especially on older or higher-mileage cars.'],
    setItUp: ['Ask how long they plan to keep the car and how they would feel about an unexpected repair bill.'],
    say: ['Every car we sell comes with a warranty. If you\'d like longer peace of mind, [Transaction Manager\'s name] can show you how to extend it.'],
    leaveToTm: 'The Transaction Manager explains the cover and any extension. Check the exact terms before telling the customer anything.',
    countsOnPayPlan: 'Ask your Transaction Manager.',
    never: ['Promise that a particular repair or part is covered.', 'Say "it\'s covered for everything".'],
  },
]

export const PRODUCTS_STILL_TO_COME =
  'The cover levels, prices and the exact wording for each product will be added from the Transaction Managers (Ian Oxborough, Todd Lepley and Mike Wright).'
