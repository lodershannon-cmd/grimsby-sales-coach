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

## Layer 5 — call scripts and help pages (20 December 2026)

- `lib/content/settings.ts`: one place for the numbers that may change. The contact-after-delivery call is set to 24 hours (the 2027 pay plan); the 2020 K.I.T policy appears to say 48. Change `CAD_CALL_HOURS` and every page and the coach follow.
- `lib/content/scripts.ts`: four call scripts — K.I.T, finance renewal, prospecting, contact-after-delivery. Each has: before you dial, the words to say, what to listen for, answers to what customers say, no-answer routine, how to log it, and the nevers.
- `lib/content/systems.ts`: which system is used for what (18 systems), who uses it, how to get access, and six how-tos. Systems not yet confirmed for Grimsby are marked on the page. No logins or passwords are stored.
- Pages: `/scripts`, `/scripts/kit`, `/scripts/renewal`, `/scripts/prospecting`, `/scripts/cad`, `/help`. Linked from the header and the home screen; signed-in staff only.
- `lib/knowledge/grimsbyTools.ts`: the coach's knowledge is generated from the same data, so the coach and the pages never disagree.
- Screen wording cleaned: trade-in → part-exchange, F&I → Transaction Manager, WhatsApp → text.

### Still to confirm with Shannon
- Contact-after-delivery: 24 or 48 hours (set to 24).
- Overnight lead deadline; lost sale approval route.
- Wildix, eVA, Velocity, APEX, BYD, Honda and Zoho access routes.
- The Get the Edge words and phrases, the K.I.T policy as a PDF, any APEX or ITC checklist.

## Layer 6 — Shannon's rulings (20 December 2026)

- Contact-after-delivery call: within **48 hours** (`CAD_CALL_HOURS` in `lib/content/settings.ts`). The 2027 pay plan document says 24 hours for commission; the two need to match before go-live.
- Overnight leads: called **the next working morning, before 10:00**. Daytime leads within one hour.
- Lost sales: agreed by **the sales manager only**.
- Deals at a loss: approved by **the Dealer Principal or Craig Carter only**.
- The "not yet decided" wording has been removed from the coach.

## Layer 7 — Output safety check (25 Dec 2026)

`lib/outputGuard.ts` checks every AI answer on all nine coach routes before staff see it, and removes any sentence that gives a rate, APR or monthly payment, a price or part-exchange value, promises finance approval, confirms warranty or product cover, promises a delivery date, promises a discount or free product, agrees a refund, rejection or fault, tells a customer to stop payments, uses false urgency, or says a safety feature "will protect". It puts a plain line in its place saying why and switches the manager warning on. Lists that quote bad wording on purpose ("what not to say", "issues found") are left alone. The only pound figures allowed are the £99 refundable deposit and the £30 used 48-hour bonus. Tests: `tests/unit/outputGuard.test.ts`.

Also fixed: the Grimsby context told the AI never to say "UK GDPR" (it meant POPIA), and the deal check and road-order rules told salespeople to put monthly payments in writing — they now say the Transaction Manager presents finance.

## Layer 8 — Team access and passwords (25 Dec 2026)

Shannon's ruling: he controls who gets in, not group IT. Table `public.staff_access` (migration 0014) holds the emails he has switched on. `/team-access` (Dealer Principal only, linked from Home and My profile) adds people and switches them on or off. The middleware checks every request: owner emails in `ALLOWED_EMAILS` always get in (no self-lockout), everyone else must be on the list and switched on, or they are signed out. The sign-in page checks the list before sending any email, so strangers never use up the sign-in email allowance. Row-level security: only the Dealer Principal can change the list, nobody can switch him off or make another admin from the app. My profile now has "Set your password", so after one email staff sign in with a password and the email limit stops mattering.

## Layer 9 — Job titles from Team access, Transaction Manager role (25 Dec 2026)

Migration 0015. Job title (sales executive, sales manager, Transaction Manager, Dealer Principal) is set by Shannon on the Team access page. Trigger `profiles_apply_access` forces role, job title, dealership (D. M. Keith Grimsby) and dealer-funded seat on every profile write, so nobody can make themselves a manager — this closed a real hole where onboarding and the self-update policy let any user pick "Sales Manager". Sales managers and Transaction Managers get the manager view and see salespeople by name. Onboarding is now one screen: first name and brand. Aftersales "coming soon" roles removed. Header duplicate links removed (the bottom tab bar covers them), which fixes the laptop overlap.

## Layer 10 — Sales managers see every session (25 Dec 2026)

Migration 0016. Shannon's ruling: sales managers (and the Dealer Principal) see every coaching session in full; Transaction Managers see team scores and flagged sessions only, "for now". Also fixed: coaching sessions were saved with no dealership, so no manager could see any; a trigger now stamps it and old rows were backfilled. Tested: sales manager sees 2 of 2 test sessions, Transaction Manager sees 1 (the flagged one).

## Layer 11 — Products from the value-added products guide v2 (25 Dec 2026)

`lib/content/products.ts` now follows the guide (Todd Lepley's prices and finance rule, 14 Dec 2026; source PDF in docs/). Five guide products (Diamondbrite, Cosmetic Repair, Alloy Wheel, Tyre, GAP) plus service plan and used warranty. Prices, how to pay and the TM's figure answers sit in "Transaction Manager presents this" boxes on /products and are kept out of the coach's knowledge (Shannon's rule: the salesperson never quotes finance or a monthly payment). The guide's † items (standard AutoTrust terms) show "Check before quoting". Todd's still-to-confirm list shows at the bottom.
