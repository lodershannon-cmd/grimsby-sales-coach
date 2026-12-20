/**
 * Grimsby Sales Coach — which system is used for what, and how-to help.
 *
 * Built from D. M. Keith group emails (IT Service Desk, Claire Appleby,
 * Howard Jessop, Aaron Carter, Nick Nevison, Craig Carter) in December 2026.
 * "Ask your sales manager" marks anything not yet confirmed.
 *
 * NEVER put a username, password or access code in this file. Login details
 * are sent to each person by IT and must not be stored or shared.
 */

import { CAD_CALL_HOURS, KIT_CALLS_PER_DAY, RECORD_UPDATE_HOURS } from './settings'

export interface SystemInfo {
  name: string
  alsoCalled?: string
  usedFor: string[]
  who: string
  access: string
  confirmed: boolean
}

export const SYSTEMS: SystemInfo[] = [
  {
    name: 'Pinnacle (moving to Pinewood)',
    alsoCalled: 'Pinewood, the DMS',
    usedFor: [
      'Customer records and the Contact Diary (your K.I.T list; red means overdue).',
      'Logging K.I.T calls: Reason "Record update", Method "Telephone".',
      'Deposits and orders: a car is only secured when the deposit and order are in Pinnacle.',
      'Complaints, logged the same day with an owner, a next step and a close date.',
    ],
    who: 'Everyone',
    access: 'Your D. M. Keith login. Pinewood eLearning is available through Claire Appleby, Group Training Manager.',
    confirmed: true,
  },
  {
    name: 'DealerWeb',
    usedFor: [
      'Every enquiry, with GDPR ticked and the postcode taken before it is saved.',
      'Notes on every follow-up: the booked appointment, or the reason and the next call.',
      'Test drives logged on the day, offers recorded, products recorded on every deal.',
      'Order and delivery times (the 48-hour used car bonus is measured here) and setting a car as Delivered.',
    ],
    who: 'Salespeople (Basic access), sales managers and Transaction Managers',
    access: 'Your D. M. Keith login. Salespeople are on Basic access; managers control the sales process and enquiry allocation.',
    confirmed: true,
  },
  {
    name: 'Deal Manager',
    usedFor: [
      'The status of every deal through the sales process.',
      'Clearing "Unable To Process" and "unable to admin" deals (a car still "unable to admin" when commissions are published costs £100).',
    ],
    who: 'Salespeople, Transaction Managers, sales managers',
    access: 'Mandatory Deal Manager training (Teams) is booked through Claire Appleby. Ask your sales manager for access.',
    confirmed: true,
  },
  {
    name: 'APEX',
    usedFor: ['The Consumer Duty record on every deal. If it is not fully and accurately completed, the whole commission on that deal is lost.'],
    who: 'Transaction Managers and salespeople',
    access: 'Ask your Transaction Manager.',
    confirmed: false,
  },
  {
    name: 'Wildix',
    usedFor: [
      'Every customer call.',
      'Tags: "K.I.T Call" on every keep-in-touch call (renewals get "K.I.T Call" and "Renewal"). Untagged calls do not count.',
      `The contact-after-delivery call, tagged within ${CAD_CALL_HOURS} hours of handover.`,
    ],
    who: 'Everyone',
    access: 'Ask your sales manager.',
    confirmed: false,
  },
  {
    name: 'eVA',
    usedFor: ['The full part-exchange appraisal: history, keys, cambelt, owners, every defect and at least 14 photos.'],
    who: 'Salespeople, sales managers, Transaction Managers',
    access: 'Ask your sales manager. Appraisal training is mandatory.',
    confirmed: false,
  },
  {
    name: 'Velocity',
    usedFor: [
      'Part-exchange valuations (by the sales manager), the HPI check and RETAIL or TRADE classification.',
      'The stock list: check a car is not Under Offer, Sold Subject to Finance or Sold before you offer it.',
      'Handover exceptions when a used car cannot be delivered within 48 hours (Dealer Principal approves).',
    ],
    who: 'Managers and Transaction Managers; salespeople use the stock list',
    access: 'Ask your sales manager.',
    confirmed: false,
  },
  {
    name: 'STOCK+',
    usedFor: ['Scanning every car movement. A missed scan costs £500.'],
    who: 'Sales and admin',
    access: 'App on your phone. Ask your sales manager.',
    confirmed: false,
  },
  {
    name: 'Cognition and the Auto Trader portal',
    usedFor: ['Used car adverts are edited in Cognition. New car adverts are edited in the Auto Trader portal.'],
    who: 'Macauley Pittuck and the sales managers',
    access: 'Managers only.',
    confirmed: true,
  },
  {
    name: 'Modix',
    usedFor: ['The vehicle stock feed, checked every morning.'],
    who: 'Macauley Pittuck and the sales managers',
    access: 'Granted by Nick Nevison, Group Sales Analyst.',
    confirmed: true,
  },
  {
    name: 'eDynamix (Exsto)',
    usedFor: ['Quoting a service plan on every retail new and used deal. Commission is paid as eDynamix calculates it.'],
    who: 'Salespeople and Transaction Managers',
    access: 'Mandatory eDynamix training (Teams) through Claire Appleby.',
    confirmed: true,
  },
  {
    name: 'Car Care Plan',
    alsoCalled: 'Athena customer portal, Skillcast training',
    usedFor: ['Used car warranties (every retail used car gets at least 3 months) and Car Care Plan products.'],
    who: 'Transaction Managers and salespeople',
    access: 'Car Care Plan group training through Claire Appleby (a no-show at booked training costs the department £500).',
    confirmed: true,
  },
  {
    name: 'ITC Compliance portal',
    usedFor: ['FCA compliance. Finance and insurance product complaints are handled through ITC.'],
    who: 'Transaction Managers and the Dealer Principal',
    access: 'New user request to ITC through the Dealer Principal.',
    confirmed: true,
  },
  {
    name: 'VW Group systems: GRP account, HUB, VMS, EDM',
    usedFor: ['Skoda, SEAT and CUPRA retailer systems.'],
    who: 'Skoda, SEAT and CUPRA staff',
    access: 'A retailer access form through the IT Service Desk. HUB and VMS are reached through your GRP account, registered to your D. M. Keith email. Delete the access email once you have logged in.',
    confirmed: true,
  },
  {
    name: 'BYD systems',
    alsoCalled: 'APAK, BGPC, the BYD lead system',
    usedFor: ['BYD orders and stock, and BYD leads (actioned within 24 hours on a business day and moved on with the right status).'],
    who: 'Honda and BYD team',
    access: 'Ask your sales manager.',
    confirmed: false,
  },
  {
    name: 'Honda systems',
    usedFor: ['Honda orders, stock and leads.'],
    who: 'Honda and BYD team',
    access: 'Ask your sales manager.',
    confirmed: false,
  },
  {
    name: 'Zoho',
    usedFor: ['Clocking in.'],
    who: 'Everyone',
    access: 'Ask your sales manager.',
    confirmed: false,
  },
  {
    name: 'Group SharePoint',
    usedFor: ['Group policies, including the Used Car Stock Management Policy V20.'],
    who: 'Everyone',
    access: 'Your D. M. Keith login.',
    confirmed: true,
  },
]

export interface HowTo {
  id: string
  title: string
  steps: string[]
}

export const HOW_TOS: HowTo[] = [
  {
    id: 'log-kit',
    title: 'Log a K.I.T call properly',
    steps: [
      `Make ${KIT_CALLS_PER_DAY} K.I.T calls a day, red overdue names in the Pinewood Contact Diary first.`,
      'Make the call through Wildix and tag it "K.I.T Call" the same day.',
      'On the customer record, log it at the time: Reason "Record update", Method "Telephone".',
      'Write at least "KIT call, record checked okay", plus anything booked.',
      `Update any changed details. Records not updated within ${RECORD_UPDATE_HOURS} hours are not accepted.`,
    ],
  },
  {
    id: 'after-sale',
    title: 'After every sale',
    steps: [
      'Set the car as Delivered in DealerWeb.',
      `Make the contact-after-delivery call within ${CAD_CALL_HOURS} hours and tag it in Wildix. No call, no commission on that deal.`,
      'Log the call as "CS follow up call/email", not "phone out".',
      'Make sure APEX is fully completed and the deal is not left "unable to admin".',
    ],
  },
  {
    id: 'opt-out',
    title: 'A customer asks us to stop contacting them',
    steps: [
      'Say: "Of course, I\'ll make sure that\'s recorded today."',
      'Email privacy@dmkeith.com with a screenshot of the record the same day.',
      'No further calls, texts or emails from anyone at Grimsby.',
    ],
  },
  {
    id: 'secure-used-car',
    title: 'Secure a used car for a customer',
    steps: [
      'Take the deposit and record the order or reservation in Pinnacle.',
      'Make sure Velocity shows Under Offer, Sold Subject to Finance or Sold.',
      'A car on finance stays Sold Subject to Finance until approval comes through.',
      'Another site\'s car: ring the holding site and check the Velocity stock list first. A reservation fee alone does not move a car.',
    ],
  },
  {
    id: 'new-enquiry',
    title: 'Handle a new enquiry',
    steps: [
      'Call daytime leads within one hour. Overnight leads are called the next working morning, before 10:00.',
      'The call is to book an appointment, not to quote a price. Offer two times.',
      'Take the postcode and tick GDPR in DealerWeb before saving.',
      'Every note ends with the booked appointment, or the reason and the next call (the next working day).',
    ],
  },
  {
    id: 'logins',
    title: 'Getting access to a system',
    steps: [
      'Ask your sales manager first. New starter access is requested through HR and the IT Service Desk.',
      'Never share your login with anyone, and never use someone else\'s.',
      'If an email gives you a password, log in, change it if you can, then delete the email.',
      'Never type a password into this coach.',
    ],
  },
]
