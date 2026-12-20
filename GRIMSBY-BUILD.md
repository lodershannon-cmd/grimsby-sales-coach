# Grimsby Sales Coach — build log

## Done (20 December 2026): framework layer 1
1. **Separate codebase.** Built from the earlier coach codebase; nothing from the old business carried across.
2. **UK customer data filter** (`lib/safetyFilters.ts`). Blocks UK mobiles and landlines (07, 01, 02, +44), UK postcodes, National Insurance numbers, current-format UK registrations, emails, VINs, card numbers, long ID numbers, customer names, salaries in pounds, and sort code, date of birth and registration keywords. Allows normal Grimsby sales talk: model names, Transaction Manager, Auto Trader, Market Rasen, 0% APR, £99 deposit, deal prices. 51 tests in `tests/unit/safetyFilters.test.ts`, all passing.
3. **Grimsby context** (`lib/prompts/grimsbyContext.ts`). Goes into every coaching answer: who to go to by brand, every customer sees a Transaction Manager, every call books an appointment, used car and part-exchange standards, FCA finance wording, complaint rules, UK GDPR, and the rules not yet decided.
4. **Grimsby knowledge pack** (`lib/knowledge/grimsby.ts`). Eight documents from the 14 December briefing. Site profit and loss figures, individual staff results and pay gateways are deliberately left out. Tests in `tests/unit/grimsbyKnowledge.test.ts`.
5. **Prompts localised.** South African terms replaced across the main prompt and all workflow prompts: F&I becomes the Transaction Manager, trade-in becomes part-exchange, instalment becomes monthly payment, POPIA becomes UK GDPR, rands and South African places removed.

## Done (20 December 2026): layer 2
1. **Used car policy V20** (Craig Carter, issued 11 December, enforced from 1 January 2027) added to the knowledge pack: the part-exchange appraisal checks, prestige and embargo rules, V5C and spare key fees, how a car is secured, 48-hour delivery, no discounts in the first 30 days, salespeople never negotiate price or condition, and the 3-month Car Care Plan warranty. Used car pricing is no longer an open question: it follows V20.
2. **ITC Compliance** added: D. M. Keith is an appointed representative of ITC and a credit broker, not a lender. The Transaction Manager alone explains products. Salespeople never promise product cover terms or extras. Finance and product complaints go through ITC and the Dealer Principal. No customer details from the complaint were used.
3. **British names and wording** in the role-play scenarios, the fallback answers and the profile screen.

## Done (20 December 2026): layer 3 — UK only
1. Every reference to the old South African business (names, links, domains, trade mark lines) removed from code, screens, prompts, tests and database scripts.
2. Removed: the public landing page, pricing, subscriptions, trials, Paystack payments, day and week passes, pilot sign-up, dealer sales pages, the sales pack, the example page, the POPIA page, the South African demo data and the old business documents. The root address now sends staff to sign-in or their home screen.
3. Privacy and terms pages replaced with short UK drafts marked "awaiting group sign-off".
4. Onboarding offers the five Grimsby brands, with English only.
5. New "GSC" app icons in place of the old ones.

## Done (20 December 2026): layer 4 — 2027 pay plan
1. The group 2027 Sales Executive Bonus Plan (volume, finance, products, the £30 used 48-hour bonus, Tartan Elite Club, the 144 minimum standard and every deduction) added to the knowledge pack, so the coach can show salespeople how the Grimsby standards pay them.
2. New rule in every answer: the contact-after-delivery (CAD) call within 24 hours, tagged in Wildix, or the deal's commission is lost; APEX / Consumer Duty fully completed or the deal's commission is lost.
3. Nobody's personal pay plan was opened or used. A test checks that no salesperson's name appears in the pay plan content.

## Not yet done
1. Rulings from Shannon: overnight lead deadline and loss approval route. The coach currently says "ask your sales manager".
2. New workflows: part-exchange appraisal coach, Auto Trader attention grabber and description checker.
3. Screens: the app's pages still carry Grimsby Sales Coach branding, rands and South African copy.
4. Remove trials, Paystack passes, subscriptions and pricing pages.
5. Load Grimsby standards as dealership rules in the manager screen.
6. Hosting decision: new Supabase and Vercel projects, and the engine provider, agreed with group IT.
7. Group IT or Martin Nield sign-off before any salesperson uses it.
8. Older prompt examples still use generic wording in places; a line-by-line review of each workflow prompt is still to do.
