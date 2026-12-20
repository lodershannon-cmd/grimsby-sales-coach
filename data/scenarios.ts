import { Scenario } from '@/lib/types'

export const SCENARIOS: Scenario[] = [
  {
    id: 'customer-walked-debrief',
    title: "Customer didn't commit — what did I miss?",
    description:
      "A customer came in, showed interest, did a test drive or discussed figures, but did not commit to buying. They have now left or are not responding. I want to understand what I may have missed, where I lost them, and whether there is still a realistic path to recover this deal. No personal details included.",
    category: 'objection_handling',
    suggestedRole: 'experienced_sales_executive',
  },
  {
    id: 'competitor-price',
    title: 'Customer has a cheaper competitor quote',
    description:
      'A customer says another dealership is offering the same vehicle at a much lower price and wants us to beat the deal today. No personal details included.',
    category: 'competitor_quote',
    suggestedRole: 'experienced_sales_executive',
  },
  {
    id: 'discount-sign-today',
    title: 'Customer wants a discount to sign today',
    description:
      'A customer says they will sign today if I give them a discount. They have not said how much. No personal details included.',
    category: 'discount_request',
    suggestedRole: 'beginner_sales_executive',
  },
  {
    id: 'price-too-high',
    title: 'Customer says the price is too high',
    description:
      'A customer says the vehicle is too expensive and wants a better price before they will consider visiting the dealership. No personal details included.',
    category: 'pricing_pressure',
    suggestedRole: 'beginner_sales_executive',
  },
  {
    id: 'finance-approval',
    title: 'Customer asking if finance will be approved',
    description:
      'A customer wants to know if their finance will definitely be approved before they complete an application. No personal details included.',
    category: 'finance_question',
    suggestedRole: 'beginner_sales_executive',
  },
  {
    id: 'delivery-delay',
    title: 'Customer angry about delivery delay',
    description:
      'A customer is angry because their vehicle delivery has been delayed for the second time and they say we are wasting their time. No personal details included.',
    category: 'delivery_delay',
    suggestedRole: 'experienced_sales_executive',
  },
  {
    id: 'part-exchange-unhappy',
    title: 'Customer unhappy with part-exchange value',
    description:
      'A customer says the part-exchange value we offered is too low and they feel we are trying to take advantage of them. No personal details included.',
    category: 'trade_in_concern',
    suggestedRole: 'beginner_sales_executive',
  },
  {
    id: 'needs-to-think',
    title: 'Customer says they need to think about it',
    description:
      'A customer likes the vehicle and has done a test drive but says they need to think about it before making a decision. No personal details included.',
    category: 'objection_handling',
    suggestedRole: 'experienced_sales_executive',
  },
  {
    id: 'angry-showroom',
    title: 'Customer is angry in the showroom',
    description:
      'A customer is raising their voice in the showroom and other customers can hear. The situation is about a service issue with a vehicle that was recently collected. No personal details included.',
    category: 'angry_customer',
    suggestedRole: 'sales_manager',
  },
  {
    id: 'wants-manager',
    title: 'Customer refuses to speak to me and wants the manager',
    description:
      'A customer says they do not want to deal with me anymore and only want to speak to the manager. I am not sure what I did wrong. No personal details included.',
    category: 'customer_wants_manager',
    suggestedRole: 'beginner_sales_executive',
  },
  {
    id: 'no-reply-follow-up',
    title: 'Customer test drove but has not replied to calls',
    description:
      'A customer test drove the vehicle three days ago and seemed very interested. I have called twice and sent a text but they have not replied. No personal details included.',
    category: 'follow_up',
    suggestedRole: 'beginner_sales_executive',
  },
  {
    id: 'staff-complaint',
    title: 'Customer says they were promised something we cannot deliver',
    description:
      'A customer says another sales executive promised them a service plan included in the deal but nothing was documented. They want it honoured. No personal details included.',
    category: 'complaint',
    suggestedRole: 'sales_manager',
  },
  {
    id: 'online-lead',
    title: 'Contacting a cold lead from an online enquiry',
    description:
      'A customer enquired online about a specific model three days ago. They have not called in. I need to make first contact. No personal details included.',
    category: 'prospecting',
    suggestedRole: 'beginner_sales_executive',
  },
  {
    id: 'test-drive-info',
    title: 'Customer wants test drive but will not give details',
    description:
      'A customer wants to test drive the vehicle but refuses to provide any personal information upfront. They say we should just trust them. No personal details included.',
    category: 'test_drive',
    suggestedRole: 'experienced_sales_executive',
  },
  {
    id: 'vehicle-availability',
    title: 'Customer travelling far to view a specific vehicle',
    description:
      'A customer is asking me to confirm that a specific vehicle is still available before they drive two hours to the dealership. No personal details included.',
    category: 'vehicle_availability',
    suggestedRole: 'beginner_sales_executive',
  },
  {
    id: 'handover-day',
    title: 'Customer collecting their vehicle today',
    description:
      'A customer is arriving in one hour to collect their new vehicle. I want to make sure the handover is professional and that nothing goes wrong. No personal details included.',
    category: 'handover',
    suggestedRole: 'experienced_sales_executive',
  },
]

export const QUICK_START_SCENARIOS = SCENARIOS.slice(0, 6)
