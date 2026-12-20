# Grimsby Sales Coach

A coaching tool for the sales team at D. M. Keith Grimsby (Skoda, SEAT, CUPRA, Honda, BYD). UK only.

Salespeople describe a real situation (an objection, a part-exchange, a follow-up, a complaint) without any customer details, and get structured guidance built on D. M. Keith policy and the Grimsby standards: what is going on, what to do now, questions to ask, what not to say, suggested wording, when to involve the sales manager, Transaction Manager or Dealer Principal, a CRM note and the next follow-up.

**Status: framework. Not for staff use** until group IT or Martin Nield signs it off. See `GRIMSBY-BUILD.md`.

## Where the Grimsby content lives
- `lib/prompts/grimsbyContext.ts` — the rules every answer follows.
- `lib/knowledge/grimsby.ts` — the Grimsby knowledge pack (standards, leads, deal desking, part-exchange and used car policy V20, ITC Compliance, brands, objections, complaints).
- `lib/safetyFilters.ts` — blocks customer details (UK phones, postcodes, registrations, NI numbers, names, emails) before anything is processed.

## Run it
```bash
npm install
npm run dev
npm run test:unit
npx tsx tests/unit/grimsbyKnowledge.test.ts
```
`.env.local` needs the coaching engine key and Supabase project details. Hosting and the engine provider are to be agreed with group IT.
