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
  suits: string[]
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
